import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { syncInstagramReels } from "@/lib/instagram-api";
import { revalidatePortfolioPaths } from "@/lib/revalidate";

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      mode?: "latest" | "load_more" | "full";
    };
    const mode =
      body.mode === "load_more" || body.mode === "full" ? body.mode : "latest";

    const result = await syncInstagramReels({ mode });
    revalidatePortfolioPaths();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Instagram sync failed." },
      { status: 400 }
    );
  }
}
