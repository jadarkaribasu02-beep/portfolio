import { AboutEducationLearningManager } from "@/components/admin/AboutEducationLearningManager";
import {
  checkExtensionTablesReady,
  getAboutProfile,
  getEducationEntries,
  getLearningItems,
} from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AdminAboutPage() {
  const [about, education, learning, status] = await Promise.all([
    getAboutProfile({ includeUnpublished: true }),
    getEducationEntries({ includeUnpublished: true }),
    getLearningItems({ includeUnpublished: true }),
    checkExtensionTablesReady(),
  ]);

  return (
    <AboutEducationLearningManager
      initialAbout={about}
      initialEducation={education}
      initialLearning={learning}
      extensionTablesReady={status.ready}
      missingTables={status.missingTables}
    />
  );
}
