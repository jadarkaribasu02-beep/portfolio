import { AboutEducationLearningManager } from "@/components/admin/AboutEducationLearningManager";
import {
  checkExtensionTablesReady,
  getAboutProfile,
  getEducationEntries,
  getLearningItems,
  getSiteProfile,
} from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AdminAboutPage() {
  const [about, education, learning, profile, status] = await Promise.all([
    getAboutProfile({ includeUnpublished: true }),
    getEducationEntries({ includeUnpublished: true }),
    getLearningItems({ includeUnpublished: true }),
    getSiteProfile(true),
    checkExtensionTablesReady(),
  ]);

  return (
    <AboutEducationLearningManager
      initialAbout={about}
      initialEducation={education}
      initialLearning={learning}
      initialProfile={profile}
      extensionTablesReady={status.ready}
      missingTables={status.missingTables}
      setupReason={status.reason}
    />
  );
}
