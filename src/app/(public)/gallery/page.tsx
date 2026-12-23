import { PublicGalleryView } from "@/components/PublicGalleryView";
import { getAlbums, getCategories, getGalleryMediaItems } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; album?: string }>;
}) {
  const params = await searchParams;
  const [items, categories, albums] = await Promise.all([
    getGalleryMediaItems(),
    getCategories(false),
    getAlbums({ includeUnpublished: false }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-14 space-y-8">
      <div className="max-w-3xl">
        <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
          Personal Media Archive
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-[#172342] mt-1">
          Visual Gallery
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#43557a] leading-relaxed">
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
