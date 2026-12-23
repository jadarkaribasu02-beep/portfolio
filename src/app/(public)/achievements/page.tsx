import { PublicGalleryView } from "@/components/PublicGalleryView";
import { getAlbums, getCategories, getCertificateMediaItems } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AchievementsPage() {
  const [achievementItems, categories, albums] = await Promise.all([
    getCertificateMediaItems(),
    getCategories(false),
    getAlbums({ includeUnpublished: false }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-14 space-y-8">
      <div className="max-w-3xl">
        <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
          Verified Honors &amp; Technical Specs
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-[#172342] mt-1">
          Certificates &amp; Documentation
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#43557a]">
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
