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
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.52, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {showSectionHeader && (
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
              Engineering Showcase
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-[#172342] mt-1">
              Featured Projects
            </h2>
          </div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2b62cb] hover:text-[#1d4ca6] transition"
          >
            All Projects{typeof totalCount === "number" && totalCount > 0 ? ` (${totalCount})` : ""}{" "}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="fantasy-glass rounded-3xl border-dashed border-white/90 p-10 text-center">
          <FolderKanban className="w-9 h-9 text-[#5c6be2] mx-auto mb-3" />
          <p className="text-base font-semibold text-[#172342]">
            No projects published yet
          </p>
          <p className="text-sm text-[#4f6084] mt-1 max-w-md mx-auto">
            Create your projects in the Admin Studio and attach screenshots, demo videos, and documentation.
          </p>
          <Link
            href="/admin/projects"
            className="fantasy-btn-primary mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition"
          >
            <UploadCloud className="w-4 h-4" /> Add Projects in Admin
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {projects.map((project, idx) => (
            <motion.article
              key={project.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.44,
                delay: prefersReducedMotion ? 0 : Math.min((idx % 4) * 0.06, 0.24),
                ease: [0.22, 1, 0.36, 1],
              }}
              className="group fantasy-card rounded-2xl overflow-hidden hover:-translate-y-1 flex flex-col"
            >
              <Link
                href={`/projects/${project.slug}`}
                className="block aspect-[16/10] bg-gradient-to-br from-sky-100 via-purple-50 to-pink-100 overflow-hidden relative shrink-0"
              >
                {project.cover_media?.public_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={project.cover_media.thumbnail_url || project.cover_media.public_url}
                    alt={project.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-[#7c5cc4]/50">
                    <FolderKanban className="w-8 h-8" />
                  </div>
                )}
                <span className="absolute top-2.5 left-2.5 rounded-full bg-white/88 border border-white/95 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-semibold text-[#1e325c] shadow-2xs max-w-[80%] truncate">
                  {project.category_label}
                </span>
                {project.media_links.length > 0 && (
                  <span className="absolute bottom-2 right-2 rounded-full bg-[#172342]/70 backdrop-blur-xs px-2 py-0.5 text-[10px] font-mono-meta text-white">
                    {project.media_links.length} media
                  </span>
                )}
              </Link>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <Link href={`/projects/${project.slug}`}>
                    <h3 className="text-base font-semibold text-[#172342] leading-snug line-clamp-1 group-hover:text-[#2b62cb] transition-colors">
                      {project.title}
                    </h3>
                  </Link>
                  {(project.tagline || project.description) && (
                    <p className="text-xs text-[#43557a] leading-relaxed line-clamp-2">
                      {project.tagline || project.description}
                    </p>
                  )}

                  {project.tech_stack.length > 0 && (
                    <div className="pt-1.5 flex flex-wrap gap-1">
                      {project.tech_stack.slice(0, 3).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md bg-white/75 border border-white/90 px-2 py-0.5 text-[10px] font-mono-meta text-[#2b3f66]"
                        >
                          {tech}
                        </span>
                      ))}
                      {project.tech_stack.length > 3 && (
                        <span className="rounded-md bg-sky-50/80 border border-white/90 px-1.5 py-0.5 text-[10px] font-mono-meta text-[#4f6084]">
                          +{project.tech_stack.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-white/75 flex items-center justify-between gap-2">
                  <Link
                    href={`/projects/${project.slug}`}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2b62cb] hover:text-[#1d4ca6] transition"
                  >
                    Details <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  <div className="flex items-center gap-2.5 text-[#43557a]">
                    {project.github_url && (
                      <a
                        href={project.github_url}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-[#172342] transition"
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
                        className="hover:text-[#2b62cb] transition"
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
    </motion.div>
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
