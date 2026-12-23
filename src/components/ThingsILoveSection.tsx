"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Heart, Music2, Star } from "lucide-react";
import {
  formatInterestRating,
  getInterestCategoryMeta,
  INTEREST_CATEGORY_OPTIONS,
  isValidSpotifyPlaylistUrl,
  sanitizeHttpUrl,
} from "@/lib/interest-utils";
import type {
  InterestCategory,
  PersonalInterestItem,
  SpotifyPlaylistSettings,
} from "@/types/cms";

interface ThingsILoveSectionProps {
  spotify: SpotifyPlaylistSettings | null;
  interests: PersonalInterestItem[];
}

function SpotifyLogo({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
    >
      <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12S6.2 22.5 12 22.5 22.5 17.8 22.5 12 17.8 1.5 12 1.5zm4.82 15.14a.75.75 0 01-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.15a.75.75 0 11-.33-1.46c4.57-1.05 8.5-.6 11.66 1.33.36.22.47.68.25 1.03zm1.47-3.27a.94.94 0 01-1.29.31c-3.23-1.98-8.15-2.56-11.97-1.4a.94.94 0 01-.54-1.8c4.36-1.32 9.78-.68 13.49 1.6.44.27.58.85.31 1.29zm.13-3.41c-3.87-2.3-10.26-2.51-13.96-1.39a1.12 1.12 0 11-.65-2.15c4.25-1.29 11.31-1.04 15.77 1.6a1.12 1.12 0 01-1.16 1.94z" />
    </svg>
  );
}

const FANTASY_INTEREST_BADGE: Record<InterestCategory, string> = {
  anime: "bg-pink-100/85 text-pink-900 border-white/85",
  music: "bg-sky-100/85 text-sky-900 border-white/85",
  movies_series: "bg-amber-100/85 text-amber-900 border-white/85",
  games: "bg-violet-100/85 text-violet-900 border-white/85",
  books: "bg-orange-100/85 text-orange-900 border-white/85",
  other: "bg-white/80 text-[#2b3f66] border-white/90",
};

function getEffectiveCover(item: PersonalInterestItem): string | null {
  return item.cover_media?.public_url || item.cover_image_url || null;
}

