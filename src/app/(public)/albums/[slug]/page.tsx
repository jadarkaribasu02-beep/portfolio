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
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#36486e] hover:text-[#172342]"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> All Albums
      </Link>

      {/* Album Editorial Banner */}
      <div className="fantasy-glass rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto bg-gradient-to-br from-sky-100 via-purple-50 to-pink-100 relative min-h-[240px]">
          {album.cover_media?.public_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={album.cover_media.thumbnail_url || album.cover_media.public_url}
              alt={album.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-[#7c5cc4]/50">
              <Camera className="w-12 h-12" />
            </div>
          )}
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {album.category && (
                <span className="rounded-full bg-sky-100/85 border border-white/90 px-3 py-1 text-xs font-semibold text-[#224794]">
                  {album.category.name}
                </span>
              )}
              <span className="text-xs font-mono-meta text-[#55668c]">
                {album.photo_count} photos · {album.video_count} videos
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl text-[#172342]">
              {album.title}
            </h1>
            {album.description && (
              <p className="mt-3 text-sm sm:text-base text-[#43557a] leading-relaxed">
                {album.description}
              </p>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-white/75">
            <div className="flex flex-wrap gap-4 text-xs font-mono-meta text-[#43557a]">
              {album.event_date && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#3b6fd8]" /> {album.event_date}
                </span>
              )}
              {album.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#db6ba3]" /> {album.location}
                </span>
              )}
            </div>

            {album.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {album.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-white/70 border border-white/90 px-3 py-0.5 text-xs text-[#2b3f66]"
                  >
                    <Tag className="w-3 h-3 text-[#6c7da3]" /> {tag}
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
