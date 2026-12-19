import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getSpotifyPlaylistSettings } from "@/lib/cms-data";
import { isValidSpotifyPlaylistUrl, sanitizeHttpUrl } from "@/lib/interest-utils";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const settings = await getSpotifyPlaylistSettings({ includeUnpublished: true });
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      subtitle?: string;
      playlist_url?: string;
      artwork_media_id?: string | null;
      artwork_url?: string;
      is_published?: boolean;
    };

    const rawUrl = body.playlist_url?.trim() ?? "";
    if (rawUrl && !isValidSpotifyPlaylistUrl(rawUrl)) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid Spotify HTTPS URL (https://open.spotify.com/... or https://spotify.link/...), or leave it blank.",
        },
        { status: 400 }
      );
    }

    const sanitizedArtworkUrl = sanitizeHttpUrl(body.artwork_url ?? "");

    const { data: settings, error } = await supabase
      .from("spotify_playlist_settings")
      .upsert(
        {
          id: true,
          title: body.title?.trim() || "Blur",
          subtitle: body.subtitle?.trim() ?? "A collection of my favourite sounds.",
          playlist_url: rawUrl,
          artwork_media_id: body.artwork_media_id || null,
          artwork_url: sanitizedArtworkUrl,
          is_published: body.is_published ?? true,
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();

    if (error || !settings) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to save Spotify playlist settings.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ settings });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to save Spotify playlist settings.",
      },
      { status: 500 }
    );
  }
}
