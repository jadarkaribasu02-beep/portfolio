import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify } from "@/lib/media-utils";

export async function ensureUniqueSlug(
  supabase: SupabaseClient,
  table: "albums" | "projects" | "media_categories" | "skill_categories",
  desiredTitleOrSlug: string,
  excludeId?: string
): Promise<string> {
  const baseSlug = slugify(desiredTitleOrSlug);
  let candidate = baseSlug;
  let counter = 2;

  for (let i = 0; i < 30; i += 1) {
    let query = supabase.from(table).select("id").eq("slug", candidate);
    if (excludeId) {
      query = query.neq("id", excludeId);
    }
    const { data } = await query.maybeSingle();
    if (!data) return candidate;
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return `${baseSlug}-${Date.now().toString(36)}`;
}
