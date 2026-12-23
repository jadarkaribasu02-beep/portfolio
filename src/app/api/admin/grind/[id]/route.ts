import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import {
  cleanGrindUsername,
  normalizeGrindPlatform,
  parseNullableNonNegativeInt,
  resolveGrindProfileUrl,
  sanitizeExtraStats,
  sanitizeGrindUrl,
} from "@/lib/grind-utils";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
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

    const updates: Record<string, unknown> = {};
    if (body.platform !== undefined) updates.platform = normalizeGrindPlatform(body.platform);
    if (body.display_name !== undefined && body.display_name.trim()) {
      updates.display_name = body.display_name.trim();
    }
    if (body.username !== undefined) updates.username = cleanGrindUsername(body.username);
    if (body.profile_url !== undefined) {
      const trimmedUrl = body.profile_url.trim();
      if (!trimmedUrl) {
        updates.profile_url = "";
      } else {
        updates.profile_url = body.platform
          ? resolveGrindProfileUrl(
              normalizeGrindPlatform(body.platform),
              trimmedUrl,
              cleanGrindUsername(body.username)
            )
          : sanitizeGrindUrl(trimmedUrl);
      }
    }
    if (body.tagline !== undefined) updates.tagline = body.tagline.trim();
    if (body.rating !== undefined) updates.rating = parseNullableNonNegativeInt(body.rating);
    if (body.max_rating !== undefined) {
      updates.max_rating = parseNullableNonNegativeInt(body.max_rating);
    }
    if (body.rank_label !== undefined) updates.rank_label = body.rank_label.trim();
    if (body.problems_solved !== undefined) {
      updates.problems_solved = parseNullableNonNegativeInt(body.problems_solved);
    }
    if (body.contests_count !== undefined) {
      updates.contests_count = parseNullableNonNegativeInt(body.contests_count);
    }
    if (body.extra_stats !== undefined) {
      updates.extra_stats = sanitizeExtraStats(body.extra_stats);
    }
    if (body.is_visible !== undefined) updates.is_visible = Boolean(body.is_visible);
    if (body.sort_order !== undefined && Number.isFinite(body.sort_order)) {
      updates.sort_order = Number(body.sort_order);
    }

    const { data: profile, error } = await supabase
      .from("grind_profiles")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to update Grind profile.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ profile });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update Grind profile." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
  }

  const { error } = await supabase.from("grind_profiles").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: formatSupabaseWriteError(error, "Failed to delete Grind profile.") },
      { status: 400 }
    );
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
