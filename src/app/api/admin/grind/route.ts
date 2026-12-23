import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getGrindProfiles } from "@/lib/cms-data";
import {
  cleanGrindUsername,
  GRIND_PLATFORM_OPTIONS,
  normalizeGrindPlatform,
  parseNullableNonNegativeInt,
  resolveGrindProfileUrl,
  sanitizeExtraStats,
} from "@/lib/grind-utils";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const profiles = await getGrindProfiles({ includeHidden: true });
  return NextResponse.json({ profiles });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
  }

  try {
    const body = (await request.json()) as {
      platform?: unknown;
      display_name?: string;
      username?: unknown;
      profile_url?: string;
      tagline?: string;
      rating?: unknown;
      max_rating?: unknown;
      rank_label?: string;
      problems_solved?: unknown;
      contests_count?: unknown;
      extra_stats?: unknown;
      is_visible?: boolean;
      sort_order?: number;
    };

    const platform = normalizeGrindPlatform(body.platform);
    const meta = GRIND_PLATFORM_OPTIONS.find((o) => o.value === platform);
    const displayName = body.display_name?.trim() || meta?.label || "Coding Platform";
    const username = cleanGrindUsername(body.username);
    const profileUrl = resolveGrindProfileUrl(platform, body.profile_url ?? "", username);

    const { data: profile, error } = await supabase
      .from("grind_profiles")
      .insert({
        platform,
        display_name: displayName,
        username,
        profile_url: profileUrl,
        tagline: body.tagline?.trim() ?? meta?.defaultTagline ?? "",
        rating: parseNullableNonNegativeInt(body.rating),
        max_rating: parseNullableNonNegativeInt(body.max_rating),
        rank_label: body.rank_label?.trim() ?? "",
        problems_solved: parseNullableNonNegativeInt(body.problems_solved),
        contests_count: parseNullableNonNegativeInt(body.contests_count),
        extra_stats: sanitizeExtraStats(body.extra_stats),
        is_visible: body.is_visible ?? true,
        sort_order: Number.isFinite(body.sort_order) ? Number(body.sort_order) : 0,
      })
      .select("*")
      .single();

    if (error || !profile) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to create Grind profile.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ profile }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create Grind profile." },
      { status: 500 }
    );
  }
}
