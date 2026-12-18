import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getSkillCategories } from "@/lib/cms-data";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { ensureUniqueSlug } from "@/lib/slug-server";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const categories = await getSkillCategories({ includeUnpublished: true });
  return NextResponse.json({ categories });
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
      name?: string;
      description?: string;
      icon?: string;
      sort_order?: number;
      is_published?: boolean;
    };

    if (!body.name?.trim()) {
      return NextResponse.json(
        { error: "Skill category name is required." },
        { status: 400 }
      );
    }

    const slug = await ensureUniqueSlug(supabase, "skill_categories", body.name.trim());
    const { data: category, error } = await supabase
      .from("skill_categories")
      .insert({
        name: body.name.trim(),
        slug,
        description: body.description?.trim() ?? "",
        icon: body.icon?.trim() || "code",
        sort_order: Number.isFinite(body.sort_order) ? Number(body.sort_order) : 0,
        is_published: body.is_published ?? true,
      })
      .select("*")
      .single();

    if (error || !category) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to create skill category.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create skill category." },
      { status: 500 }
    );
  }
}
