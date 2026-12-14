import { PublicGalleryView } from "@/components/PublicGalleryView";
import { getAlbums, getCategories, getMediaItems } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AchievementsPage() {
  const [items, categories, albums] = await Promise.all([
    getMediaItems({ includeUnpublished: false }),
    getCategories(false),
    getAlbums({ includeUnpublished: false }),
  ]);

  const achievementItems = items.filter(
    (item) =>
      item.media_type === "document" ||
      item.category?.slug === "certificates" ||
      item.category?.slug === "presentations" ||
      item.tags.some((t) =>
        ["certificate", "award", "documentation", "resume", "winner"].includes(
          t.toLowerCase()
        )
      )
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="max-w-3xl">
        <span className="text-xs font-mono-meta uppercase tracking-wider text-indigo-600">
          Verified Honors & Technical Specs
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-neutral-900 mt-1">
          Certificates & Documentation
        </h1>
        <p className="mt-3 text-sm sm:text-base text-neutral-600">
          Competition awards, verified certificates, hackathon honors, technical presentation decks, and project documentation — click any item to preview or download.
        </p>
      </div>

      <PublicGalleryView
        items={achievementItems}
        categories={categories}
        albums={albums}
        hideAlbumFilter
        emptyTitle="No certificates or documents published yet"
        emptySubtitle="Upload PDF certificates, award photos, or project documentation in Admin Studio and categorize them under Certificates & Achievements."
      />
    </div>
  );
}
