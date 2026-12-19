import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import {
  exchangeCodeForLongLivedToken,
  saveInstagramConnection,
  syncInstagramReels,
} from "@/lib/instagram-api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const code = url.searchParams.get("code") ?? "";
  const state = url.searchParams.get("state") ?? "";
  const oauthError = url.searchParams.get("error_description") || url.searchParams.get("error");

  const target = new URL("/admin/blur", request.url);

  if (oauthError) {
    target.searchParams.set("error", oauthError);
    return NextResponse.redirect(target);
  }

  const cookieStore = await cookies();
  const expectedState = cookieStore.get("ig_oauth_state")?.value ?? "";

  if (!code || !state || !expectedState || state !== expectedState) {
    target.searchParams.set("error", "Invalid or expired Instagram OAuth state. Please try again.");
    return NextResponse.redirect(target);
  }

  try {
    const exchanged = await exchangeCodeForLongLivedToken(code);
    await saveInstagramConnection(exchanged);

    // Fetch first page of available Reels automatically upon connection
    await syncInstagramReels({ mode: "latest", maxPages: 1 }).catch(() => null);

    target.searchParams.set("connected", "1");
    const response = NextResponse.redirect(target);
    response.cookies.delete({ name: "ig_oauth_state", path: "/api/admin/blur/oauth" });
    return response;
  } catch (error) {
    target.searchParams.set(
      "error",
      error instanceof Error ? error.message : "Failed to connect Instagram account."
    );
    const response = NextResponse.redirect(target);
    response.cookies.delete({ name: "ig_oauth_state", path: "/api/admin/blur/oauth" });
    return response;
  }
}