export function ThingsILoveSection({ spotify, interests }: ThingsILoveSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<"all" | InterestCategory>("all");
  const prefersReducedMotion = useReducedMotion();

  const availableCategories = useMemo(
    () =>
      INTEREST_CATEGORY_OPTIONS.filter((opt) =>
        interests.some((item) => item.category === opt.value)
      ),
    [interests]
  );

  const visibleInterests = useMemo(() => {
    if (selectedCategory === "all") return interests;
    return interests.filter((item) => item.category === selectedCategory);
  }, [interests, selectedCategory]);

  const showSpotify = Boolean(spotify && spotify.is_published);
  const safeSpotifyUrl =
    spotify?.playlist_url && isValidSpotifyPlaylistUrl(spotify.playlist_url)
      ? sanitizeHttpUrl(spotify.playlist_url)
      : "";
  const spotifyArtUrl =
    spotify?.artwork_media?.public_url || spotify?.artwork_url || null;

  const spotifyCardInner = (
    <div className="group fantasy-card flex items-center gap-4 rounded-2xl p-3.5 sm:p-4 hover:-translate-y-0.5 max-w-md w-full">
      {/* Compact square playlist artwork */}
      <div className="relative h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 overflow-hidden rounded-xl border border-white/90 bg-gradient-to-br from-sky-100 via-purple-50 to-pink-100 flex items-center justify-center">
        {spotifyArtUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={spotifyArtUrl}
            alt={spotify?.title || "Blur playlist artwork"}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <Music2 className="h-6 w-6 text-[#2f5db8]/70" />
        )}
      </div>

      {/* Playlist title, subtitle, and equalizer */}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <SpotifyLogo className="h-4 w-4 shrink-0 text-[#1DB954]" />
          <span className="truncate text-sm sm:text-base font-semibold tracking-tight text-[#172342]">
            {spotify?.title || "Blur"}
          </span>
        </div>

        <p className="text-xs text-[#4f6084] line-clamp-1">
          {spotify?.subtitle || "A collection of my favourite sounds."}
        </p>

        <div className="flex items-center gap-2 pt-0.5">
          {/* Subtle animated equalizer bars */}
          <span
            aria-hidden="true"
            className="inline-flex h-3 items-end gap-[2px]"
          >
            <span className="w-[2px] h-full rounded-full bg-[#3b6fd8] animate-eq-bar-1" />
            <span className="w-[2px] h-full rounded-full bg-[#8b6bd6] animate-eq-bar-2" />
            <span className="w-[2px] h-full rounded-full bg-[#e58bb8] animate-eq-bar-3" />
            <span className="w-[2px] h-full rounded-full bg-[#f5b942] animate-eq-bar-4" />
          </span>

          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2f5db8]">
            {safeSpotifyUrl ? "Listen on Spotify" : "Spotify link coming soon"}
            {safeSpotifyUrl && (
              <ArrowUpRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            )}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <section
      id="things-i-love"
      className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-8"
      >
        {/* Editorial Heading + Compact Spotify Collectible Widget */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
              Beyond The Code
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-[#172342]">
              Things I Love
            </h2>
            <p className="text-sm sm:text-base text-[#43557a] leading-relaxed">
              A little collection of things that make me who I am.
            </p>
          </div>

          {showSpotify &&
            (safeSpotifyUrl ? (
              <a
                href={safeSpotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Listen to ${spotify?.title || "Blur"} on Spotify`}
                className="block w-full max-w-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3b6fd8] rounded-2xl"
              >
                {spotifyCardInner}
              </a>
            ) : (
              spotifyCardInner
            ))}
        </div>

        {/* Category Filters (only shown when published items span multiple categories) */}
        {availableCategories.length > 1 && (
          <LayoutGroup id="things-i-love-filter">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
                  selectedCategory === "all"
                    ? "text-white border-transparent"
                    : "bg-white/65 backdrop-blur-md text-[#2b3f66] border-white/85 hover:border-amber-300/90"
                }`}
              >
                {selectedCategory === "all" && (
                  <motion.span
                    layoutId="interests-active-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#2b62cb] via-[#5168e0] to-[#9b5fb2] shadow-[0_6px_16px_-6px_rgba(47,93,184,0.45)]"
                  />
                )}
                <span className="relative z-10">All ({interests.length})</span>
              </button>

              {availableCategories.map((opt) => {
                const active = selectedCategory === opt.value;
                const count = interests.filter((it) => it.category === opt.value).length;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSelectedCategory(opt.value)}
                    className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
                      active
                        ? "text-white border-transparent"
                        : "bg-white/65 backdrop-blur-md text-[#2b3f66] border-white/85 hover:border-amber-300/90"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="interests-active-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-[#2b62cb] via-[#5168e0] to-[#9b5fb2] shadow-[0_6px_16px_-6px_rgba(47,93,184,0.45)]"
                      />
                    )}
                    <span className="relative z-10">
                      {opt.label} ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        )}

        {/* Editorial Collection Grid */}
        {visibleInterests.length === 0 ? (
          <div className="fantasy-glass rounded-3xl border-dashed border-white/90 p-10 text-center space-y-1.5">
            <Heart className="w-6 h-6 text-[#db6ba3] mx-auto mb-1" />
            <p className="text-sm sm:text-base font-semibold text-[#172342]">
              Curating favourites soon
            </p>
            <p className="text-xs sm:text-sm text-[#4f6084] max-w-md mx-auto">
              Add anime, music, movies, games, books, and personal picks in Admin Studio → Things I Love.
            </p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCategory}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
            >
              {visibleInterests.map((item, idx) => {
                const meta = getInterestCategoryMeta(item.category);
                const coverUrl = getEffectiveCover(item);
                const safeLink = sanitizeHttpUrl(item.external_url);
                const ratingLabel = formatInterestRating(item.rating);
                const badgeClass =
                  FANTASY_INTEREST_BADGE[item.category] ?? meta.badgeClass;

                const cardBody = (
                  <>
                    <div className="aspect-[4/5] w-full overflow-hidden bg-gradient-to-br from-sky-100/70 via-purple-50/70 to-pink-100/70 relative">
                      {coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          ref={(el) => {
                            if (el?.complete && el.naturalWidth > 0) {
                              el.classList.remove("opacity-0");
                              el.classList.add("opacity-100");
                            }
                          }}
                          src={coverUrl}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover opacity-0 transition-all duration-700 ease-out group-hover:scale-[1.03]"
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
                        <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-sky-100/80 via-purple-50/70 to-pink-100/80 text-[#7c5cc4]/55">
                          <Heart className="h-7 w-7" />
                        </div>
                      )}

                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-md ${badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      {ratingLabel && (
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/88 border border-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#172342] backdrop-blur-md shadow-2xs">
                          <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-500" />
                          {ratingLabel}
                        </span>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm sm:text-base font-semibold text-[#172342] leading-snug group-hover:text-[#2b62cb] transition-colors">
                            {item.title}
                          </h3>
                          {safeLink && (
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#6c7da3] group-hover:text-[#2b62cb] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          )}
                        </div>
                        {item.description && (
                          <p className="text-xs text-[#43557a] leading-relaxed line-clamp-3">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                );

                return (
                  <motion.article
                    key={item.id}
                    layout="position"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.42,
                      delay: prefersReducedMotion ? 0 : Math.min(idx * 0.05, 0.3),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="group fantasy-card flex flex-col overflow-hidden rounded-3xl hover:-translate-y-1"
                  >
                    {safeLink ? (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-1 flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3b6fd8] rounded-3xl"
                      >
                        {cardBody}
                      </a>
                    ) : (
                      cardBody
                    )}
                  </motion.article>
                );
              })}
            </motion.div>
          </AnimatePresence>
        )}
      </motion.div>
    </section>
  );
}
