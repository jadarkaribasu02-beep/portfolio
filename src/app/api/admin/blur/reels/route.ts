import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import {
  isSafeImageUrl,
  isValidInstagramReelUrl,
  MAX_BLUR_SELECTED_REELS,
} from "@/lib/blur-utils";
import { getBlurReels } from "@/lib/cms-data";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const reels = await getBlurReels({ includeUnselected: true });
  return NextResponse.json({ reels });
}

/** Manual fallback: add an Instagram Reel URL + optional thumbnail/caption directly. */
export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
  }

  try {
    const body = (await request.json()) as {
      reel_url?: string;
      thumbnail_url?: string;
      caption?: string;
      is_selected?: boolean;
      is_published?: boolean;
      display_order?: number;
    };

    const reelUrl = body.reel_url?.trim() ?? "";
    if (!isValidInstagramReelUrl(reelUrl)) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid Instagram Reel URL (e.g. https://www.instagram.com/reel/...).",
        },
        { status: 400 }
      );
    }

    const thumbnailUrl = body.thumbnail_url?.trim() ?? "";
    if (thumbnailUrl && !isSafeImageUrl(thumbnailUrl)) {
      return NextResponse.json(
        { error: "Thumbnail URL must start with http:// or https://." },
        { status: 400 }
      );
    }

    const wantSelected = Boolean(body.is_selected);
    if (wantSelected) {
      const { count, error: countErr } = await supabase
        .from("blur_reels")
        .select("id", { count: "exact", head: true })
        .eq("is_selected", true);

      if (countErr) {
        return NextResponse.json(
          { error: formatSupabaseWriteError(countErr, "Failed to check selected Reels limit.") },
          { status: 400 }
        );
      }

      if ((count ?? 0) >= MAX_BLUR_SELECTED_REELS) {
        return NextResponse.json(
          {
            error: `Maximum of ${MAX_BLUR_SELECTED_REELS} selected Reels reached. Deselect one before adding another selected Reel.`,
          },
          { status: 400 }
        );
      }
    }

    const { data: reel, error } = await supabase
      .from("blur_reels")
      .insert({
        instagram_media_id: null,
        reel_url: reelUrl,
        thumbnail_url: thumbnailUrl,
        caption: body.caption?.trim() ?? "",
        media_type: "REELS",
        source: "manual",
        is_selected: wantSelected,
        is_published: wantSelected ? Boolean(body.is_published) : false,
        display_order: Number.isFinite(body.display_order) ? Number(body.display_order) : 0,
      })
      .select("*")
      .single();

    if (error || !reel) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to add manual Reel.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ reel }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to add manual Reel." },
      { status: 500 }
    );
  }
}
