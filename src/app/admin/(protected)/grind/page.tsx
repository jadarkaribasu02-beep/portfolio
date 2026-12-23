import { GrindManager } from "@/components/admin/GrindManager";
import { checkGrindTableReady, getGrindProfiles } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AdminGrindPage() {
  const [profiles, status] = await Promise.all([
    getGrindProfiles({ includeHidden: true }),
    checkGrindTableReady(),
  ]);

  return (
    <GrindManager
      initialProfiles={profiles}
      tableReady={status.ready}
      setupReason={status.reason}
    />
  );
}
