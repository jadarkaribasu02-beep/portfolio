import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import {
  isSafeImageUrl,
  isValidInstagramReelUrl,
  MAX_BLUR_SELECTED_REELS,
} from "@/lib/blur-utils";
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
    const { data: existing, error: fetchErr } = await supabase
      .from("blur_reels")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Reel not found." }, { status: 404 });
    }

    const body = (await request.json()) as {
      reel_url?: string;
      thumbnail_url?: string;
      caption?: string;
      is_selected?: boolean;
      is_published?: boolean;
      display_order?: number;
    };

    const updates: Record<string, unknown> = {};

    if (body.reel_url !== undefined) {
      const nextUrl = body.reel_url.trim();
      if (!isValidInstagramReelUrl(nextUrl)) {
        return NextResponse.json(
          { error: "Please provide a valid Instagram Reel URL." },
          { status: 400 }
        );
      }
      updates.reel_url = nextUrl;
    }

    if (body.thumbnail_url !== undefined) {
      const nextThumb = body.thumbnail_url.trim();
      if (nextThumb && !isSafeImageUrl(nextThumb)) {
        return NextResponse.json(
          { error: "Thumbnail URL must start with http:// or https://." },
          { status: 400 }
        );
      }
      updates.thumbnail_url = nextThumb;
    }

    if (body.caption !== undefined) {
      updates.caption = body.caption.trim();
    }

    if (body.is_selected === true && !existing.is_selected) {
      const { count, error: countErr } = await supabase
        .from("blur_reels")
        .select("id", { count: "exact", head: true })
        .eq("is_selected", true);

      if (countErr) {
        return NextResponse.json(
          { error: formatSupabaseWriteError(countErr, "Failed to verify Reel selection limit.") },
          { status: 400 }
        );
      }

      if ((count ?? 0) >= MAX_BLUR_SELECTED_REELS) {
        return NextResponse.json(
          {
            error: `Maximum of ${MAX_BLUR_SELECTED_REELS} selected Reels reached. Deselect one before selecting another.`,
          },
          { status: 400 }
        );
      }
      updates.is_selected = true;
    } else if (body.is_selected === false) {
      updates.is_selected = false;
      updates.is_published = false;
    }

    if (body.is_published !== undefined && body.is_selected !== false) {
      updates.is_published = Boolean(body.is_published);
    }

    if (body.display_order !== undefined && Number.isFinite(body.display_order)) {
      updates.display_order = Number(body.display_order);
    }

    const { data: reel, error } = await supabase
      .from("blur_reels")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !reel) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to update Reel.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ reel });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update Reel." },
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

  const { error } = await supabase.from("blur_reels").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: formatSupabaseWriteError(error, "Failed to delete Reel.") },
      { status: 400 }
    );
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
