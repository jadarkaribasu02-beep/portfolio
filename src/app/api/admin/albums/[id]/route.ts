import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { ensureUniqueSlug } from "@/lib/slug-server";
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
      slug?: string;
      description?: string;
      cover_media_id?: string | null;
      category_id?: string | null;
      tags?: string[];
      event_date?: string | null;
      location?: string;
      is_published?: boolean;
      media_ids?: string[];
      add_media_ids?: string[];
      remove_media_id?: string;
    };

    const updates: Record<string, unknown> = {};
    if (body.title !== undefined) updates.title = body.title.trim();
    if (body.slug !== undefined && body.slug.trim()) {
      updates.slug = await ensureUniqueSlug(supabase, "albums", body.slug.trim(), id);
    }
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.cover_media_id !== undefined) updates.cover_media_id = body.cover_media_id || null;
    if (body.category_id !== undefined) updates.category_id = body.category_id || null;
    if (body.tags !== undefined) updates.tags = body.tags;
    if (body.event_date !== undefined) updates.event_date = body.event_date || null;
    if (body.location !== undefined) updates.location = body.location.trim();
    if (body.is_published !== undefined) updates.is_published = body.is_published;

    if (Object.keys(updates).length > 0) {
      const { error: updateErr } = await supabase.from("albums").update(updates).eq("id", id);
      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 400 });
      }
    }

    if (Array.isArray(body.media_ids)) {
      await supabase.from("album_media").delete().eq("album_id", id);
      if (body.media_ids.length > 0) {
        await supabase.from("album_media").insert(
          body.media_ids.map((mediaId, index) => ({
            album_id: id,
            media_id: mediaId,
            sort_order: index,
          }))
        );
      }
    }

    if (Array.isArray(body.add_media_ids) && body.add_media_ids.length > 0) {
      await supabase.from("album_media").upsert(
        body.add_media_ids.map((mediaId) => ({
          album_id: id,
          media_id: mediaId,
        })),
        { onConflict: "album_id,media_id" }
      );
    }

    if (body.remove_media_id) {
      await supabase
        .from("album_media")
        .delete()
        .eq("album_id", id)
        .eq("media_id", body.remove_media_id);
    }

    const { data: album } = await supabase.from("albums").select("*").eq("id", id).single();
    revalidatePortfolioPaths();
    return NextResponse.json({ album });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update album." },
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

  const { error } = await supabase.from("albums").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
