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
      <div className="max-w-3xl space-y-1.5">
        <span className="text-[11px] font-mono-meta uppercase tracking-[0.2em] editorial-kicker">
          Personal Media Archive
        </span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#f5f0e6]">
          Visual Gallery
        </h1>
        <p className="mt-2 font-serif-editorial italic text-lg text-[#b9b5ab] leading-relaxed">
          Photographs, hackathon highlights, college events, and moments curated for public display.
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
