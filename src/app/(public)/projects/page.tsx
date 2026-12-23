import Link from "next/link";
import { ArrowRight, FolderKanban, Github, Globe, UploadCloud } from "lucide-react";
import { getProjects } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await getProjects({ includeUnpublished: false });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-14 space-y-10">
      <div className="max-w-3xl">
        <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
          Engineering &amp; Product Builds
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-[#172342] mt-1">
          Projects
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#43557a]">
          Each project maintains its own live media collection — application screenshots, development photographs, stage presentations, demonstration videos, and documentation.
        </p>
      </div>

      {projects.length === 0 ? (
        <div className="fantasy-glass rounded-3xl border-dashed border-white/90 p-14 text-center max-w-xl mx-auto">
          <FolderKanban className="w-10 h-10 text-[#5c6be2] mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-[#172342]">No published projects yet</h2>
          <p className="text-sm text-[#4f6084] mt-1">
            Add projects like RuralX or LifeLink inside Admin Studio → Projects and attach screenshots, videos, and links.
          </p>
          <Link
            href="/admin/projects"
            className="fantasy-btn-primary mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <UploadCloud className="w-4 h-4" /> Manage Projects
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {projects.map((project) => (
            <article
              key={project.id}
              className="group fantasy-card rounded-3xl overflow-hidden hover:-translate-y-1 flex flex-col"
            >
              <Link
                href={`/projects/${project.slug}`}
                className="relative block aspect-[16/9] bg-gradient-to-br from-sky-100 via-purple-50 to-pink-100 overflow-hidden"
              >
                {project.cover_media?.public_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={project.cover_media.thumbnail_url || project.cover_media.public_url}
                    alt={project.title}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-[1.03] transition duration-500"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-[#7c5cc4]/50">
                    <FolderKanban className="w-10 h-10" />
                  </div>
                )}

                <span className="absolute top-3 left-3 rounded-full bg-white/88 border border-white/90 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-[#1e325c]">
                  {project.category_label}
                </span>
                <span className="absolute bottom-3 right-3 rounded-full bg-[#172342]/75 px-3 py-1 text-[11px] font-mono-meta text-white">
                  {project.media_links.length} media assets
                </span>
              </Link>

              <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                <div>
                  <Link href={`/projects/${project.slug}`}>
                    <h2 className="text-2xl font-semibold text-[#172342] group-hover:text-[#2b62cb] transition">
                      {project.title}
                    </h2>
                  </Link>
                  {project.tagline && (
                    <p className="mt-1.5 text-sm font-medium text-[#2f5db8]">{project.tagline}</p>
                  )}
                  {project.description && (
                    <p className="mt-2 text-sm text-[#43557a] line-clamp-3 leading-relaxed">
                      {project.description}
                    </p>
                  )}

                  {project.tech_stack.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {project.tech_stack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md bg-white/70 border border-white/90 px-2.5 py-0.5 text-[11px] font-mono-meta text-[#2b3f66]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-white/75 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={`/projects/${project.slug}`}
                    className="fantasy-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition"
                  >
                    View Project &amp; Media <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <div className="flex items-center gap-2.5">
                    {project.github_url && (
                      <a
                        href={project.github_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/70 px-3 py-1.5 text-xs font-medium text-[#2b3f66] hover:border-amber-300 hover:text-[#172342]"
                      >
                        <Github className="w-3.5 h-3.5" /> GitHub
                      </a>
                    )}
                    {project.live_demo_url && (
                      <a
                        href={project.live_demo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/90 bg-sky-100/80 px-3 py-1.5 text-xs font-semibold text-[#224794] hover:bg-sky-200/70"
                      >
                        <Globe className="w-3.5 h-3.5" /> Live Demo
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
