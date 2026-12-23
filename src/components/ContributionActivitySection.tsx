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
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-white/62 border-white/85",
  1: "bg-[#d8f5df] border-[#bceac7]",
  2: "bg-[#a3e5b6] border-[#82d89b]",
  3: "bg-[#5ecc82] border-[#42b869]",
  4: "bg-[#2c9c56] border-[#217e43]",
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
        if (!res.ok) {
          throw new Error(`Status ${res.status}`);
        }
        const json = (await res.json()) as ContributionApiResponse;
        const list = Array.isArray(json.contributions) ? json.contributions : [];
        if (list.length === 0) {
          throw new Error("No contribution data returned");
        }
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

  // Group flat daily list into Sun..Sat weekly columns with month headers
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
      className="scroll-mt-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
              Open Source &amp; Commits
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-[#172342] mt-1">
              Contribution Activity
            </h2>
          </div>

          {username && (
            <a
              href={`https://github.com/${encodeURIComponent(username)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group fantasy-glass inline-flex items-center gap-2 self-start sm:self-auto rounded-full px-4 py-1.5 text-xs font-semibold text-[#1f3159] hover:border-amber-300 hover:text-[#2b62cb] transition"
            >
              <Github className="w-3.5 h-3.5 text-[#2b62cb]" />
              <span>@{username}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#6c7da3] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#2b62cb]" />
            </a>
          )}
        </div>

        <div className="fantasy-glass rounded-3xl p-5 sm:p-7 space-y-5">
          {!username ? (
            <div className="py-8 text-center space-y-1.5">
              <GitCommitHorizontal className="w-7 h-7 text-[#55668c] mx-auto" />
              <p className="text-sm font-semibold text-[#172342]">
                GitHub profile URL not configured yet
              </p>
              <p className="text-xs text-[#55668c]">
                Add your GitHub URL in Admin Settings to display your live contribution graph.
              </p>
            </div>
          ) : loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-4 w-52 rounded-full bg-white/75" />
              <div className="h-[116px] w-full rounded-2xl bg-white/55" />
            </div>
          ) : error || weeks.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <GitCommitHorizontal className="w-7 h-7 text-[#55668c] mx-auto" />
              <p className="text-sm font-semibold text-[#172342]">
                {error || "No contribution data available."}
              </p>
              <a
                href={`https://github.com/${encodeURIComponent(username)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2b62cb] hover:underline"
              >
                View contributions directly on GitHub <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          ) : (
            <>
              {/* Live Summary Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#36486e]">
                  <span className="font-semibold text-[#172342] font-mono-meta">
                    {totalLastYear?.toLocaleString() ?? 0}
                  </span>{" "}
                  contributions in the last year
                </p>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-meta text-[#43557a]">
                  <span className="rounded-full bg-white/70 border border-white/90 px-2.5 py-0.5">
                    {activeDays} active days
                  </span>
                  <span className="rounded-full bg-[#e4f9e9] border border-[#c3edd0] px-2.5 py-0.5 text-[#1f6b3a]">
                    Best streak: {longestStreak}d
                  </span>
                </div>
              </div>

              {/* Scrollable Responsive Heatmap */}
              <div className="overflow-x-auto pb-2" data-lenis-prevent>
                <div className="inline-block min-w-max">
                  {/* Month Labels */}
                  <div className="relative h-4 mb-1.5 ml-8 text-[10px] font-mono-meta text-[#55668c]">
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
                    {/* Day of Week Labels */}
                    <div className="grid grid-rows-7 gap-[3px] text-[10px] font-mono-meta text-[#55668c] w-6 leading-none select-none">
                      <span className="h-[11px]" />
                      <span className="h-[11px] flex items-center">Mon</span>
                      <span className="h-[11px]" />
                      <span className="h-[11px] flex items-center">Wed</span>
                      <span className="h-[11px]" />
                      <span className="h-[11px] flex items-center">Fri</span>
                      <span className="h-[11px]" />
                    </div>

                    {/* Weekly Columns */}
                    <div className="flex gap-[3px]">
                      {weeks.map((week, wIdx) => (
                        <motion.div
                          key={wIdx}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.1 }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.28,
                            delay: prefersReducedMotion ? 0 : Math.min(wIdx * 0.012, 0.52),
                            ease: [0.22, 1, 0.36, 1],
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

              {/* Footer: Hover readout + Legend */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-[#55668c]">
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
        </div>
      </motion.div>
    </section>
  );
}
