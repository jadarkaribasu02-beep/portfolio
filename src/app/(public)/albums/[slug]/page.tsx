import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Camera, MapPin, Tag } from "lucide-react";
import { PublicGalleryView } from "@/components/PublicGalleryView";
import { getAlbumBySlug, getCategories } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AlbumDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [album, categories] = await Promise.all([
    getAlbumBySlug(slug, { includeUnpublished: false }),
    getCategories(false),
  ]);

  if (!album) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-14 space-y-10">
      <Link
        href="/albums"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#b9b5ab] hover:text-[#f5f0e6]"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> All Albums
      </Link>

      {/* Album Editorial Banner */}
      <div className="editorial-surface rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto bg-[#161a22] relative min-h-[240px]">
          {album.cover_media?.public_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={album.cover_media.thumbnail_url || album.cover_media.public_url}
              alt={album.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-[#8a877f]/50">
              <Camera className="w-12 h-12" />
            </div>
          )}
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {album.category && (
                <span className="rounded-full bg-[#7fb398]/15 border border-[#7fb398]/30 px-3 py-1 text-xs font-semibold text-[#b2dec6]">
                  {album.category.name}
                </span>
              )}
              <span className="text-xs font-mono-meta text-[#8a877f]">
                {album.photo_count} photos · {album.video_count} videos
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f5f0e6]">
              {album.title}
            </h1>
            {album.description && (
              <p className="mt-3 text-sm sm:text-base text-[#b9b5ab] leading-relaxed">
                {album.description}
              </p>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-white/[0.08]">
            <div className="flex flex-wrap gap-4 text-xs font-mono-meta text-[#a5a299]">
              {album.event_date && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#7fb398]" /> {album.event_date}
                </span>
              )}
              {album.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#7fb398]" /> {album.location}
                </span>
              )}
            </div>

            {album.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {album.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] border border-white/10 px-3 py-0.5 text-xs text-[#c4c0b7]"
                  >
                    <Tag className="w-3 h-3 text-[#8a877f]" /> {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Album Media Masonry Grid */}
      <PublicGalleryView
        items={album.items ?? []}
        categories={categories}
        hideAlbumFilter
        emptyTitle="This album is empty"
        emptySubtitle="Upload photos or videos to this album inside Admin Studio → Albums and they will appear here immediately."
      />
    </div>
  );
}
