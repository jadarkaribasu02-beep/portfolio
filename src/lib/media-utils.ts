import type { MediaType, ProjectMediaLink, ProjectMediaRole } from "@/types/cms";

export const MAX_FILE_SIZE_BYTES = 250 * 1024 * 1024; // 250 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
] as const;

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "text/markdown",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const ALLOWED_MIME_TYPES = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_VIDEO_MIME_TYPES,
  ...ALLOWED_DOCUMENT_MIME_TYPES,
] as const;

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif", "svg"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v"]);
const DOCUMENT_EXTENSIONS = new Set(["pdf", "md", "txt", "doc", "docx"]);

export function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() ?? "" : "";
}

export function classifyMediaType(mimeType: string, fileName: string): MediaType | null {
  const normalizedMime = mimeType.toLowerCase().trim();
  if ((ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(normalizedMime)) return "image";
  if ((ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(normalizedMime)) return "video";
  if ((ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(normalizedMime)) return "document";

  const ext = getFileExtension(fileName);
  if (IMAGE_EXTENSIONS.has(ext)) return "image";
  if (VIDEO_EXTENSIONS.has(ext)) return "video";
  if (DOCUMENT_EXTENSIONS.has(ext)) return "document";
  return null;
}

export function inferMimeType(mimeType: string, fileName: string): string {
  if (mimeType && mimeType.trim()) return mimeType;
  const ext = getFileExtension(fileName);
  switch (ext) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    case "avif":
      return "image/avif";
    case "svg":
      return "image/svg+xml";
    case "mp4":
      return "video/mp4";
    case "webm":
      return "video/webm";
    case "mov":
      return "video/quicktime";
    case "m4v":
      return "video/x-m4v";
    case "pdf":
      return "application/pdf";
    case "md":
      return "text/markdown";
    case "txt":
      return "text/plain";
    default:
      return "application/octet-stream";
  }
}

export function validateMediaFile(file: {
  name: string;
  type: string;
  size: number;
}): { valid: true; mediaType: MediaType; mimeType: string } | { valid: false; error: string } {
  if (!file.name.trim()) {
    return { valid: false, error: "File must have a valid file name." };
  }
  if (file.size <= 0) {
    return { valid: false, error: `"${file.name}" is empty (0 bytes).` };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" exceeds the ${formatFileSize(MAX_FILE_SIZE_BYTES)} maximum file size.`,
    };
  }

  const mediaType = classifyMediaType(file.type, file.name);
  if (!mediaType) {
    return {
      valid: false,
      error: `"${file.name}" is an unsupported format. Allowed: JPG, PNG, WebP, GIF, AVIF, MP4, WebM, MOV, PDF, Markdown, DOC/DOCX.`,
    };
  }

  return {
    valid: true,
    mediaType,
    mimeType: inferMimeType(file.type, file.name),
  };
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base || "item";
}

export function sanitizeFileName(fileName: string): string {
  const dotIdx = fileName.lastIndexOf(".");
  const rawBase = dotIdx > 0 ? fileName.slice(0, dotIdx) : fileName;
  const rawExt = dotIdx > 0 ? fileName.slice(dotIdx + 1) : "";
  const safeBase =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "file";
  const safeExt = rawExt.toLowerCase().replace(/[^a-z0-9]/g, "");
  return safeExt ? `${safeBase}.${safeExt}` : safeBase;
}

export function buildStoragePath(
  fileName: string,
  uniqueId: string,
  folder = "uploads",
  now = new Date()
): string {
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const cleanName = sanitizeFileName(fileName);
  const cleanFolder = folder.replace(/[^a-z0-9/_-]/gi, "").replace(/^\/+|\/+$/g, "") || "uploads";
  return `${cleanFolder}/${year}/${month}/${uniqueId}-${cleanName}`;
}

export function titleFromFileName(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^/.]+$/, "");
  const spaced = withoutExt.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!spaced) return "Untitled Media";
  return spaced.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function parseTagsInput(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(",")) {
    const clean = part.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

export const PROJECT_MEDIA_ROLE_META: Record<
  ProjectMediaRole,
  { label: string; description: string; order: number }
> = {
  cover: {
    label: "Cover Image",
    description: "Primary hero visual displayed on project cards and header",
    order: 0,
  },
  demo_video: {
    label: "Demonstration Videos",
    description: "Walkthrough recordings and live product demonstrations",
    order: 1,
  },
  screenshot: {
    label: "Application Screenshots",
    description: "UI screens, interfaces, and key product workflows",
    order: 2,
  },
  development: {
    label: "Development Photographs",
    description: "Behind-the-scenes build sessions, whiteboard sketches, and team sprints",
    order: 3,
  },
  presentation: {
    label: "Presentation Photographs",
    description: "Demo day pitches, jury Q&A, and stage moments",
    order: 4,
  },
  documentation: {
    label: "Project Documentation",
    description: "Architecture PDFs, technical specs, and case studies",
    order: 5,
  },
  certificate: {
    label: "Awards & Certificates",
    description: "Recognition certificates and competition achievements",
    order: 6,
  },
  other: {
    label: "Additional Media",
    description: "Extra supporting project visuals and assets",
    order: 7,
  },
};

export function groupProjectMediaByRole(
  links: ProjectMediaLink[]
): Array<{ role: ProjectMediaRole; label: string; description: string; items: ProjectMediaLink[] }> {
  const grouped = new Map<ProjectMediaRole, ProjectMediaLink[]>();

  for (const link of links) {
    if (!link.media) continue;
    const current = grouped.get(link.role) ?? [];
    current.push(link);
    grouped.set(link.role, current);
  }

  return (Object.keys(PROJECT_MEDIA_ROLE_META) as ProjectMediaRole[])
    .sort((a, b) => PROJECT_MEDIA_ROLE_META[a].order - PROJECT_MEDIA_ROLE_META[b].order)
    .map((role) => ({
      role,
      label: PROJECT_MEDIA_ROLE_META[role].label,
      description: PROJECT_MEDIA_ROLE_META[role].description,
      items: (grouped.get(role) ?? []).sort((a, b) => a.sort_order - b.sort_order),
    }))
    .filter((group) => group.items.length > 0);
}
