import type { InterestCategory } from "@/types/cms";

export const INTEREST_CATEGORY_OPTIONS: Array<{
  value: InterestCategory;
  label: string;
  badgeClass: string;
}> = [
  {
    value: "anime",
    label: "Anime",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
  },
  {
    value: "music",
    label: "Music",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200/80",
  },
  {
    value: "movies_series",
    label: "Movies & Series",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
  },
  {
    value: "games",
    label: "Games",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200/80",
  },
  {
    value: "books",
    label: "Books",
    badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
  },
  {
    value: "other",
    label: "Other",
    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-200",
  },
];

export const VALID_INTEREST_CATEGORIES: ReadonlySet<string> = new Set(
  INTEREST_CATEGORY_OPTIONS.map((item) => item.value)
);

export function getInterestCategoryMeta(category: InterestCategory) {
  return (
    INTEREST_CATEGORY_OPTIONS.find((item) => item.value === category) ??
    INTEREST_CATEGORY_OPTIONS[INTEREST_CATEGORY_OPTIONS.length - 1]
  );
}

export function normalizeInterestCategory(raw: unknown): InterestCategory {
  if (typeof raw === "string" && VALID_INTEREST_CATEGORIES.has(raw)) {
    return raw as InterestCategory;
  }
  return "other";
}

export function sanitizeHttpUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export function isValidSpotifyPlaylistUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "open.spotify.com" || parsed.hostname === "spotify.link")
    );
  } catch {
    return false;
  }
}

export function parseInterestRating(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  if (num < 0 || num > 10) return null;
  return Math.round(num * 10) / 10;
}

export function formatInterestRating(rating: number | null | undefined): string | null {
  if (rating === null || rating === undefined || !Number.isFinite(Number(rating))) {
    return null;
  }
  const num = Number(rating);
  return Number.isInteger(num) ? `${num}/10` : `${num.toFixed(1)}/10`;
}
