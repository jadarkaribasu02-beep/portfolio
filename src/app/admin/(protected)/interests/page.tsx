import { ThingsILoveManager } from "@/components/admin/ThingsILoveManager";
import {
  checkInterestsTablesReady,
  getMediaItems,
  getPersonalInterests,
  getSpotifyPlaylistSettings,
} from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AdminInterestsPage() {
  const [spotify, interests, media, status] = await Promise.all([
    getSpotifyPlaylistSettings({ includeUnpublished: true }),
    getPersonalInterests({ includeUnpublished: true }),
    getMediaItems({ includeUnpublished: true }),
    checkInterestsTablesReady(),
  ]);

  const imageMedia = media.filter((item) => item.media_type === "image");

  return (
    <ThingsILoveManager
      initialSpotify={spotify}
      initialInterests={interests}
      mediaImages={imageMedia}
      tablesReady={status.ready}
      missingTables={status.missingTables}
      setupReason={status.reason}
    />
  );
}
