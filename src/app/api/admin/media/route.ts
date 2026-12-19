import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getMediaItems } from "@/lib/cms-data";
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
  ProjectMediaRole,
} from "@/types/cms";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const items = await getMediaItems({ includeUnpublished: true });
  return NextResponse.json({ items });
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
      title: string;
      caption?: string;
      description?: string;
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
      project_id?: string | null;
      project_role?: ProjectMediaRole;
    };

    if (!body.title?.trim() || !body.storage_path || !body.public_url) {
      return NextResponse.json(
        { error: "Missing required media metadata (title, storage_path, public_url)." },
        { status: 400 }
      );
    }

    // Private-by-default: uploads stay as 'draft' + 'none' unless explicitly assigned & published.
    const visibilityStatus = normalizeMediaVisibility(
      body.visibility_status,
      body.is_published ?? false
    );
    const assignedSection = normalizeMediaSection(body.assigned_section ?? "none");
    const isPublished = visibilityStatus === "published";

    const { data: inserted, error: insertErr } = await supabase
      .from("media_items")
      .insert({
        title: body.title.trim(),
        caption: body.caption?.trim() ?? "",
        description: body.description?.trim() ?? "",
        media_type: body.media_type,
        mime_type: body.mime_type,
        file_name: body.file_name,
        file_size: body.file_size,
        storage_bucket: STORAGE_BUCKET,
        storage_path: body.storage_path,
        public_url: body.public_url,
        thumbnail_path: body.thumbnail_path ?? null,
        thumbnail_url: body.thumbnail_url ?? null,
        width: body.width ?? null,
        height: body.height ?? null,
        duration_seconds: body.duration_seconds ?? null,
        category_id: body.category_id || null,
        tags: Array.isArray(body.tags) ? body.tags : [],
        captured_at: body.captured_at || null,
        is_published: isPublished,
        visibility_status: visibilityStatus,
        assigned_section: assignedSection,
        assigned_entity_id: body.assigned_entity_id || body.project_id || null,
        sort_order: Number.isFinite(body.sort_order) ? Number(body.sort_order) : 0,
        is_featured: body.is_featured ?? false,
        uploaded_by: auth.user.id,
      })
      .select("*")
      .single();

    if (insertErr || !inserted) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(insertErr, "Failed to save media metadata.") },
        { status: 400 }
      );
    }

    const albumIds = Array.isArray(body.album_ids) ? body.album_ids.filter(Boolean) : [];
    if (albumIds.length > 0) {
      const albumLinks = albumIds.map((albumId) => ({
        album_id: albumId,
        media_id: inserted.id,
      }));
      await supabase.from("album_media").upsert(albumLinks, {
        onConflict: "album_id,media_id",
      });

      // Auto-assign album cover if album doesn't have one yet and item is an image
      if (body.media_type === "image") {
        await supabase
          .from("albums")
          .update({ cover_media_id: inserted.id })
          .in("id", albumIds)
          .is("cover_media_id", null);
      }
    }

    if (body.project_id) {
      const role = body.project_role ?? "screenshot";
      await supabase.from("project_media").upsert(
        {
          project_id: body.project_id,
          media_id: inserted.id,
          role,
        },
        { onConflict: "project_id,media_id,role" }
      );

      if (role === "cover" || body.media_type === "image") {
        if (role === "cover") {
          await supabase
            .from("projects")
            .update({ cover_media_id: inserted.id })
            .eq("id", body.project_id);
        } else {
          await supabase
            .from("projects")
            .update({ cover_media_id: inserted.id })
            .eq("id", body.project_id)
            .is("cover_media_id", null);
        }
      }
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ item: inserted }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save media item." },
      { status: 500 }
    );
  }
}
