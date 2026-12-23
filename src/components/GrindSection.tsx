"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

interface GrindPlatform {
  id: "gfg" | "leetcode" | "codeforces";
  name: string;
  tagline: string;
  username: string;
  profileUrl: string;
  accentGlow: string;
  badgeStyle: string;
  iconBg: string;
  renderLogo: () => React.ReactNode;
}

interface CodeforcesLiveStats {
  rating?: number;
  maxRating?: number;
  rank?: string;
  solvedCount?: number;
}

function GeeksforGeeksLogo() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 26"
      className="h-6 w-11"
      fill="none"
    >
      <path
        d="M23.95 13H12.9a6.85 6.85 0 1 1 2.2-5.05l2.7-2.7A10.7 10.7 0 1 0 21.8 17H24v-4h-.05Z"
        fill="#2F8D46"
      />
      <path
        d="M24.05 13H35.1a6.85 6.85 0 1 0-2.2-5.05l-2.7-2.7A10.7 10.7 0 1 1 26.2 17H24v-4h.05Z"
        fill="#2F8D46"
      />
    </svg>
  );
}

function LeetCodeLogo() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-7 w-7"
      fill="none"
    >
      <path
        d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0z"
        fill="#1F2937"
      />
      <path
        d="M10.615 12.816a1.384 1.384 0 0 0 0 2.768h9.727a1.384 1.384 0 0 0 0-2.768h-9.727z"
        fill="#FFA116"
      />
    </svg>
  );
}

function CodeforcesLogo() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-7 w-7"
      fill="none"
    >
      <rect x="2" y="9" width="5.2" height="12" rx="1.6" fill="#F4C10F" />
      <rect x="9.4" y="3" width="5.2" height="18" rx="1.6" fill="#1F8ACB" />
      <rect x="16.8" y="12" width="5.2" height="9" rx="1.6" fill="#C62828" />
    </svg>
  );
}

function cleanHandle(raw: string | undefined): string {
  return (raw ?? "").trim().replace(/^@/, "");
}

function resolveProfileUrl(
  explicitUrl: string | undefined,
  handle: string,
  fallbackBuilder: (h: string) => string
): string {
  const trimmed = (explicitUrl ?? "").trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return handle ? fallbackBuilder(handle) : "";
}

