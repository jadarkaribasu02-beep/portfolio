"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { GrindPlatformLogo } from "@/components/GrindPlatformLogo";
import { resolveGrindProfileUrl } from "@/lib/grind-utils";
import type { GrindProfile } from "@/types/cms";

interface GrindSectionProps {
  profiles: GrindProfile[];
}

interface CodeforcesLiveStats {
  rating?: number;
  maxRating?: number;
  rank?: string;
  solvedCount?: number;
}

const ACCENT_RING_BY_PLATFORM: Record<string, string> = {
  geeksforgeeks: "hover:border-emerald-400/45 hover:shadow-[0_22px_48px_-24px_rgba(74,222,128,0.22)]",
  leetcode: "hover:border-amber-400/45 hover:shadow-[0_22px_48px_-24px_rgba(251,191,36,0.22)]",
  codeforces: "hover:border-sky-400/45 hover:shadow-[0_22px_48px_-24px_rgba(56,189,248,0.22)]",
  other: "hover:border-[#7fb398]/45",
};

export function GrindSection({ profiles }: GrindSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [cfStats, setCfStats] = useState<Record<string, CodeforcesLiveStats>>({});

  // Optional live enrichment for Codeforces ONLY when a real handle exists in CMS
  useEffect(() => {
    const cfProfiles = profiles.filter(
      (p) => p.platform === "codeforces" && p.username.trim().length > 0
    );
    if (cfProfiles.length === 0) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);

    async function enrichCodeforces() {
      for (const cf of cfProfiles) {
        const handle = cf.username.trim();
        if (cf.rating !== null && cf.problems_solved !== null) continue;
        try {
          const [infoRes, statusRes] = await Promise.all([
            fetch(
              `https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`,
              { signal: controller.signal }
            ),
            fetch(
              `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=1000`,
              { signal: controller.signal }
            ),
          ]);
          const live: CodeforcesLiveStats = {};
          if (infoRes.ok) {
            const infoJson = (await infoRes.json()) as {
              status?: string;
              result?: Array<{ rating?: number; maxRating?: number; rank?: string }>;
            };
            const user = infoJson.status === "OK" ? infoJson.result?.[0] : undefined;
            if (user) {
              if (typeof user.rating === "number") live.rating = user.rating;
              if (typeof user.maxRating === "number") live.maxRating = user.maxRating;
              if (user.rank) live.rank = user.rank;
            }
          }
          if (statusRes.ok) {
            const statusJson = (await statusRes.json()) as {
              status?: string;
              result?: Array<{
                verdict?: string;
                problem?: { contestId?: number; index?: string; name?: string };
              }>;
            };
            if (statusJson.status === "OK" && Array.isArray(statusJson.result)) {
              const solved = new Set<string>();
              for (const sub of statusJson.result) {
                if (sub.verdict === "OK" && sub.problem) {
                  solved.add(
                    `${sub.problem.contestId ?? ""}-${sub.problem.index ?? ""}-${sub.problem.name ?? ""}`
                  );
                }
              }
              if (solved.size > 0) live.solvedCount = solved.size;
            }
          }
          if (Object.keys(live).length > 0) {
            setCfStats((prev) => ({ ...prev, [cf.id]: live }));
          }
        } catch {
          // Silently rely on CMS data if Codeforces API is unreachable
        }
      }
      window.clearTimeout(timer);
    }

    enrichCodeforces();
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [profiles]);

  return (
    <section
      id="grind"
      className="scroll-mt-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-1.5 max-w-2xl"
      >
        <span className="text-[11px] font-mono-meta uppercase tracking-[0.2em] editorial-kicker">
          Coding &amp; Problem Solving
        </span>
        <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[#f5f0e6]">
          Grind
        </h2>
        <p className="font-serif-editorial italic text-lg sm:text-xl text-[#b9b5ab]">
          Late-night DSA sessions, contest streaks, and steady progress across platforms.
        </p>
      </motion.div>

      {profiles.length === 0 ? (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          className="editorial-surface rounded-3xl border-dashed border-white/15 p-10 text-center space-y-1.5"
        >
          <p className="text-sm sm:text-base font-semibold text-[#f3efe7]">
            No coding profiles published yet
          </p>
          <p className="text-xs sm:text-sm text-[#8a877f]">
            Add GeeksforGeeks, LeetCode, or Codeforces handles inside Admin Studio → Grind Platforms.
          </p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {profiles.map((entry, idx) => {
            const profileUrl = resolveGrindProfileUrl(
              entry.platform,
              entry.profile_url,
              entry.username
            );
            const live = cfStats[entry.id];
            const rating = entry.rating ?? live?.rating ?? null;
            const rankLabel = entry.rank_label || live?.rank || "";
            const solved = entry.problems_solved ?? live?.solvedCount ?? null;
            const contests = entry.contests_count ?? null;
            const hasAnyStat = rating !== null || solved !== null || contests !== null;
            const accentClass =
              ACCENT_RING_BY_PLATFORM[entry.platform] ?? ACCENT_RING_BY_PLATFORM.other;

            const cardInner = (
              <div className="flex flex-col justify-between h-full gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/[0.04] border border-white/12 transition-transform duration-300 group-hover:scale-105 group-hover:border-white/25">
                      <GrindPlatformLogo platform={entry.platform} className="h-6 w-6" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[#f3efe7] group-hover:text-white transition-colors truncate">
                        {entry.display_name}
                      </h3>
                      <p className="text-xs font-mono-meta text-[#8a877f] truncate mt-0.5">
                        {entry.username ? `@${entry.username}` : "Handle pending"}
                      </p>
                    </div>
                  </div>

                  {profileUrl && (
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#8a877f] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#9bcab1]" />
                  )}
                </div>

                {entry.tagline && (
                  <p className="text-xs sm:text-sm text-[#b9b5ab] leading-relaxed">
                    {entry.tagline}
                  </p>
                )}

                <div className="pt-3 border-t border-white/[0.07] flex flex-wrap items-center gap-2">
                  {hasAnyStat ? (
                    <>
                      {solved !== null && (
                        <span className="rounded-full bg-[#7fb398]/12 border border-[#7fb398]/28 px-2.5 py-0.5 text-[11px] font-mono-meta text-[#9fd0b6]">
                          {solved.toLocaleString()} solved
                        </span>
                      )}
                      {rating !== null && (
                        <span className="rounded-full bg-white/[0.05] border border-white/12 px-2.5 py-0.5 text-[11px] font-mono-meta text-[#f3efe7]">
                          {rating}
                          {rankLabel ? ` · ${rankLabel}` : ""}
                        </span>
                      )}
                      {contests !== null && (
                        <span className="rounded-full bg-white/[0.04] border border-white/10 px-2.5 py-0.5 text-[11px] font-mono-meta text-[#b9b5ab]">
                          {contests} contests
                        </span>
                      )}
                    </>
                  ) : profileUrl ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] border border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#c4c0b7]">
                      View Profile
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono-meta text-[#7b7870]">
                      Link not added yet
                    </span>
                  )}
                </div>
              </div>
            );

            return (
              <motion.div
                key={entry.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.14 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.52,
                  delay: prefersReducedMotion ? 0 : idx * 0.1,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {profileUrl ? (
                  <a
                    href={profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group editorial-card block h-full rounded-3xl p-6 hover:-translate-y-1 ${accentClass}`}
                  >
                    {cardInner}
                  </a>
                ) : (
                  <div
                    className={`group editorial-card h-full rounded-3xl p-6 hover:-translate-y-0.5 ${accentClass}`}
                  >
                    {cardInner}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
}
