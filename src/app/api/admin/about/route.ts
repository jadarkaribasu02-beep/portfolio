import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getAboutProfile } from "@/lib/cms-data";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const about = await getAboutProfile({ includeUnpublished: true });
  return NextResponse.json({ about });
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
      headline?: string;
      personal_intro?: string;
      interests?: string[];
      career_goals?: string;
      current_focus?: string;
      is_published?: boolean;
    };

    const cleanInterests = Array.isArray(body.interests)
      ? body.interests.map((item) => item.trim()).filter(Boolean)
      : [];

    const { data: about, error } = await supabase
      .from("about_profile")
      .upsert(
        {
          id: true,
          headline: body.headline?.trim() ?? "",
          personal_intro: body.personal_intro?.trim() ?? "",
          interests: cleanInterests,
          career_goals: body.career_goals?.trim() ?? "",
          current_focus: body.current_focus?.trim() ?? "",
          is_published: body.is_published ?? true,
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(error, "Failed to save About Me.") },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ about });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save About Me." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
  }

  const { error } = await supabase.from("about_profile").delete().eq("id", true);
  if (error) {
    return NextResponse.json(
      { error: formatSupabaseWriteError(error, "Failed to clear About Me.") },
      { status: 400 }
    );
  }

  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
