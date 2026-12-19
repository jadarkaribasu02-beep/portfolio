import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getInstagramConfig } from "@/lib/env";
import { syncInstagramReels } from "@/lib/instagram-api";
import { revalidatePortfolioPaths } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

function isAuthorizedCronRequest(request: Request): boolean {
  const { cronSecret } = getInstagramConfig();
  if (!cronSecret) return false;

  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${cronSecret}`;

  const a = Buffer.from(header, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function runScheduledSync(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized cron request." }, { status: 401 });
  }

  try {
    const result = await syncInstagramReels({ mode: "latest", maxPages: 2 });
    revalidatePortfolioPaths();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Scheduled Instagram sync failed." },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return runScheduledSync(request);
}

export async function POST(request: Request) {
  return runScheduledSync(request);
}
