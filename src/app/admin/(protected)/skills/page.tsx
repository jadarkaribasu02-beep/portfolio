import { SkillsManager } from "@/components/admin/SkillsManager";
import {
  checkExtensionTablesReady,
  getSkillCategories,
  getSkills,
} from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AdminSkillsPage() {
  const [categories, skills, status] = await Promise.all([
    getSkillCategories({ includeUnpublished: true }),
    getSkills({ includeUnpublished: true }),
    checkExtensionTablesReady(),
  ]);

  return (
    <SkillsManager
      initialCategories={categories}
      initialSkills={skills}
      extensionTablesReady={status.ready}
      missingTables={status.missingTables}
      setupReason={status.reason}
    />
  );
}
