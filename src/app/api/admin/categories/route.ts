import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { ensureUniqueSlug } from "@/lib/slug-server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
  }

  try {
    const body = (await request.json()) as {
      name: string;
      description?: string;
      color?: string;
    };

    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Category name is required." }, { status: 400 });
    }

    const slug = await ensureUniqueSlug(supabase, "media_categories", body.name);
    const { data: category, error } = await supabase
      .from("media_categories")
      .insert({
        name: body.name.trim(),
        slug,
        description: body.description?.trim() ?? "",
        color: body.color?.trim() || "#6366F1",
      })
      .select("*")
      .single();

    if (error || !category) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to create category." },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create category." },
      { status: 500 }
    );
  }
}
