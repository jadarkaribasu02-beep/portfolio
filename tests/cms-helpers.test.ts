import assert from "node:assert/strict";
import test from "node:test";
import {
  canSelectAnotherReel,
  isInstagramReelMedia,
  isValidInstagramReelUrl,
  MAX_BLUR_SELECTED_REELS,
} from "../src/lib/blur-utils.ts";
import {
  formatInterestRating,
  isValidSpotifyPlaylistUrl,
  normalizeInterestCategory,
  parseInterestRating,
  sanitizeHttpUrl,
} from "../src/lib/interest-utils.ts";
import {
  normalizeMediaSection,
  normalizeMediaVisibility,
} from "../src/lib/media-sections.ts";
import { formatSupabaseWriteError } from "../src/lib/supabase-errors.ts";

test("formatSupabaseWriteError returns migration guidance for missing PostgreSQL or PostgREST tables", () => {
  assert.match(
    formatSupabaseWriteError(
      { code: "42P01", message: 'relation "public.skills" does not exist' },
      "Fallback error"
    ),
    /002_portfolio_cms_extensions\.sql/
  );

  assert.match(
    formatSupabaseWriteError(
      { code: "PGRST205", message: "Could not find the table 'public.about_profile'" },
      "Fallback error"
    ),
    /002_portfolio_cms_extensions\.sql/
  );

  assert.match(
    formatSupabaseWriteError(
      { code: "PGRST205", message: "Could not find the table 'public.personal_interests'" },
      "Fallback error"
    ),
    /003_things_i_love\.sql/
  );
});

test("formatSupabaseWriteError preserves regular database error messages and fallback", () => {
  assert.equal(
    formatSupabaseWriteError({ code: "23505", message: "duplicate key value" }, "Fallback error"),
    "duplicate key value"
  );
  assert.equal(formatSupabaseWriteError(null, "Fallback error"), "Fallback error");
});

test("formatSupabaseWriteError translates permission and schema-cache errors clearly", () => {
  assert.match(
    formatSupabaseWriteError(
      { code: "42501", message: "permission denied for table skills" },
      "Fallback error"
    ),
    /GRANT SELECT/
  );
  assert.match(
    formatSupabaseWriteError(
      { code: "PGRST204", message: "Could not find column in schema cache" },
      "Fallback error"
    ),
    /NOTIFY pgrst/
  );
});

test("interest-utils validates categories, URLs, Spotify playlist URLs, and ratings", () => {
  assert.equal(normalizeInterestCategory("anime"), "anime");
  assert.equal(normalizeInterestCategory("unknown"), "other");
  assert.equal(isValidSpotifyPlaylistUrl(""), true);
  assert.equal(isValidSpotifyPlaylistUrl("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"), true);
  assert.equal(isValidSpotifyPlaylistUrl("https://evil.example.com/playlist/123"), false);
  assert.equal(sanitizeHttpUrl("javascript:alert(1)"), "");
  assert.equal(sanitizeHttpUrl("https://example.com/page"), "https://example.com/page");
  assert.equal(parseInterestRating("9.44"), 9.4);
  assert.equal(parseInterestRating("12"), null);
  assert.equal(formatInterestRating(9), "9/10");
  assert.equal(formatInterestRating(8.5), "8.5/10");
  assert.equal(formatInterestRating(null), null);
});

test("blur-utils validates Instagram Reel URLs, media classification, and max 15 cap", () => {
  assert.equal(MAX_BLUR_SELECTED_REELS, 15);
  assert.equal(isValidInstagramReelUrl("https://www.instagram.com/reel/CxYz123Abc/"), true);
  assert.equal(isValidInstagramReelUrl("https://instagram.com/reels/CxYz123Abc/"), true);
  assert.equal(isValidInstagramReelUrl("https://example.com/reel/CxYz123Abc/"), false);
  assert.equal(isValidInstagramReelUrl("https://www.instagram.com/karibasu/"), false);
  assert.equal(isInstagramReelMedia({ media_product_type: "REELS", media_type: "VIDEO" }), true);
  assert.equal(isInstagramReelMedia({ media_product_type: "FEED", media_type: "IMAGE" }), false);
  assert.equal(canSelectAnotherReel(14, false), true);
  assert.equal(canSelectAnotherReel(15, false), false);
  assert.equal(canSelectAnotherReel(15, true), true);
});

test("media-sections defaults uploads to private draft and maps migration 004 errors", () => {
  assert.equal(normalizeMediaSection(undefined), "none");
  assert.equal(normalizeMediaSection("gallery"), "gallery");
  assert.equal(normalizeMediaSection("bogus"), "none");
  assert.equal(normalizeMediaVisibility(undefined, undefined), "draft");
  assert.equal(normalizeMediaVisibility("unpublished", true), "unpublished");
  assert.equal(normalizeMediaVisibility(undefined, true), "published");
  assert.match(
    formatSupabaseWriteError(
      { code: "42P01", message: 'relation "public.blur_reels" does not exist' },
      "Fallback error"
    ),
    /004_blur_reels_and_media_sections\.sql/
  );
});
