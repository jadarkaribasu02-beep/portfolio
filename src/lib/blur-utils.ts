export const MAX_BLUR_SELECTED_REELS = 15;

export function isValidInstagramReelUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (host !== "instagram.com" && host !== "instagr.am") return false;
    return /\/(reel|reels|p|tv)\/[A-Za-z0-9_-]+/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function isSafeImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isInstagramReelMedia(item: {
  media_type?: string | null;
  media_product_type?: string | null;
  permalink?: string | null;
}): boolean {
  if (item.media_product_type?.toUpperCase() === "REELS") return true;
  if (item.permalink && /\/reels?\//i.test(item.permalink)) return true;
  if (item.media_type?.toUpperCase() === "VIDEO") return true;
  return false;
}

export function canSelectAnotherReel(
  currentSelectedCount: number,
  isAlreadySelected: boolean
): boolean {
  if (isAlreadySelected) return true;
  return currentSelectedCount < MAX_BLUR_SELECTED_REELS;
}
