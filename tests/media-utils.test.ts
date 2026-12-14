import assert from "node:assert/strict";
import test from "node:test";
import {
  buildStoragePath,
  classifyMediaType,
  formatDuration,
  formatFileSize,
  groupProjectMediaByRole,
  MAX_FILE_SIZE_BYTES,
  parseTagsInput,
  sanitizeFileName,
  slugify,
  titleFromFileName,
  validateMediaFile,
} from "../src/lib/media-utils.ts";
import type { MediaItem, ProjectMediaLink } from "../src/types/cms.ts";

test("classifyMediaType classifies images, videos, and documents accurately", () => {
  assert.equal(classifyMediaType("image/jpeg", "photo.jpg"), "image");
  assert.equal(classifyMediaType("video/mp4", "demo.mp4"), "video");
  assert.equal(classifyMediaType("application/pdf", "certificate.pdf"), "document");
  // Fallback to extension when browser omits MIME type
  assert.equal(classifyMediaType("", "README.md"), "document");
  assert.equal(classifyMediaType("", "clip.mov"), "video");
  assert.equal(classifyMediaType("application/x-msdownload", "evil.exe"), null);
});

test("validateMediaFile enforces allowed formats and size boundaries", () => {
  const validPhoto = validateMediaFile({
    name: "RuralX_Demo_Screen.png",
    type: "image/png",
    size: 1024 * 500,
  });
  assert.equal(validPhoto.valid, true);

  const emptyFile = validateMediaFile({
    name: "empty.jpg",
    type: "image/jpeg",
    size: 0,
  });
  assert.equal(emptyFile.valid, false);

  const hugeVideo = validateMediaFile({
    name: "huge.mp4",
    type: "video/mp4",
    size: MAX_FILE_SIZE_BYTES + 1,
  });
  assert.equal(hugeVideo.valid, false);

  const badExt = validateMediaFile({
    name: "script.sh",
    type: "text/x-shellscript",
    size: 120,
  });
  assert.equal(badExt.valid, false);
});

test("slugify and sanitizeFileName produce clean URL/storage paths", () => {
  assert.equal(slugify("Hackathons 2026!!"), "hackathons-2026");
  assert.equal(slugify("RuralX — Field Build"), "ruralx-field-build");
  assert.equal(sanitizeFileName("My Hackathon Photo (1).PNG"), "my-hackathon-photo-1.png");

  const path = buildStoragePath("My Video Demo.MP4", "abc123", "uploads", new Date("2026-12-14T00:00:00Z"));
  assert.equal(path, "uploads/2026/12/abc123-my-video-demo.mp4");
});

test("titleFromFileName, formatFileSize, formatDuration, and parseTagsInput format reliably", () => {
  assert.equal(titleFromFileName("ruralx_live-pitch_01.jpg"), "Ruralx Live Pitch 01");
  assert.equal(formatFileSize(1536), "1.5 KB");
  assert.equal(formatFileSize(5 * 1024 * 1024), "5.0 MB");
  assert.equal(formatDuration(125), "2:05");
  assert.deepEqual(
    parseTagsInput("hackathon, 2026, Hackathon,  ruralx , "),
    ["hackathon", "2026", "ruralx"]
  );
});

test("groupProjectMediaByRole orders project media groups cleanly", () => {
  const makeMedia = (id: string): MediaItem => ({
    id,
    title: `Item ${id}`,
    caption: "",
    description: "",
    media_type: "image",
    mime_type: "image/png",
    file_name: `${id}.png`,
    file_size: 1000,
    storage_bucket: "portfolio-media",
    storage_path: `uploads/${id}.png`,
    public_url: `https://example.supabase.co/${id}.png`,
    thumbnail_path: null,
    thumbnail_url: null,
    width: 1200,
    height: 800,
    duration_seconds: null,
    category_id: null,
    tags: [],
    captured_at: null,
    is_published: true,
    is_featured: false,
    sort_order: 0,
    uploaded_by: null,
    created_at: "2026-12-14T00:00:00Z",
    updated_at: "2026-12-14T00:00:00Z",
  });

  const links: ProjectMediaLink[] = [
    {
      id: "l1",
      project_id: "p1",
      media_id: "m1",
      role: "presentation",
      caption_override: "",
      sort_order: 0,
      created_at: "2026-12-14T00:00:00Z",
      media: makeMedia("m1"),
    },
    {
      id: "l2",
      project_id: "p1",
      media_id: "m2",
      role: "cover",
      caption_override: "",
      sort_order: 0,
      created_at: "2026-12-14T00:00:00Z",
      media: makeMedia("m2"),
    },
    {
      id: "l3",
      project_id: "p1",
      media_id: "m3",
      role: "demo_video",
      caption_override: "",
      sort_order: 0,
      created_at: "2026-12-14T00:00:00Z",
      media: makeMedia("m3"),
    },
  ];

  const grouped = groupProjectMediaByRole(links);
  assert.deepEqual(
    grouped.map((g) => g.role),
    ["cover", "demo_video", "presentation"]
  );
});
