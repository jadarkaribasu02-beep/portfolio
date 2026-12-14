import { AlbumsManager } from "@/components/admin/AlbumsManager";
import { getAlbums, getCategories, getMediaItems } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AdminAlbumsPage() {
  const [albums, categories, allMedia] = await Promise.all([
    getAlbums({ includeUnpublished: true }),
    getCategories(true),
    getMediaItems({ includeUnpublished: true }),
  ]);

  return (
    <AlbumsManager
      initialAlbums={albums}
      categories={categories}
      allMedia={allMedia}
    />
  );
}
