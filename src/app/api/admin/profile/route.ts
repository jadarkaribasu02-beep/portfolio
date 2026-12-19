import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getSiteProfile } from "@/lib/cms-data";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const profile = await getSiteProfile(true);
  return NextResponse.json({ profile });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
  }

  try {
    const body = (await request.json()) as {
      owner_name?: string;
      headline?: string;
      subheadline?: string;
      bio?: string;
      location?: string;
      email?: string;
      github_url?: string;
      linkedin_url?: string;
      website_url?: string;
      availability_text?: string;
      avatar_media_id?: string | null;
      resume_media_id?: string | null;
    };

    const { data: profile, error } = await supabase
      .from("site_profile")
      .upsert(
        {
          id: true,
          owner_name: body.owner_name?.trim() ?? "Portfolio Owner",
          headline: body.headline?.trim() ?? "",
          subheadline: body.subheadline?.trim() ?? "",
          bio: body.bio?.trim() ?? "",
          location: body.location?.trim() ?? "",
          email: body.email?.trim() ?? "",
          github_url: body.github_url?.trim() ?? "",
          linkedin_url: body.linkedin_url?.trim() ?? "",
          website_url: body.website_url?.trim() ?? "",
          availability_text: body.availability_text?.trim() ?? "",
          avatar_media_id: body.avatar_media_id || null,
          resume_media_id: body.resume_media_id || null,
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ profile });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save profile." },
      { status: 500 }
    );
  }
}
