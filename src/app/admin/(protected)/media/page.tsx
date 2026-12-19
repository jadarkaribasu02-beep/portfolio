import { MediaLibraryManager } from "@/components/admin/MediaLibraryManager";
import {
  checkMediaSectionMigrationReady,
  getAlbums,
  getCategories,
  getMediaItems,
  getProjects,
} from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const [items, categories, albums, projects, sectionStatus] = await Promise.all([
    getMediaItems({ includeUnpublished: true }),
    getCategories(true),
    getAlbums({ includeUnpublished: true }),
    getProjects({ includeUnpublished: true }),
    checkMediaSectionMigrationReady(),
  ]);

  return (
    <MediaLibraryManager
      initialItems={items}
      categories={categories}
      initialAlbums={albums}
      projects={projects}
      sectionMigrationReady={sectionStatus.ready}
      sectionMigrationReason={sectionStatus.reason}
    />
  );
}
