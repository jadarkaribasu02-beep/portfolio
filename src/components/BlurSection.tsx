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
            <span className="inline-flex items-center gap-1.5 text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
              <InstagramIcon className="h-3.5 w-3.5 text-[#c64f95]" />
              Instagram Reels Collection
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-[#172342] flex items-center gap-3">
              <span>Blur</span>
            </h2>
            <p className="text-sm sm:text-base text-[#43557a] leading-relaxed">
              A curated selection of visual moments and short reels from Instagram.
            </p>
          </div>

          {instagramHandle && (
            <a
              href={`https://www.instagram.com/${instagramHandle.replace(/^@/, "")}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="group fantasy-glass inline-flex items-center gap-2 self-start sm:self-auto rounded-full px-4 py-2 text-xs font-semibold text-[#172342] hover:border-amber-300/90 hover:text-[#2b62cb] transition"
            >
              <InstagramIcon className="h-3.5 w-3.5 text-[#C13584]" />
              <span>@{instagramHandle.replace(/^@/, "")}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#6c7da3] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#2b62cb]" />
            </a>
          )}
        </div>

        {/* Reels Grid or Clean Empty State */}
        {reels.length === 0 ? (
          <div className="fantasy-glass rounded-3xl border-dashed border-white/90 p-10 text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-100/90 via-purple-100/80 to-sky-100/90 text-[#b44b94] border border-white/90 shadow-2xs">
              <InstagramIcon className="h-5 w-5" />
            </div>
            <p className="text-sm sm:text-base font-semibold text-[#172342]">
              Curated reels arriving soon
            </p>
            <p className="text-xs sm:text-sm text-[#4f6084] max-w-md mx-auto">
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
                  className="group fantasy-card relative flex flex-col overflow-hidden rounded-3xl hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3b6fd8]"
                >
                  {/* Portrait 9:16 Thumbnail */}
                  <div className="relative aspect-[9/16] w-full overflow-hidden bg-gradient-to-br from-sky-100 via-purple-100/80 to-pink-100">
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
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#a84f96]/70 p-4 text-center">
                        <InstagramIcon className="h-7 w-7" />
                        <span className="text-[11px] font-medium text-[#4f6084]">
                          Instagram Reel
                        </span>
                      </div>
                    )}

                    {/* Soft twilight gradient for legibility */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1a2954]/68 via-transparent to-[#2e488a]/12 opacity-80 transition-opacity duration-300 group-hover:opacity-92"
                    />

                    {/* Subtle top Instagram brand mark */}
                    <span className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-[#9c367c] backdrop-blur-md shadow-xs transition-transform duration-300 group-hover:scale-105">
                      <InstagramIcon className="h-3.5 w-3.5" />
                    </span>

                    {/* Centered minimal play badge */}
                    <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#172342] shadow-[0_0_20px_rgba(255,214,102,0.35)] backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
                        <Play className="h-4 w-4 fill-[#172342] ml-0.5" />
                      </span>
                    </span>

                    {/* Caption + Watch label */}
                    <div className="absolute inset-x-0 bottom-0 p-3.5 text-white space-y-1">
                      {reel.caption && (
                        <p className="text-xs font-medium leading-snug line-clamp-2 text-white/95">
                          {reel.caption}
                        </p>
                      )}
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.12em] text-[#ffe596]">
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
