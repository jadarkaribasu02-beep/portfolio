import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getAlbums } from "@/lib/cms-data";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { ensureUniqueSlug } from "@/lib/slug-server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const albums = await getAlbums({ includeUnpublished: true });
  return NextResponse.json({ albums });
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
      slug?: string;
      description?: string;
      cover_media_id?: string | null;
      category_id?: string | null;
      tags?: string[];
      event_date?: string | null;
      location?: string;
      is_published?: boolean;
      media_ids?: string[];
    };

    if (!body.title?.trim()) {
      return NextResponse.json({ error: "Album title is required." }, { status: 400 });
    }

    const slug = await ensureUniqueSlug(supabase, "albums", body.slug?.trim() || body.title);

    const { data: album, error } = await supabase
      .from("albums")
      .insert({
        title: body.title.trim(),
        slug,
        description: body.description?.trim() ?? "",
        cover_media_id: body.cover_media_id || null,
        category_id: body.category_id || null,
        tags: Array.isArray(body.tags) ? body.tags : [],
        event_date: body.event_date || null,
        location: body.location?.trim() ?? "",
        is_published: body.is_published ?? true,
      })
      .select("*")
      .single();

    if (error || !album) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to create album." },
        { status: 400 }
      );
    }

    if (Array.isArray(body.media_ids) && body.media_ids.length > 0) {
      await supabase.from("album_media").upsert(
        body.media_ids.map((mediaId, index) => ({
          album_id: album.id,
          media_id: mediaId,
          sort_order: index,
        })),
        { onConflict: "album_id,media_id" }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ album }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create album." },
      { status: 500 }
    );
  }
}
