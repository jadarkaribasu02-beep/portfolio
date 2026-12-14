import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { ensureUniqueSlug } from "@/lib/slug-server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProjectMediaRole } from "@/types/cms";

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
      attach_media?: { media_id: string; role: ProjectMediaRole; caption_override?: string };
      detach_link_id?: string;
      update_link?: { link_id: string; role?: ProjectMediaRole; caption_override?: string };
    };

    const updates: Record<string, unknown> = {};
    if (body.title !== undefined) updates.title = body.title.trim();
    if (body.slug !== undefined && body.slug.trim()) {
      updates.slug = await ensureUniqueSlug(supabase, "projects", body.slug.trim(), id);
    }
    if (body.tagline !== undefined) updates.tagline = body.tagline.trim();
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.tech_stack !== undefined) updates.tech_stack = body.tech_stack;
    if (body.github_url !== undefined) updates.github_url = body.github_url.trim();
    if (body.live_demo_url !== undefined) updates.live_demo_url = body.live_demo_url.trim();
    if (body.cover_media_id !== undefined) updates.cover_media_id = body.cover_media_id || null;
    if (body.category_label !== undefined) updates.category_label = body.category_label.trim();
    if (body.event_date !== undefined) updates.event_date = body.event_date || null;
    if (body.featured !== undefined) updates.featured = body.featured;
    if (body.is_published !== undefined) updates.is_published = body.is_published;

    if (Object.keys(updates).length > 0) {
      const { error: updateErr } = await supabase.from("projects").update(updates).eq("id", id);
      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 400 });
      }
    }

    if (body.attach_media?.media_id) {
      const { error: attachErr } = await supabase.from("project_media").upsert(
        {
          project_id: id,
          media_id: body.attach_media.media_id,
          role: body.attach_media.role,
          caption_override: body.attach_media.caption_override?.trim() ?? "",
        },
        { onConflict: "project_id,media_id,role" }
      );
      if (attachErr) {
        return NextResponse.json({ error: attachErr.message }, { status: 400 });
      }
      if (body.attach_media.role === "cover") {
        await supabase
          .from("projects")
          .update({ cover_media_id: body.attach_media.media_id })
          .eq("id", id);
      }
    }

    if (body.detach_link_id) {
      await supabase
        .from("project_media")
        .delete()
        .eq("id", body.detach_link_id)
        .eq("project_id", id);
    }

    if (body.update_link?.link_id) {
      const linkUpdates: Record<string, unknown> = {};
      if (body.update_link.role) linkUpdates.role = body.update_link.role;
      if (body.update_link.caption_override !== undefined) {
        linkUpdates.caption_override = body.update_link.caption_override;
      }
      await supabase
        .from("project_media")
        .update(linkUpdates)
        .eq("id", body.update_link.link_id)
        .eq("project_id", id);
    }

    const { data: project } = await supabase.from("projects").select("*").eq("id", id).single();
    revalidatePortfolioPaths();
    return NextResponse.json({ project });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update project." },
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

  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
