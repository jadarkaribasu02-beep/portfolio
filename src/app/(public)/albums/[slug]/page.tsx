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
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <Link
        href="/albums"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> All Albums
      </Link>

      {/* Album Editorial Banner */}
      <div className="rounded-3xl border border-[#e7e2d8] bg-white overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto bg-[#f3efe8] relative min-h-[240px]">
          {album.cover_media?.public_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={album.cover_media.thumbnail_url || album.cover_media.public_url}
              alt={album.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-neutral-400">
              <Camera className="w-12 h-12" />
            </div>
          )}
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {album.category && (
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {album.category.name}
                </span>
              )}
              <span className="text-xs font-mono-meta text-neutral-500">
                {album.photo_count} photos · {album.video_count} videos
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl text-neutral-900">
              {album.title}
            </h1>
            {album.description && (
              <p className="mt-3 text-sm sm:text-base text-neutral-600 leading-relaxed">
                {album.description}
              </p>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-[#efeae0]">
            <div className="flex flex-wrap gap-4 text-xs font-mono-meta text-neutral-600">
              {album.event_date && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-indigo-600" /> {album.event_date}
                </span>
              )}
              {album.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-indigo-600" /> {album.location}
                </span>
              )}
            </div>

            {album.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {album.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-[#faf8f5] border border-[#e7e2d8] px-3 py-0.5 text-xs text-neutral-700"
                  >
                    <Tag className="w-3 h-3 text-neutral-400" /> {tag}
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
