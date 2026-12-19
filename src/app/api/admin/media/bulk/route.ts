import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { STORAGE_BUCKET } from "@/lib/env";
import { normalizeMediaSection } from "@/lib/media-sections";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { MediaSectionAssignment } from "@/types/cms";

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
  }

  try {
    const body = (await request.json()) as {
      action:
        | "publish"
        | "unpublish"
        | "draft"
        | "assign_section"
        | "assign_album"
        | "assign_category"
        | "delete";
      mediaIds: string[];
      section?: MediaSectionAssignment;
      albumId?: string;
      categoryId?: string | null;
    };

    const ids = Array.isArray(body.mediaIds) ? [...new Set(body.mediaIds.filter(Boolean))] : [];
    if (ids.length === 0) {
      return NextResponse.json({ error: "No media items selected." }, { status: 400 });
    }

    switch (body.action) {
      case "publish":
      case "unpublish":
      case "draft": {
        const nextStatus =
          body.action === "publish"
            ? "published"
            : body.action === "draft"
              ? "draft"
              : "unpublished";
        const { error } = await supabase
          .from("media_items")
          .update({
            visibility_status: nextStatus,
            is_published: nextStatus === "published",
          })
          .in("id", ids);
        if (error) {
          return NextResponse.json(
            { error: formatSupabaseWriteError(error, "Bulk status update failed.") },
            { status: 400 }
          );
        }
        break;
      }
      case "assign_section": {
        const section = normalizeMediaSection(body.section);
        const { error } = await supabase
          .from("media_items")
          .update({ assigned_section: section })
          .in("id", ids);
        if (error) {
          return NextResponse.json(
            { error: formatSupabaseWriteError(error, "Bulk section assignment failed.") },
            { status: 400 }
          );
        }
        break;
      }
      case "assign_album": {
        if (!body.albumId) {
          return NextResponse.json({ error: "Target albumId is required." }, { status: 400 });
        }
        const { error } = await supabase.from("album_media").upsert(
          ids.map((mediaId) => ({ album_id: body.albumId!, media_id: mediaId })),
          { onConflict: "album_id,media_id" }
        );
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        break;
      }
      case "assign_category": {
        const { error } = await supabase
          .from("media_items")
          .update({ category_id: body.categoryId || null })
          .in("id", ids);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        break;
      }
      case "delete": {
        const { data: rows } = await supabase
          .from("media_items")
          .select("storage_path, thumbnail_path")
          .in("id", ids);

        const storagePaths: string[] = [];
        for (const row of rows ?? []) {
          if (row.storage_path) storagePaths.push(row.storage_path);
          if (row.thumbnail_path) storagePaths.push(row.thumbnail_path);
        }
        if (storagePaths.length > 0) {
          await supabase.storage.from(STORAGE_BUCKET).remove(storagePaths);
        }

        const { error } = await supabase.from("media_items").delete().in("id", ids);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        break;
      }
      default:
        return NextResponse.json({ error: "Unsupported bulk action." }, { status: 400 });
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ ok: true, count: ids.length });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Bulk operation failed." },
      { status: 500 }
    );
  }
}
