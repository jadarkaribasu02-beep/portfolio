"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, FolderKanban, Github, Globe, UploadCloud } from "lucide-react";
import type { ProjectWithDetails } from "@/types/cms";

interface ProjectsGridSectionProps {
  projects: ProjectWithDetails[];
  totalCount?: number;
  showSectionHeader?: boolean;
  isHomePage?: boolean;
}

export function ProjectsGridSection({
  projects,
  totalCount,
  showSectionHeader = true,
  isHomePage = true,
}: ProjectsGridSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  const content = (
    <div className="space-y-8">
      {showSectionHeader && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        >
          <div className="space-y-1">
            <span className="text-[11px] font-mono-meta uppercase tracking-[0.2em] editorial-kicker">
              Engineering Showcase
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[#f5f0e6]">
              Featured Projects
            </h2>
            <p className="font-serif-editorial italic text-lg sm:text-xl text-[#b9b5ab]">
              Selected builds, experiments, and live demos.
            </p>
          </div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 self-start sm:self-auto text-sm font-semibold text-[#9bcab1] hover:text-[#c7e6d6] transition"
          >
            All Projects{typeof totalCount === "number" && totalCount > 0 ? ` (${totalCount})` : ""}{" "}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      )}

      {projects.length === 0 ? (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          className="editorial-surface rounded-3xl border-dashed border-white/15 p-10 text-center"
        >
          <FolderKanban className="w-9 h-9 text-[#8cc2a6] mx-auto mb-3" />
          <p className="text-base font-semibold text-[#f3efe7]">
            No projects published yet
          </p>
          <p className="text-sm text-[#8a877f] mt-1 max-w-md mx-auto">
            Create your projects in the Admin Studio and attach screenshots, demo videos, and documentation.
          </p>
          <Link
            href="/admin/projects"
            className="editorial-btn-primary mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition"
          >
            <UploadCloud className="w-4 h-4" /> Add Projects in Admin
          </Link>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {projects.map((project, idx) => (
            <motion.article
              key={project.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.48,
                delay: prefersReducedMotion ? 0 : Math.min((idx % 4) * 0.08, 0.28),
                ease: [0.16, 1, 0.3, 1],
              }}
              className="group editorial-card rounded-2xl overflow-hidden hover:-translate-y-1 flex flex-col"
            >
              <Link
                href={`/projects/${project.slug}`}
                className="block aspect-[16/10] bg-[#161a22] overflow-hidden relative shrink-0"
              >
                {project.cover_media?.public_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={project.cover_media.thumbnail_url || project.cover_media.public_url}
                    alt={project.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-[#8a877f]/50">
                    <FolderKanban className="w-8 h-8" />
                  </div>
                )}
                <span className="absolute top-2.5 left-2.5 rounded-full bg-[#0b0d10]/80 border border-white/15 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-semibold text-[#f3efe7] max-w-[80%] truncate">
                  {project.category_label}
                </span>
                {project.media_links.length > 0 && (
                  <span className="absolute bottom-2 right-2 rounded-full bg-[#0b0d10]/80 border border-white/12 px-2 py-0.5 text-[10px] font-mono-meta text-[#d6d2c8]">
                    {project.media_links.length} media
                  </span>
                )}
              </Link>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <Link href={`/projects/${project.slug}`}>
                    <h3 className="text-base font-semibold text-[#f3efe7] leading-snug line-clamp-1 group-hover:text-[#9bcab1] transition-colors">
                      {project.title}
                    </h3>
                  </Link>
                  {(project.tagline || project.description) && (
                    <p className="text-xs text-[#a5a299] leading-relaxed line-clamp-2">
                      {project.tagline || project.description}
                    </p>
                  )}

                  {project.tech_stack.length > 0 && (
                    <div className="pt-1.5 flex flex-wrap gap-1">
                      {project.tech_stack.slice(0, 3).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md bg-white/[0.04] border border-white/10 px-2 py-0.5 text-[10px] font-mono-meta text-[#c4c0b7]"
                        >
                          {tech}
                        </span>
                      ))}
                      {project.tech_stack.length > 3 && (
                        <span className="rounded-md bg-white/[0.03] border border-white/8 px-1.5 py-0.5 text-[10px] font-mono-meta text-[#8a877f]">
                          +{project.tech_stack.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-white/[0.07] flex items-center justify-between gap-2">
                  <Link
                    href={`/projects/${project.slug}`}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9bcab1] hover:text-[#c7e6d6] transition"
                  >
                    Details <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  <div className="flex items-center gap-2.5 text-[#9c9991]">
                    {project.github_url && (
                      <a
                        href={project.github_url}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-[#f5f0e6] transition"
                        title="GitHub Repository"
                        aria-label={`${project.title} GitHub`}
                      >
                        <Github className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {project.live_demo_url && (
                      <a
                        href={project.live_demo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-[#9bcab1] transition"
                        title="Live Demo"
                        aria-label={`${project.title} Live Demo`}
                      >
                        <Globe className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );

  if (!isHomePage) {
    return content;
  }

  return (
    <section
      id="projects"
      className="scroll-mt-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
    >
      {content}
    </section>
  );
}
