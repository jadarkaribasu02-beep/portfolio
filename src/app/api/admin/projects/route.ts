import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getProjects } from "@/lib/cms-data";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { ensureUniqueSlug } from "@/lib/slug-server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const projects = await getProjects({ includeUnpublished: true });
  return NextResponse.json({ projects });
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
      title: string;
      slug?: string;
      tagline?: string;
      description?: string;
      tech_stack?: string[];
      github_url?: string;
      live_demo_url?: string;
      cover_media_id?: string | null;
      category_label?: string;
      event_date?: string | null;
      featured?: boolean;
      is_published?: boolean;
    };

    if (!body.title?.trim()) {
      return NextResponse.json({ error: "Project title is required." }, { status: 400 });
    }

    const slug = await ensureUniqueSlug(supabase, "projects", body.slug?.trim() || body.title);

    const { data: project, error } = await supabase
      .from("projects")
      .insert({
        title: body.title.trim(),
        slug,
        tagline: body.tagline?.trim() ?? "",
        description: body.description?.trim() ?? "",
        tech_stack: Array.isArray(body.tech_stack) ? body.tech_stack : [],
        github_url: body.github_url?.trim() ?? "",
        live_demo_url: body.live_demo_url?.trim() ?? "",
        cover_media_id: body.cover_media_id || null,
        category_label: body.category_label?.trim() || "Engineering Project",
        event_date: body.event_date || null,
        featured: body.featured ?? false,
        is_published: body.is_published ?? true,
      })
      .select("*")
      .single();

    if (error || !project) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to create project." },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create project." },
      { status: 500 }
    );
  }
}
