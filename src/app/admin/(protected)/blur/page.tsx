import { BlurReelsManager } from "@/components/admin/BlurReelsManager";
import { checkBlurTablesReady, getBlurReels } from "@/lib/cms-data";
import { getInstagramConnectionSummary } from "@/lib/instagram-api";

export const dynamic = "force-dynamic";

export default async function AdminBlurPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const params = await searchParams;
  const [reels, tableStatus, connection] = await Promise.all([
    getBlurReels({ includeUnselected: true }),
    checkBlurTablesReady(),
    getInstagramConnectionSummary().catch(() => ({
      connected: false,
      ig_username: "",
      account_type: "",
      token_expires_at: null,
      last_synced_at: null,
      last_sync_status: "never" as const,
      last_sync_error: "",
      has_more_pages: false,
      oauth_configured: false,
      direct_token_configured: false,
      cron_configured: false,
      service_role_configured: false,
      redirect_uri: "http://localhost:3000/api/admin/blur/oauth/callback",
    })),
  ]);

  return (
    <BlurReelsManager
      initialReels={reels}
      initialConnection={connection}
      tablesReady={tableStatus.ready}
      missingTables={tableStatus.missingTables}
      setupReason={tableStatus.reason}
      oauthNotice={
        params.connected === "1"
          ? { type: "success", text: "Instagram account connected successfully." }
          : params.error
            ? { type: "error", text: params.error }
            : null
      }
    />
  );
}
