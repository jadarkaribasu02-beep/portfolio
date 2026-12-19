import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { disconnectInstagramAccount } from "@/lib/instagram-api";

export async function DELETE() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    await disconnectInstagramAccount();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to disconnect Instagram." },
      { status: 400 }
    );
  }
}
