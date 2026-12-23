import type { GrindPlatformKey } from "@/types/cms";

export const GRIND_PLATFORM_OPTIONS: Array<{
  value: GrindPlatformKey;
  label: string;
  defaultTagline: string;
  urlPlaceholder: string;
  urlBuilder: ((username: string) => string) | null;
}> = [
  {
    value: "geeksforgeeks",
    label: "GeeksforGeeks",
    defaultTagline: "Consistent DSA drills, core fundamentals & problem solving.",
    urlPlaceholder: "https://www.geeksforgeeks.org/user/your-handle/",
    urlBuilder: (u) => `https://www.geeksforgeeks.org/user/${encodeURIComponent(u)}/`,
  },
  {
    value: "leetcode",
    label: "LeetCode",
    defaultTagline: "Daily algorithmic patterns, contests & interview prep.",
    urlPlaceholder: "https://leetcode.com/u/your-handle/",
    urlBuilder: (u) => `https://leetcode.com/u/${encodeURIComponent(u)}/`,
  },
  {
    value: "codeforces",
    label: "Codeforces",
    defaultTagline: "Timed contests, sharp heuristics & speed under pressure.",
    urlPlaceholder: "https://codeforces.com/profile/your-handle",
    urlBuilder: (u) => `https://codeforces.com/profile/${encodeURIComponent(u)}`,
  },
  {
    value: "other",
    label: "Other Platform",
    defaultTagline: "Competitive programming & problem-solving practice.",
    urlPlaceholder: "https://...",
    urlBuilder: null,
  },
];

const VALID_PLATFORMS = new Set<string>(GRIND_PLATFORM_OPTIONS.map((o) => o.value));

export function normalizeGrindPlatform(raw: unknown): GrindPlatformKey {
  if (typeof raw === "string" && VALID_PLATFORMS.has(raw)) {
    return raw as GrindPlatformKey;
  }
  return "other";
}

export function cleanGrindUsername(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().replace(/^@+/, "");
}

export function sanitizeGrindUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export function resolveGrindProfileUrl(
  platform: GrindPlatformKey,
  explicitUrl: string,
  username: string
): string {
  const safeExplicit = sanitizeGrindUrl(explicitUrl);
  if (safeExplicit) return safeExplicit;
  const cleanUser = cleanGrindUsername(username);
  if (!cleanUser) return "";
  const meta = GRIND_PLATFORM_OPTIONS.find((o) => o.value === platform);
  return meta?.urlBuilder ? meta.urlBuilder(cleanUser) : "";
}

export function parseNullableNonNegativeInt(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num);
}

export function sanitizeExtraStats(raw: unknown): Record<string, string | number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const k = key.trim().slice(0, 40);
    if (!k) continue;
    if (typeof value === "number" && Number.isFinite(value)) {
      result[k] = value;
    } else if (typeof value === "string" && value.trim()) {
      result[k] = value.trim().slice(0, 60);
    }
  }
  return result;
}
