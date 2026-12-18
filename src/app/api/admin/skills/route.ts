import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getSkills } from "@/lib/cms-data";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const skills = await getSkills({ includeUnpublished: true });
  return NextResponse.json({ skills });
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
      category_id?: string | null;
      proficiency_level?: string | null;
      icon?: string;
      description?: string;
      is_featured?: boolean;
      is_published?: boolean;
      sort_order?: number;
    };

    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Skill name is required." }, { status: 400 });
    }

    const { data: skill, error } = await supabase
      .from("skills")
      .insert({
        name: body.name.trim(),
        category_id: body.category_id || null,
        proficiency_level: body.proficiency_level?.trim() || null,
        icon: body.icon?.trim() || "sparkles",
        description: body.description?.trim() ?? "",
        is_featured: body.is_featured ?? false,
        is_published: body.is_published ?? true,
        sort_order: Number.isFinite(body.sort_order) ? Number(body.sort_order) : 0,
      })
      .select("*")
      .single();

    if (error || !skill) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to create skill.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ skill }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create skill." },
      { status: 500 }
    );
  }
}
