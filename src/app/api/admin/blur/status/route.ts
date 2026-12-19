import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { checkBlurTablesReady, getBlurReels } from "@/lib/cms-data";
import { getInstagramConnectionSummary } from "@/lib/instagram-api";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const [tableStatus, connection, reels] = await Promise.all([
    checkBlurTablesReady(),
    getInstagramConnectionSummary(),
    getBlurReels({ includeUnselected: true }),
  ]);

  const selectedCount = reels.filter((r) => r.is_selected).length;
  const publishedCount = reels.filter((r) => r.is_selected && r.is_published).length;

  return NextResponse.json({
    tablesReady: tableStatus.ready,
    missingTables: tableStatus.missingTables,
    setupReason: tableStatus.reason,
    connection,
    selectedCount,
    publishedCount,
    totalReels: reels.length,
  });
}
