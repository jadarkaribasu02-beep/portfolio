import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { LearningStatus } from "@/types/cms";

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
      category_label?: string;
      status?: LearningStatus;
      description?: string;
      resource_url?: string;
      started_label?: string;
      is_published?: boolean;
      sort_order?: number;
    };

    const validStatuses: LearningStatus[] = ["exploring", "active", "building", "completed"];
    const updates: Record<string, unknown> = {};
    if (body.title !== undefined && body.title.trim()) updates.title = body.title.trim();
    if (body.category_label !== undefined) updates.category_label = body.category_label.trim();
    if (body.status !== undefined && validStatuses.includes(body.status)) {
      updates.status = body.status;
    }
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.resource_url !== undefined) updates.resource_url = body.resource_url.trim();
    if (body.started_label !== undefined) updates.started_label = body.started_label.trim();
    if (body.is_published !== undefined) updates.is_published = body.is_published;
    if (body.sort_order !== undefined && Number.isFinite(body.sort_order)) {
      updates.sort_order = Number(body.sort_order);
    }

    const { data: item, error } = await supabase
      .from("learning_items")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to update learning item.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ item });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update learning item." },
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

  const { error } = await supabase.from("learning_items").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: formatSupabaseWriteError(error, "Failed to delete learning item.") },
      { status: 400 }
    );
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
