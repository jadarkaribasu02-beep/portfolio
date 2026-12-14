import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
  }

  try {
    const { data: categories } = await supabase.from("media_categories").select("id, slug");
    const catBySlug = new Map((categories ?? []).map((c) => [c.slug, c.id]));

    const starterAlbums = [
      {
        title: "Hackathons 2026",
        slug: "hackathons-2026",
        description: "Photos, stage pitches, and hackathon demonstration videos from 2026 builds.",
        category_id: catBySlug.get("hackathons") ?? null,
        tags: ["hackathon", "2026", "demo"],
        is_published: true,
      },
      {
        title: "College Events",
        slug: "college-events",
        description: "Campus technical fests, symposiums, and student developer community moments.",
        category_id: catBySlug.get("college-events") ?? null,
        tags: ["campus", "events", "community"],
        is_published: true,
      },
      {
        title: "RuralX Project",
        slug: "ruralx-project",
        description: "Field development snapshots, screenshots, and presentation visuals for RuralX.",
        category_id: catBySlug.get("projects") ?? null,
        tags: ["ruralx", "project", "engineering"],
        is_published: true,
      },
      {
        title: "LifeLink Project",
        slug: "lifelink-project",
        description: "LifeLink product screens, build memories, and technical demo clips.",
        category_id: catBySlug.get("projects") ?? null,
        tags: ["lifelink", "healthtech", "project"],
        is_published: true,
      },
      {
        title: "Technical Presentations",
        slug: "technical-presentations",
        description: "Slide decks, workshop talks, and architecture walkthroughs.",
        category_id: catBySlug.get("presentations") ?? null,
        tags: ["presentations", "talks"],
        is_published: true,
      },
      {
        title: "Certificates & Achievements",
        slug: "certificates-achievements",
        description: "Competition awards, certifications, and academic honors.",
        category_id: catBySlug.get("certificates") ?? null,
        tags: ["certificates", "awards"],
        is_published: true,
      },
      {
        title: "Personal Memories",
        slug: "personal-memories",
        description: "Personal photography and behind-the-scenes everyday milestones.",
        category_id: catBySlug.get("personal") ?? null,
        tags: ["personal", "photography"],
        is_published: true,
      },
    ];

    await supabase.from("albums").upsert(starterAlbums, {
      onConflict: "slug",
      ignoreDuplicates: true,
    });

    const starterProjects = [
      {
        title: "RuralX",
        slug: "ruralx",
        tagline: "Connecting rural communities with resilient digital infrastructure and local services",
        description:
          "Upload your RuralX application screenshots, field development photographs, presentation moments, demonstration videos, and architecture docs right from the Project Media Manager.",
        tech_stack: ["Next.js", "TypeScript", "PostgreSQL", "Supabase"],
        category_label: "Flagship Project",
        featured: true,
        is_published: true,
      },
      {
        title: "LifeLink",
        slug: "lifelink",
        tagline: "Rapid emergency response and medical resource coordination platform",
        description:
          "Upload your LifeLink screenshots, build photos, pitch videos, and technical documentation right from the Project Media Manager.",
        tech_stack: ["React", "TypeScript", "Node.js", "Supabase"],
        category_label: "HealthTech Platform",
        featured: true,
        is_published: true,
      },
    ];

    await supabase.from("projects").upsert(starterProjects, {
      onConflict: "slug",
      ignoreDuplicates: true,
    });

    revalidatePortfolioPaths();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to initialize starter containers." },
      { status: 500 }
    );
  }
}
