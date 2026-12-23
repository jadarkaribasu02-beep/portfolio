"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, GitCommitHorizontal, Github } from "lucide-react";

interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface ContributionApiResponse {
  total?: Record<string, number>;
  contributions?: ContributionDay[];
}

interface ContributionActivitySectionProps {
  githubUrl?: string | null;
}

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// Muted sage-to-emerald pastel palette suited to the dark charcoal editorial canvas
const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-white/[0.045] border-white/[0.06]",
  1: "bg-[#234134] border-[#2d5645]",
  2: "bg-[#3d735b] border-[#4b8a6d]",
  3: "bg-[#65ab89] border-[#79be9d]",
  4: "bg-[#9fd7bb] border-[#b7e5ce]",
};

function extractGithubUsername(rawUrl: string | null | undefined): string {
  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    if (!parsed.hostname.toLowerCase().includes("github.com")) return "";
    const segment = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
    return /^[a-zA-Z0-9-]+$/.test(segment) ? segment : "";
  } catch {
    return "";
  }
}

export function ContributionActivitySection({
  githubUrl,
}: ContributionActivitySectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const username = useMemo(() => extractGithubUsername(githubUrl), [githubUrl]);

  const [days, setDays] = useState<ContributionDay[]>([]);
  const [totalLastYear, setTotalLastYear] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(username));
  const [error, setError] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<ContributionDay | null>(null);

  useEffect(() => {
    if (!username) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    setLoading(true);
    setError(null);

    async function fetchContributions() {
      try {
        const res = await fetch(
          `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const json = (await res.json()) as ContributionApiResponse;
        const list = Array.isArray(json.contributions) ? json.contributions : [];
        if (list.length === 0) throw new Error("No data");
        setDays(list);
        const computedTotal =
          typeof json.total?.lastYear === "number"
            ? json.total.lastYear
            : typeof json.total?.last === "number"
              ? json.total.last
              : list.reduce((sum, d) => sum + (d.count || 0), 0);
        setTotalLastYear(computedTotal);
      } catch {
        setError("Live GitHub contribution data could not be loaded right now.");
      } finally {
        window.clearTimeout(timer);
        setLoading(false);
      }
    }

    fetchContributions();
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [username]);

  const { weeks, monthLabels, activeDays, longestStreak } = useMemo(() => {
    if (days.length === 0) {
      return {
        weeks: [] as Array<Array<ContributionDay | null>>,
        monthLabels: [] as Array<{ label: string; colIndex: number }>,
        activeDays: 0,
        longestStreak: 0,
      };
    }

    const padded: Array<ContributionDay | null> = [];
    const firstDate = new Date(`${days[0].date}T00:00:00`);
    const leadingBlanks = Number.isNaN(firstDate.getDay()) ? 0 : firstDate.getDay();
    for (let i = 0; i < leadingBlanks; i += 1) padded.push(null);

    let active = 0;
    let streak = 0;
    let maxStreak = 0;

    for (const day of days) {
      padded.push(day);
      if (day.count > 0) {
        active += 1;
        streak += 1;
        if (streak > maxStreak) maxStreak = streak;
      } else {
        streak = 0;
      }
    }

    const groupedWeeks: Array<Array<ContributionDay | null>> = [];
    for (let i = 0; i < padded.length; i += 7) {
      const slice = padded.slice(i, i + 7);
      while (slice.length < 7) slice.push(null);
      groupedWeeks.push(slice);
    }

    const labels: Array<{ label: string; colIndex: number }> = [];
    let lastMonth = -1;
    groupedWeeks.forEach((week, colIndex) => {
      const firstReal = week.find((d) => d !== null);
      if (!firstReal) return;
      const month = Number(firstReal.date.split("-")[1]) - 1;
      if (month >= 0 && month <= 11 && month !== lastMonth) {
        lastMonth = month;
        if (labels.length === 0 || colIndex - labels[labels.length - 1].colIndex >= 3) {
          labels.push({ label: MONTH_NAMES[month], colIndex });
        }
      }
    });

    return {
      weeks: groupedWeeks,
      monthLabels: labels,
      activeDays: active,
      longestStreak: maxStreak,
    };
  }, [days]);

  return (
    <section
      id="contributions"
      className="scroll-mt-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div className="space-y-1">
          <span className="text-[11px] font-mono-meta uppercase tracking-[0.2em] editorial-kicker">
            Open Source &amp; Commits
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[#f5f0e6]">
            Contribution Activity
          </h2>
          <p className="font-serif-editorial italic text-lg sm:text-xl text-[#b9b5ab]">
            Daily shipping cadence over the past year.
          </p>
        </div>

        {username && (
          <a
            href={`https://github.com/${encodeURIComponent(username)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group editorial-surface inline-flex items-center gap-2 self-start sm:self-auto rounded-full px-4 py-1.5 text-xs font-semibold text-[#e6e1d7] hover:border-[#7fb398]/50 hover:text-white transition"
          >
            <Github className="w-3.5 h-3.5 text-[#9bcab1]" />
            <span>@{username}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#8a877f] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#9bcab1]" />
          </a>
        )}
      </motion.div>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.985 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.56, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        className="editorial-surface rounded-3xl p-5 sm:p-7 space-y-5"
      >
        {!username ? (
          <div className="py-8 text-center space-y-1.5">
            <GitCommitHorizontal className="w-7 h-7 text-[#8a877f] mx-auto" />
            <p className="text-sm font-semibold text-[#f3efe7]">
              GitHub profile URL not configured yet
            </p>
            <p className="text-xs text-[#8a877f]">
              Add your GitHub URL in Admin Settings to display your live contribution graph.
            </p>
          </div>
        ) : loading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-4 w-52 rounded-full bg-white/[0.08]" />
            <div className="h-[116px] w-full rounded-2xl bg-white/[0.04]" />
          </div>
        ) : error || weeks.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <GitCommitHorizontal className="w-7 h-7 text-[#8a877f] mx-auto" />
            <p className="text-sm font-semibold text-[#f3efe7]">
              {error || "No contribution data available."}
            </p>
            <a
              href={`https://github.com/${encodeURIComponent(username)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9bcab1] hover:underline"
            >
              View contributions directly on GitHub <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#b9b5ab]">
                <span className="font-semibold text-[#f5f0e6] font-mono-meta">
                  {totalLastYear?.toLocaleString() ?? 0}
                </span>{" "}
                contributions in the last year
              </p>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-meta text-[#b9b5ab]">
                <span className="rounded-full bg-white/[0.04] border border-white/10 px-2.5 py-0.5">
                  {activeDays} active days
                </span>
                <span className="rounded-full bg-[#7fb398]/12 border border-[#7fb398]/28 px-2.5 py-0.5 text-[#b2dec6]">
                  Best streak: {longestStreak}d
                </span>
              </div>
            </div>

            <div className="overflow-x-auto pb-2" data-lenis-prevent>
              <div className="inline-block min-w-max">
                <div className="relative h-4 mb-1.5 ml-8 text-[10px] font-mono-meta text-[#8a877f]">
                  {monthLabels.map((m) => (
                    <span
                      key={`${m.label}-${m.colIndex}`}
                      className="absolute top-0 whitespace-nowrap"
                      style={{ left: `${m.colIndex * 14}px` }}
                    >
                      {m.label}
                    </span>
                  ))}
                </div>

                <div className="flex items-start gap-2">
                  <div className="grid grid-rows-7 gap-[3px] text-[10px] font-mono-meta text-[#8a877f] w-6 leading-none select-none">
                    <span className="h-[11px]" />
                    <span className="h-[11px] flex items-center">Mon</span>
                    <span className="h-[11px]" />
                    <span className="h-[11px] flex items-center">Wed</span>
                    <span className="h-[11px]" />
                    <span className="h-[11px] flex items-center">Fri</span>
                    <span className="h-[11px]" />
                  </div>

                  <div className="flex gap-[3px]">
                    {weeks.map((week, wIdx) => (
                      <motion.div
                        key={wIdx}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.1 }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.28,
                          delay: prefersReducedMotion ? 0 : Math.min(wIdx * 0.011, 0.5),
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="grid grid-rows-7 gap-[3px]"
                      >
                        {week.map((day, dIdx) =>
                          day ? (
                            <span
                              key={day.date}
                              onMouseEnter={() => setHoveredDay(day)}
                              onMouseLeave={() => setHoveredDay(null)}
                              title={`${day.count} contribution${day.count === 1 ? "" : "s"} on ${day.date}`}
                              className={`h-[11px] w-[11px] rounded-[3px] border transition-transform duration-150 hover:scale-125 ${LEVEL_COLORS[day.level] ?? LEVEL_COLORS[0]}`}
                            />
                          ) : (
                            <span key={`blank-${wIdx}-${dIdx}`} className="h-[11px] w-[11px]" />
                          )
                        )}
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-[#8a877f]">
              <span className="font-mono-meta min-h-[16px]">
                {hoveredDay
                  ? `${hoveredDay.count} contribution${hoveredDay.count === 1 ? "" : "s"} · ${new Date(
                      `${hoveredDay.date}T00:00:00`
                    ).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}`
                  : "Hover any square to inspect daily activity."}
              </span>

              <div className="flex items-center gap-1.5">
                <span>Less</span>
                {([0, 1, 2, 3, 4] as const).map((lvl) => (
                  <span
                    key={lvl}
                    className={`h-[10px] w-[10px] rounded-[2px] border ${LEVEL_COLORS[lvl]}`}
                  />
                ))}
                <span>More</span>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </section>
  );
}
