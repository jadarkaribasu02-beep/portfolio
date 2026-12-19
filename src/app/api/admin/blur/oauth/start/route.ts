import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { buildInstagramOAuthUrl } from "@/lib/instagram-api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const state = crypto.randomBytes(24).toString("base64url");
    const authUrl = buildInstagramOAuthUrl(state);

    const response = NextResponse.redirect(authUrl);
    response.cookies.set("ig_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: new URL(request.url).protocol === "https:",
      maxAge: 600,
      path: "/api/admin/blur/oauth",
    });
    return response;
  } catch (error) {
    const redirect = new URL("/admin/blur", request.url);
    redirect.searchParams.set(
      "error",
      error instanceof Error ? error.message : "Failed to start Instagram OAuth."
    );
    return NextResponse.redirect(redirect);
  }
}
