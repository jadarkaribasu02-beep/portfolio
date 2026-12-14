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

  const body = (await request.json()) as {
    name?: string;
    description?: string;
    color?: string;
  };

  const updates: Record<string, unknown> = {};
  if (body.name !== undefined && body.name.trim()) {
    updates.name = body.name.trim();
    updates.slug = await ensureUniqueSlug(supabase, "media_categories", body.name.trim(), id);
  }
  if (body.description !== undefined) updates.description = body.description.trim();
  if (body.color !== undefined) updates.color = body.color.trim();

  const { data: category, error } = await supabase
    .from("media_categories")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ category });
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

  const { error } = await supabase.from("media_categories").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
