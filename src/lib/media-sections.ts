import type { MediaSectionAssignment, MediaVisibilityStatus } from "@/types/cms";

export const MEDIA_SECTION_OPTIONS: Array<{
  value: MediaSectionAssignment;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
}> = [
  {
    value: "none",
    label: "Private (Admin Library Only)",
    shortLabel: "Private",
    description: "Kept inside Admin Media Library until assigned to a section.",
    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-200",
  },
  {
    value: "gallery",
    label: "Gallery",
    shortLabel: "Gallery",
    description: "Eligible for public Gallery once status is set to Published.",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
  },
  {
    value: "projects",
    label: "Projects",
    shortLabel: "Projects",
    description: "Shown inside assigned Project showcase pages, not in Gallery.",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200/80",
  },
  {
    value: "things_i_love",
    label: "Things I Love",
    shortLabel: "Things I Love",
    description: "Artwork for Things I Love items & Spotify playlist widget.",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200/80",
  },
  {
    value: "certificates",
    label: "Certificates",
    shortLabel: "Certificates",
    description: "Displayed on the public Certificates & Documentation page.",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
  },
  {
    value: "albums",
    label: "Albums",
    shortLabel: "Albums",
    description: "Organized inside Admin & album detail views.",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200/80",
  },
  {
    value: "profile",
    label: "Profile / Resume",
    shortLabel: "Profile",
    description: "Hero portrait, navbar avatar, or downloadable resume file.",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200/80",
  },
];

export const MEDIA_VISIBILITY_OPTIONS: Array<{
  value: MediaVisibilityStatus;
  label: string;
  badgeClass: string;
}> = [
  {
    value: "draft",
    label: "Draft",
    badgeClass: "bg-neutral-800/85 text-white",
  },
  {
    value: "published",
    label: "Published",
    badgeClass: "bg-emerald-600/95 text-white",
  },
  {
    value: "unpublished",
    label: "Unpublished",
    badgeClass: "bg-amber-600/95 text-white",
  },
];

const VALID_SECTIONS = new Set<string>(MEDIA_SECTION_OPTIONS.map((o) => o.value));
const VALID_VISIBILITIES = new Set<string>(MEDIA_VISIBILITY_OPTIONS.map((o) => o.value));

export function normalizeMediaSection(raw: unknown): MediaSectionAssignment {
  if (typeof raw === "string" && VALID_SECTIONS.has(raw)) {
    return raw as MediaSectionAssignment;
  }
  return "none";
}

export function normalizeMediaVisibility(
  raw: unknown,
  legacyIsPublished?: boolean
): MediaVisibilityStatus {
  if (typeof raw === "string" && VALID_VISIBILITIES.has(raw)) {
    return raw as MediaVisibilityStatus;
  }
  if (typeof legacyIsPublished === "boolean") {
    return legacyIsPublished ? "published" : "draft";
  }
  return "draft";
}

export function getMediaSectionMeta(section: MediaSectionAssignment | undefined | null) {
  return (
    MEDIA_SECTION_OPTIONS.find((opt) => opt.value === section) ?? MEDIA_SECTION_OPTIONS[0]
  );
}

export function getMediaVisibilityMeta(
  status: MediaVisibilityStatus | undefined | null,
  legacyIsPublished?: boolean
) {
  const effective = status ?? (legacyIsPublished ? "published" : "draft");
  return (
    MEDIA_VISIBILITY_OPTIONS.find((opt) => opt.value === effective) ??
    MEDIA_VISIBILITY_OPTIONS[0]
  );
}
