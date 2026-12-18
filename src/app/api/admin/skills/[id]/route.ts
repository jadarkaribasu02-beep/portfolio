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
      name?: string;
      category_id?: string | null;
      proficiency_level?: string | null;
      icon?: string;
      description?: string;
      is_featured?: boolean;
      is_published?: boolean;
      sort_order?: number;
    };

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined && body.name.trim()) updates.name = body.name.trim();
    if (body.category_id !== undefined) updates.category_id = body.category_id || null;
    if (body.proficiency_level !== undefined) {
      updates.proficiency_level = body.proficiency_level?.trim() || null;
    }
    if (body.icon !== undefined) updates.icon = body.icon.trim() || "sparkles";
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.is_featured !== undefined) updates.is_featured = body.is_featured;
    if (body.is_published !== undefined) updates.is_published = body.is_published;
    if (body.sort_order !== undefined && Number.isFinite(body.sort_order)) {
      updates.sort_order = Number(body.sort_order);
    }

    const { data: skill, error } = await supabase
      .from("skills")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to update skill.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ skill });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update skill." },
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

  const { error } = await supabase.from("skills").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: formatSupabaseWriteError(error, "Failed to delete skill.") },
      { status: 400 }
    );
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
