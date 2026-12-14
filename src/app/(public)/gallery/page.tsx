import { PublicGalleryView } from "@/components/PublicGalleryView";
import { getAlbums, getCategories, getMediaItems } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; album?: string }>;
}) {
  const params = await searchParams;
  const [items, categories, albums] = await Promise.all([
    getMediaItems({ includeUnpublished: false }),
    getCategories(false),
    getAlbums({ includeUnpublished: false }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="max-w-3xl">
        <span className="text-xs font-mono-meta uppercase tracking-wider text-indigo-600">
          Personal Media Archive
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-neutral-900 mt-1">
          Visual Gallery
        </h1>
        <p className="mt-3 text-sm sm:text-base text-neutral-600 leading-relaxed">
          Photographs, hackathon highlights, college events, project demos, internships, workshops, and verified certificates — updated live from Supabase Storage.
        </p>
      </div>

      <PublicGalleryView
        items={items}
        categories={categories}
        albums={albums}
        hideAlbumFilter
        initialCategorySlug={params.category || "all"}
        initialAlbumId={params.album || "all"}
      />
    </div>
  );
}
