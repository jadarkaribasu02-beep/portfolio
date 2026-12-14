import { MediaLibraryManager } from "@/components/admin/MediaLibraryManager";
import { getAlbums, getCategories, getMediaItems, getProjects } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const [items, categories, albums, projects] = await Promise.all([
    getMediaItems({ includeUnpublished: true }),
    getCategories(true),
    getAlbums({ includeUnpublished: true }),
    getProjects({ includeUnpublished: true }),
  ]);

  return (
    <MediaLibraryManager
      initialItems={items}
      categories={categories}
      initialAlbums={albums}
      projects={projects}
    />
  );
}
