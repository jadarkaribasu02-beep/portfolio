import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getEducationEntries } from "@/lib/cms-data";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const entries = await getEducationEntries({ includeUnpublished: true });
  return NextResponse.json({ entries });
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
      institution?: string;
      degree?: string;
      field_of_study?: string;
      start_year?: string;
      end_year?: string;
      grade?: string;
      location?: string;
      description?: string;
      is_current?: boolean;
      is_published?: boolean;
      sort_order?: number;
    };

    if (!body.institution?.trim() || !body.degree?.trim()) {
      return NextResponse.json(
        { error: "Institution and degree are required." },
        { status: 400 }
      );
    }

    const { data: entry, error } = await supabase
      .from("education_entries")
      .insert({
        institution: body.institution.trim(),
        degree: body.degree.trim(),
        field_of_study: body.field_of_study?.trim() ?? "",
        start_year: body.start_year?.trim() ?? "",
        end_year: body.end_year?.trim() ?? "",
        grade: body.grade?.trim() ?? "",
        location: body.location?.trim() ?? "",
        description: body.description?.trim() ?? "",
        is_current: body.is_current ?? false,
        is_published: body.is_published ?? true,
        sort_order: Number.isFinite(body.sort_order) ? Number(body.sort_order) : 0,
      })
      .select("*")
      .single();

    if (error || !entry) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to create education entry.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create education entry." },
      { status: 500 }
    );
  }
}
