import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { STORAGE_BUCKET } from "@/lib/env";
import {
  normalizeMediaSection,
  normalizeMediaVisibility,
} from "@/lib/media-sections";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  MediaSectionAssignment,
  MediaType,
  MediaVisibilityStatus,
} from "@/types/cms";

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
      .from("media_items")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Media item not found." }, { status: 404 });
    }

    const body = (await request.json()) as {
      title?: string;
      caption?: string;
      description?: string;
      category_id?: string | null;
      tags?: string[];
      captured_at?: string | null;
      is_published?: boolean;
      visibility_status?: MediaVisibilityStatus;
      assigned_section?: MediaSectionAssignment;
      assigned_entity_id?: string | null;
      sort_order?: number;
      is_featured?: boolean;
      album_ids?: string[];
      // Replacement file fields
      replace_file?: {
        media_type: MediaType;
        mime_type: string;
        file_name: string;
        file_size: number;
        storage_path: string;
        public_url: string;
        thumbnail_path?: string | null;
        thumbnail_url?: string | null;
        width?: number | null;
        height?: number | null;
        duration_seconds?: number | null;
      };
    };

    const updates: Record<string, unknown> = {};
    if (body.title !== undefined) updates.title = body.title.trim() || existing.title;
    if (body.caption !== undefined) updates.caption = body.caption.trim();
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.category_id !== undefined) updates.category_id = body.category_id || null;
    if (body.tags !== undefined) updates.tags = body.tags;
    if (body.captured_at !== undefined) updates.captured_at = body.captured_at || null;
    if (body.visibility_status !== undefined) {
      const status = normalizeMediaVisibility(body.visibility_status);
      updates.visibility_status = status;
      updates.is_published = status === "published";
    } else if (body.is_published !== undefined) {
      updates.is_published = body.is_published;
      updates.visibility_status = body.is_published ? "published" : "unpublished";
    }
    if (body.assigned_section !== undefined) {
      updates.assigned_section = normalizeMediaSection(body.assigned_section);
    }
    if (body.assigned_entity_id !== undefined) {
      updates.assigned_entity_id = body.assigned_entity_id || null;
    }
    if (body.sort_order !== undefined && Number.isFinite(body.sort_order)) {
      updates.sort_order = Number(body.sort_order);
    }
    if (body.is_featured !== undefined) updates.is_featured = body.is_featured;

    if (body.replace_file) {
      updates.media_type = body.replace_file.media_type;
      updates.mime_type = body.replace_file.mime_type;
      updates.file_name = body.replace_file.file_name;
      updates.file_size = body.replace_file.file_size;
      updates.storage_path = body.replace_file.storage_path;
      updates.public_url = body.replace_file.public_url;
      updates.thumbnail_path = body.replace_file.thumbnail_path ?? null;
      updates.thumbnail_url = body.replace_file.thumbnail_url ?? null;
      updates.width = body.replace_file.width ?? null;
      updates.height = body.replace_file.height ?? null;
      updates.duration_seconds = body.replace_file.duration_seconds ?? null;
    }

    const { data: updated, error: updateErr } = await supabase
      .from("media_items")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (updateErr) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(updateErr, "Failed to update media item.") },
        { status: 400 }
      );
    }

    if (body.replace_file) {
      const oldPaths = [existing.storage_path, existing.thumbnail_path].filter(
        (p): p is string => Boolean(p) && p !== body.replace_file?.storage_path
      );
      if (oldPaths.length > 0) {
        await supabase.storage.from(STORAGE_BUCKET).remove(oldPaths);
      }
    }

    if (Array.isArray(body.album_ids)) {
      await supabase.from("album_media").delete().eq("media_id", id);
      const uniqueAlbumIds = [...new Set(body.album_ids.filter(Boolean))];
      if (uniqueAlbumIds.length > 0) {
        await supabase.from("album_media").insert(
          uniqueAlbumIds.map((albumId) => ({
            album_id: albumId,
            media_id: id,
          }))
        );
      }
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ item: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update media item." },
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

  const { data: existing, error: fetchErr } = await supabase
    .from("media_items")
    .select("id, storage_path, thumbnail_path, storage_bucket")
    .eq("id", id)
    .single();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Media item not found." }, { status: 404 });
  }

  const pathsToRemove = [existing.storage_path, existing.thumbnail_path].filter(
    (p): p is string => Boolean(p)
  );
  if (pathsToRemove.length > 0) {
    await supabase.storage
      .from(existing.storage_bucket || STORAGE_BUCKET)
      .remove(pathsToRemove);
  }

  const { error: deleteErr } = await supabase.from("media_items").delete().eq("id", id);
  if (deleteErr) {
    return NextResponse.json({ error: deleteErr.message }, { status: 400 });
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
