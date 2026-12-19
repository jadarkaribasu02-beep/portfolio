import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getPersonalInterests } from "@/lib/cms-data";
import {
  normalizeInterestCategory,
  parseInterestRating,
  sanitizeHttpUrl,
} from "@/lib/interest-utils";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const interests = await getPersonalInterests({ includeUnpublished: true });
  return NextResponse.json({ interests });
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

    if (!body.title?.trim()) {
      return NextResponse.json({ error: "Interest title is required." }, { status: 400 });
    }

    if (
      body.rating !== null &&
      body.rating !== undefined &&
      body.rating !== "" &&
      parseInterestRating(body.rating) === null
    ) {
      return NextResponse.json(
        { error: "Rating must be a number between 0 and 10." },
        { status: 400 }
      );
    }

    if (body.external_url?.trim() && !sanitizeHttpUrl(body.external_url)) {
      return NextResponse.json(
        { error: "External URL must start with http:// or https://." },
        { status: 400 }
      );
    }

    if (body.cover_image_url?.trim() && !sanitizeHttpUrl(body.cover_image_url)) {
      return NextResponse.json(
        { error: "Cover image URL must start with http:// or https://." },
        { status: 400 }
      );
    }

    const { data: interest, error } = await supabase
      .from("personal_interests")
      .insert({
        title: body.title.trim(),
        category: normalizeInterestCategory(body.category),
        description: body.description?.trim() ?? "",
        cover_media_id: body.cover_media_id || null,
        cover_image_url: sanitizeHttpUrl(body.cover_image_url ?? ""),
        external_url: sanitizeHttpUrl(body.external_url ?? ""),
        rating: parseInterestRating(body.rating),
        sort_order: Number.isFinite(body.sort_order) ? Number(body.sort_order) : 0,
        is_published: body.is_published ?? true,
      })
      .select("*")
      .single();

    if (error || !interest) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to create interest item.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json(
      {
        interest: {
          ...interest,
          rating:
            interest.rating !== null && interest.rating !== undefined
              ? Number(interest.rating)
              : null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create interest item." },
      { status: 500 }
    );
  }
}
