import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import {
  normalizeInterestCategory,
  parseInterestRating,
  sanitizeHttpUrl,
} from "@/lib/interest-utils";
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
      title?: string;
      category?: string;
      description?: string;
      cover_media_id?: string | null;
      cover_image_url?: string;
      external_url?: string;
      rating?: number | string | null;
      sort_order?: number;
      is_published?: boolean;
    };

    const updates: Record<string, unknown> = {};
    if (body.title !== undefined && body.title.trim()) updates.title = body.title.trim();
    if (body.category !== undefined) updates.category = normalizeInterestCategory(body.category);
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.cover_media_id !== undefined) updates.cover_media_id = body.cover_media_id || null;
    if (body.cover_image_url !== undefined) {
      if (body.cover_image_url.trim() && !sanitizeHttpUrl(body.cover_image_url)) {
        return NextResponse.json(
          { error: "Cover image URL must start with http:// or https://." },
          { status: 400 }
        );
      }
      updates.cover_image_url = sanitizeHttpUrl(body.cover_image_url);
    }
    if (body.external_url !== undefined) {
      if (body.external_url.trim() && !sanitizeHttpUrl(body.external_url)) {
        return NextResponse.json(
          { error: "External URL must start with http:// or https://." },
          { status: 400 }
        );
      }
      updates.external_url = sanitizeHttpUrl(body.external_url);
    }
    if (body.rating !== undefined) {
      if (body.rating !== null && body.rating !== "" && parseInterestRating(body.rating) === null) {
        return NextResponse.json(
          { error: "Rating must be a number between 0 and 10." },
          { status: 400 }
        );
      }
      updates.rating = parseInterestRating(body.rating);
    }
    if (body.sort_order !== undefined && Number.isFinite(body.sort_order)) {
      updates.sort_order = Number(body.sort_order);
    }
    if (body.is_published !== undefined) updates.is_published = body.is_published;

    const { data: interest, error } = await supabase
      .from("personal_interests")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to update interest item.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({
      interest: {
        ...interest,
        rating:
          interest.rating !== null && interest.rating !== undefined
            ? Number(interest.rating)
            : null,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update interest item." },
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

  const { error } = await supabase.from("personal_interests").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: formatSupabaseWriteError(error, "Failed to delete interest item.") },
      { status: 400 }
    );
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
