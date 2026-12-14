import { SettingsManager } from "@/components/admin/SettingsManager";
import { getSetupDiagnostics } from "@/lib/auth";
import { getCategories, getMediaItems, getSiteProfile } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [profile, categories, allMedia, diagnostics] = await Promise.all([
    getSiteProfile(true),
    getCategories(true),
    getMediaItems({ includeUnpublished: true }),
    getSetupDiagnostics(),
  ]);

  return (
    <SettingsManager
      initialProfile={profile}
      initialCategories={categories}
      allMedia={allMedia}
      diagnostics={diagnostics}
    />
  );
}
