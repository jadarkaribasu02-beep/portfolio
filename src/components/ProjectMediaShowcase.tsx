"use client";

import { useMemo, useState } from "react";
import { FileText, Film, Play } from "lucide-react";
import { MediaLightbox } from "@/components/MediaLightbox";
import { formatDuration, formatFileSize, groupProjectMediaByRole } from "@/lib/media-utils";
import type { MediaItemEnriched, ProjectWithDetails } from "@/types/cms";

export function ProjectMediaShowcase({ project }: { project: ProjectWithDetails }) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const groupedSections = useMemo(
    () => groupProjectMediaByRole(project.media_links),
    [project.media_links]
  );

  // Flat list of MediaItemEnriched for seamless Lightbox prev/next navigation across the project
  const flatLightboxItems: MediaItemEnriched[] = useMemo(() => {
    const items: MediaItemEnriched[] = [];
    for (const group of groupedSections) {
      for (const link of group.items) {
        if (!link.media) continue;
        items.push({
          ...link.media,
          caption: link.caption_override || link.media.caption,
          category: null,
          albums: [],
          projects: [
            {
              id: project.id,
              title: project.title,
              slug: project.slug,
              role: link.role,
            },
          ],
        });
      }
    }
    return items;
  }, [groupedSections, project.id, project.slug, project.title]);

  const indexByLinkId = useMemo(() => {
    const map = new Map<string, number>();
    let idx = 0;
    for (const group of groupedSections) {
      for (const link of group.items) {
        if (!link.media) continue;
        map.set(link.id, idx);
        idx += 1;
      }
    }
    return map;
  }, [groupedSections]);

  if (groupedSections.length === 0) {
    return (
      <div className="editorial-surface rounded-3xl border-dashed border-white/15 p-12 text-center">
        <p className="text-base font-semibold text-[#f3efe7]">
          No media attached to {project.title} yet
        </p>
        <p className="text-sm text-[#8a877f] mt-1">
          Upload screenshots, development photographs, presentation shots, or demo videos in Admin Studio → Projects.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {groupedSections.map((group) => (
        <section key={group.role} className="space-y-4">
          <div className="border-b border-white/[0.08] pb-3">
            <h2 className="text-xl sm:text-2xl font-semibold text-[#f3efe7]">
              {group.label}
            </h2>
            <p className="text-xs sm:text-sm text-[#8a877f] mt-0.5">{group.description}</p>
          </div>

          <div
            className={
              group.role === "demo_video"
                ? "grid grid-cols-1 md:grid-cols-2 gap-6"
                : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
            }
          >
            {group.items.map((link) => {
              const m = link.media!;
              const idx = indexByLinkId.get(link.id) ?? 0;

              return (
                <div
                  key={link.id}
                  onClick={() => setLightboxIdx(idx)}
                  className="editorial-card group cursor-pointer rounded-2xl overflow-hidden hover:-translate-y-0.5"
                >
                  {m.media_type === "image" ? (
                    <div className="aspect-[16/10] bg-[#161a22] overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.public_url}
                        alt={link.caption_override || m.caption || m.title}
                        loading="lazy"
                        className="h-full w-full object-cover group-hover:scale-[1.03] transition duration-500"
                      />
                    </div>
                  ) : m.media_type === "video" ? (
                    <div className="relative aspect-video bg-[#0b0d10] overflow-hidden">
                      {m.thumbnail_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={m.thumbnail_url}
                          alt={m.title}
                          loading="lazy"
                          className="h-full w-full object-cover opacity-90"
                        />
                      ) : (
                        <video
                          src={m.public_url}
                          preload="metadata"
                          muted
                          className="h-full w-full object-cover opacity-85"
                        />
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition">
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f3efe7] text-[#0e1116] shadow-lg group-hover:scale-110 transition">
                          <Play className="w-6 h-6 fill-[#0e1116] ml-0.5" />
                        </span>
                      </div>
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-0.5 text-xs font-mono-meta text-white">
                        <Film className="w-3.5 h-3.5" /> {formatDuration(m.duration_seconds)}
                      </span>
                    </div>
                  ) : (
                    <div className="p-6 bg-[#141820] flex items-center gap-4">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] border border-white/10 text-[#9bcab1]">
                        <FileText className="w-6 h-6" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#f3efe7] truncate">
                          {m.title}
                        </p>
                        <p className="text-xs font-mono-meta text-[#8a877f]">
                          {m.file_name} · {formatFileSize(m.file_size)}
                        </p>
                      </div>
                    </div>
                  )}

                  {m.media_type !== "document" && (
                    <div className="p-4">
                      <p className="text-sm font-semibold text-[#f3efe7] truncate">
                        {m.title}
                      </p>
                      {(link.caption_override || m.caption || m.description) && (
                        <p className="mt-1 text-xs text-[#9c9991] line-clamp-2">
                          {link.caption_override || m.caption || m.description}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <MediaLightbox
        items={flatLightboxItems}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onSelectIndex={setLightboxIdx}
      />
    </div>
  );
}
