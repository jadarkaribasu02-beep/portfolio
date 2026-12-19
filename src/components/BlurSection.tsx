"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Play } from "lucide-react";
import { InstagramIcon } from "@/components/InstagramIcon";
import { isSafeImageUrl } from "@/lib/blur-utils";
import type { BlurReel } from "@/types/cms";

interface BlurSectionProps {
  reels: BlurReel[];
  instagramHandle?: string;
}

export function BlurSection({ reels, instagramHandle }: BlurSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="blur"
      className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-7"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono-meta uppercase tracking-wider text-emerald-700">
              <InstagramIcon className="h-3.5 w-3.5 text-emerald-700" />
              Instagram Reels Collection
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-neutral-900 flex items-center gap-3">
              <span>Blur</span>
            </h2>
            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
              A curated selection of visual moments and short reels from Instagram.
            </p>
          </div>

          {instagramHandle && (
            <a
              href={`https://www.instagram.com/${instagramHandle.replace(/^@/, "")}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 self-start sm:self-auto rounded-full border border-[#e3ddd0] bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:border-emerald-300 hover:text-emerald-800 transition shadow-2xs"
            >
              <InstagramIcon className="h-3.5 w-3.5 text-[#C13584]" />
              <span>@{instagramHandle.replace(/^@/, "")}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-700" />
            </a>
          )}
        </div>

        {/* Reels Grid or Clean Empty State */}
        {reels.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#dcd5c7] bg-white/80 p-10 text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f8edf2] via-[#faf8f5] to-[#e7f5ed] text-emerald-700 border border-[#e5dfd3]">
              <InstagramIcon className="h-5 w-5" />
            </div>
            <p className="text-sm sm:text-base font-semibold text-neutral-900">
              Curated reels arriving soon
            </p>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-md mx-auto">
              Connect Instagram or add selected Reels in Admin Studio → Blur Reels (up to 15 published highlights).
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
            {reels.slice(0, 15).map((reel, idx) => {
              const hasThumb = Boolean(reel.thumbnail_url && isSafeImageUrl(reel.thumbnail_url));
              return (
                <motion.a
                  key={reel.id}
                  href={reel.reel_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={reel.caption ? `Watch reel: ${reel.caption.slice(0, 60)}` : "Open Instagram Reel"}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.42,
                    delay: prefersReducedMotion ? 0 : Math.min(idx * 0.04, 0.32),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group relative flex flex-col overflow-hidden rounded-3xl border border-[#e6e0d5] bg-white shadow-[0_10px_28px_-22px_rgba(17,24,20,0.22)] transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300/85 hover:shadow-[0_18px_36px_-20px_rgba(5,150,105,0.24)] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  {/* Portrait 9:16 Thumbnail */}
                  <div className="relative aspect-[9/16] w-full overflow-hidden bg-gradient-to-br from-[#f3efe7] via-[#edf6f0] to-[#f7edf2]">
                    {hasThumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        ref={(el) => {
                          if (el?.complete && el.naturalWidth > 0) {
                            el.classList.remove("opacity-0");
                            el.classList.add("opacity-100");
                          }
                        }}
                        src={reel.thumbnail_url}
                        alt={reel.caption ? reel.caption.slice(0, 80) : "Instagram Reel thumbnail"}
                        loading="lazy"
                        className="h-full w-full object-cover opacity-0 transition-all duration-700 ease-out group-hover:scale-[1.04]"
                        onLoad={(e) => {
                          e.currentTarget.classList.remove("opacity-0");
                          e.currentTarget.classList.add("opacity-100");
                        }}
                        onError={(e) => {
                          e.currentTarget.classList.remove("opacity-0");
                          e.currentTarget.classList.add("opacity-100");
                        }}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-emerald-700/60 p-4 text-center">
                        <InstagramIcon className="h-7 w-7" />
                        <span className="text-[11px] font-medium text-neutral-500">
                          Instagram Reel
                        </span>
                      </div>
                    )}

                    {/* Subtle warm vignette for legibility */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10 opacity-75 transition-opacity duration-300 group-hover:opacity-90"
                    />

                    {/* Subtle top Instagram brand mark */}
                    <span className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-neutral-800 backdrop-blur-xs shadow-xs transition-transform duration-300 group-hover:scale-105">
                      <InstagramIcon className="h-3.5 w-3.5" />
                    </span>

                    {/* Centered minimal play badge */}
                    <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-md backdrop-blur-xs transition-transform duration-300 group-hover:scale-110">
                        <Play className="h-4 w-4 fill-neutral-900 ml-0.5" />
                      </span>
                    </span>

                    {/* Caption + Watch label */}
                    <div className="absolute inset-x-0 bottom-0 p-3.5 text-white space-y-1">
                      {reel.caption && (
                        <p className="text-xs font-medium leading-snug line-clamp-2 text-white/95">
                          {reel.caption}
                        </p>
                      )}
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.12em] text-emerald-200">
                        Open on Instagram
                        <ArrowUpRight className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                </motion.a>
              );
            })}
          </div>
        )}
      </motion.div>
    </section>
  );
}
