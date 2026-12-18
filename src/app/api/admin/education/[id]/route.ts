import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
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

    const updates: Record<string, unknown> = {};
    if (body.institution !== undefined) updates.institution = body.institution.trim();
    if (body.degree !== undefined) updates.degree = body.degree.trim();
    if (body.field_of_study !== undefined) updates.field_of_study = body.field_of_study.trim();
    if (body.start_year !== undefined) updates.start_year = body.start_year.trim();
    if (body.end_year !== undefined) updates.end_year = body.end_year.trim();
    if (body.grade !== undefined) updates.grade = body.grade.trim();
    if (body.location !== undefined) updates.location = body.location.trim();
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.is_current !== undefined) updates.is_current = body.is_current;
    if (body.is_published !== undefined) updates.is_published = body.is_published;
    if (body.sort_order !== undefined && Number.isFinite(body.sort_order)) {
      updates.sort_order = Number(body.sort_order);
    }

    const { data: entry, error } = await supabase
      .from("education_entries")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to update education entry.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ entry });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update education entry." },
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

  const { error } = await supabase.from("education_entries").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: formatSupabaseWriteError(error, "Failed to delete education entry.") },
      { status: 400 }
    );
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
