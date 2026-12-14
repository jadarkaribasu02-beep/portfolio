import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, FolderKanban, Github, Globe } from "lucide-react";
import { ProjectMediaShowcase } from "@/components/ProjectMediaShowcase";
import { getProjectBySlug } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug, { includeUnpublished: false });

  if (!project) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> All Projects
      </Link>

      {/* Project Hero */}
      <div className="rounded-3xl border border-[#e7e2d8] bg-white overflow-hidden shadow-xs">
        {project.cover_media?.public_url && (
          <div className="aspect-[21/9] w-full bg-[#f3efe8] overflow-hidden border-b border-[#e7e2d8]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={project.cover_media.thumbnail_url || project.cover_media.public_url}
              alt={project.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="p-6 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <FolderKanban className="w-3.5 h-3.5" /> {project.category_label}
              </span>
              {project.event_date && (
                <span className="inline-flex items-center gap-1.5 text-xs font-mono-meta text-neutral-500">
                  <Calendar className="w-3.5 h-3.5" /> {project.event_date}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {project.github_url && (
                <a
                  href={project.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#dfd9cd] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-neutral-800 hover:border-neutral-900 transition"
                >
                  <Github className="w-4 h-4" /> View on GitHub
                </a>
              )}
              {project.live_demo_url && (
                <a
                  href={project.live_demo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs transition"
                >
                  <Globe className="w-4 h-4" /> Launch Live Demo
                </a>
              )}
            </div>
          </div>

          <div className="space-y-3 max-w-4xl">
            <h1 className="font-display text-4xl sm:text-5xl text-neutral-900">
              {project.title}
            </h1>
            {project.tagline && (
              <p className="text-lg sm:text-xl text-indigo-700 font-medium">{project.tagline}</p>
            )}
            {project.description && (
              <p className="text-sm sm:text-base text-neutral-700 leading-relaxed whitespace-pre-line pt-2">
                {project.description}
              </p>
            )}
          </div>

          {project.tech_stack.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-mono-meta uppercase tracking-wider text-neutral-500 mb-2">
                Technology Stack
              </p>
              <div className="flex flex-wrap gap-2">
                {project.tech_stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-xl bg-[#faf8f5] border border-[#e7e2d8] px-3 py-1 text-xs font-mono-meta font-medium text-neutral-800"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Categorized Media Collection */}
      <ProjectMediaShowcase project={project} />
    </div>
  );
}