export function GrindSection() {
  const prefersReducedMotion = useReducedMotion();

  const gfgHandle = cleanHandle(process.env.NEXT_PUBLIC_GFG_USERNAME);
  const lcHandle = cleanHandle(process.env.NEXT_PUBLIC_LEETCODE_USERNAME);
  const cfHandle = cleanHandle(process.env.NEXT_PUBLIC_CODEFORCES_USERNAME);

  const [cfStats, setCfStats] = useState<CodeforcesLiveStats | null>(null);

  // Fetch live public Codeforces data ONLY when a real handle is configured
  useEffect(() => {
    if (!cfHandle) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);

    async function loadCodeforces() {
      try {
        const [infoRes, statusRes] = await Promise.all([
          fetch(
            `https://codeforces.com/api/user.info?handles=${encodeURIComponent(cfHandle)}`,
            { signal: controller.signal }
          ),
          fetch(
            `https://codeforces.com/api/user.status?handle=${encodeURIComponent(cfHandle)}&from=1&count=1000`,
            { signal: controller.signal }
          ),
        ]);

        const nextStats: CodeforcesLiveStats = {};

        if (infoRes.ok) {
          const infoJson = (await infoRes.json()) as {
            status?: string;
            result?: Array<{ rating?: number; maxRating?: number; rank?: string }>;
          };
          const user = infoJson.status === "OK" ? infoJson.result?.[0] : undefined;
          if (user) {
            if (typeof user.rating === "number") nextStats.rating = user.rating;
            if (typeof user.maxRating === "number") nextStats.maxRating = user.maxRating;
            if (user.rank) nextStats.rank = user.rank;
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
            if (solved.size > 0) nextStats.solvedCount = solved.size;
          }
        }

        if (Object.keys(nextStats).length > 0) {
          setCfStats(nextStats);
        }
      } catch {
        // Gracefully show profile card without fabricated stats if offline/blocked
      } finally {
        window.clearTimeout(timer);
      }
    }

    loadCodeforces();
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cfHandle]);

  const platforms: GrindPlatform[] = [
    {
      id: "gfg",
      name: "GeeksforGeeks",
      tagline: "Consistent DSA drills, core concepts & problem solving.",
      username: gfgHandle,
      profileUrl: resolveProfileUrl(
        process.env.NEXT_PUBLIC_GFG_URL,
        gfgHandle,
        (h) => `https://www.geeksforgeeks.org/user/${encodeURIComponent(h)}/`
      ),
      accentGlow: "hover:shadow-[0_18px_38px_-20px_rgba(47,141,70,0.4)]",
      badgeStyle: "bg-emerald-50/90 text-emerald-800 border-emerald-200/80",
      iconBg: "from-emerald-100/90 via-white/90 to-green-50/90",
      renderLogo: () => <GeeksforGeeksLogo />,
    },
    {
      id: "leetcode",
      name: "LeetCode",
      tagline: "Daily algorithmic thinking, patterns & contest grind.",
      username: lcHandle,
      profileUrl: resolveProfileUrl(
        process.env.NEXT_PUBLIC_LEETCODE_URL,
        lcHandle,
        (h) => `https://leetcode.com/u/${encodeURIComponent(h)}/`
      ),
      accentGlow: "hover:shadow-[0_18px_38px_-20px_rgba(255,161,22,0.42)]",
      badgeStyle: "bg-amber-50/90 text-amber-900 border-amber-200/80",
      iconBg: "from-amber-100/90 via-white/90 to-orange-50/90",
      renderLogo: () => <LeetCodeLogo />,
    },
    {
      id: "codeforces",
      name: "Codeforces",
      tagline: "Timed contests, sharp heuristics & speed under pressure.",
      username: cfHandle,
      profileUrl: resolveProfileUrl(
        process.env.NEXT_PUBLIC_CODEFORCES_URL,
        cfHandle,
        (h) => `https://codeforces.com/profile/${encodeURIComponent(h)}`
      ),
      accentGlow: "hover:shadow-[0_18px_38px_-20px_rgba(31,138,203,0.4)]",
      badgeStyle: "bg-sky-50/90 text-sky-900 border-sky-200/80",
      iconBg: "from-sky-100/90 via-white/90 to-pink-50/80",
      renderLogo: () => <CodeforcesLogo />,
    },
  ];

  return (
    <section
      id="grind"
      className="scroll-mt-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-6"
      >
        <div className="space-y-1.5 max-w-xl">
          <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
            Coding &amp; Problem Solving
          </span>
          <h2 className="font-display text-3xl sm:text-4xl text-[#172342]">
            Grind
          </h2>
          <p className="text-sm sm:text-base text-[#43557a] leading-relaxed">
            Late-night DSA sessions, contest streaks, and steady progress across platforms.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {platforms.map((platform, idx) => {
            const isLinked = Boolean(platform.profileUrl);
            const hasCfStats =
              platform.id === "codeforces" &&
              Boolean(
                cfStats &&
                  (typeof cfStats.rating === "number" ||
                    typeof cfStats.solvedCount === "number")
              );

            const inner = (
              <div className="flex flex-col justify-between h-full gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${platform.iconBg} border border-white/95 shadow-2xs transition-transform duration-300 group-hover:scale-105`}
                    >
                      {platform.renderLogo()}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[#172342] group-hover:text-[#2b62cb] transition-colors truncate">
                        {platform.name}
                      </h3>
                      <p className="text-xs font-mono-meta text-[#55668c] truncate mt-0.5">
                        {platform.username ? `@${platform.username}` : "Profile handle pending"}
                      </p>
                    </div>
                  </div>

                  {isLinked && (
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#6c7da3] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#2b62cb]" />
                  )}
                </div>

                <p className="text-xs sm:text-sm text-[#43557a] leading-relaxed">
                  {platform.tagline}
                </p>

                <div className="pt-3 border-t border-white/75 flex flex-wrap items-center justify-between gap-2">
                  {hasCfStats && cfStats ? (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {typeof cfStats.rating === "number" && (
                        <span className="rounded-full bg-white/80 border border-white/95 px-2.5 py-0.5 font-mono-meta font-semibold text-[#172342]">
                          {cfStats.rating}
                          {cfStats.rank ? ` · ${cfStats.rank}` : ""}
                        </span>
                      )}
                      {typeof cfStats.solvedCount === "number" && (
                        <span className="rounded-full bg-sky-100/80 border border-sky-200/80 px-2.5 py-0.5 font-mono-meta text-[#1d4e89]">
                          {cfStats.solvedCount}+ solved
                        </span>
                      )}
                    </div>
                  ) : isLinked ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${platform.badgeStyle}`}
                    >
                      View Profile
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/60 px-2.5 py-0.5 text-[11px] font-medium text-[#55668c]">
                      Link not added yet
                    </span>
                  )}
                </div>
              </div>
            );

            return (
              <motion.div
                key={platform.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.48,
                  delay: prefersReducedMotion ? 0 : idx * 0.09,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {isLinked ? (
                  <a
                    href={platform.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group fantasy-card block h-full rounded-3xl p-5 hover:-translate-y-1 ${platform.accentGlow}`}
                  >
                    {inner}
                  </a>
                ) : (
                  <div
                    className={`group fantasy-card h-full rounded-3xl p-5 hover:-translate-y-0.5 ${platform.accentGlow}`}
                  >
                    {inner}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
