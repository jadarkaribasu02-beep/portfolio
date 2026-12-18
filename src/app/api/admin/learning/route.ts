import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getLearningItems } from "@/lib/cms-data";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { LearningStatus } from "@/types/cms";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const items = await getLearningItems({ includeUnpublished: true });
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
      title?: string;
      category_label?: string;
      status?: LearningStatus;
      description?: string;
      resource_url?: string;
      started_label?: string;
      is_published?: boolean;
      sort_order?: number;
    };

    if (!body.title?.trim()) {
      return NextResponse.json(
        { error: "Learning topic title is required." },
        { status: 400 }
      );
    }

    const validStatuses: LearningStatus[] = ["exploring", "active", "building", "completed"];
    const status = body.status && validStatuses.includes(body.status) ? body.status : "active";

    const { data: item, error } = await supabase
      .from("learning_items")
      .insert({
        title: body.title.trim(),
        category_label: body.category_label?.trim() ?? "",
        status,
        description: body.description?.trim() ?? "",
        resource_url: body.resource_url?.trim() ?? "",
        started_label: body.started_label?.trim() ?? "",
        is_published: body.is_published ?? true,
        sort_order: Number.isFinite(body.sort_order) ? Number(body.sort_order) : 0,
      })
      .select("*")
      .single();

    if (error || !item) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to create learning item.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create learning item." },
      { status: 500 }
    );
  }
}
