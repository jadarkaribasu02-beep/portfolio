import Link from "next/link";
import { Calendar, Camera, MapPin, Tag, UploadCloud } from "lucide-react";
import { getAlbums } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AlbumsPage() {
  const albums = await getAlbums({ includeUnpublished: false });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="max-w-3xl">
        <span className="text-xs font-mono-meta uppercase tracking-wider text-indigo-600">
          Curated Stories
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-neutral-900 mt-1">
          Albums & Event Collections
        </h1>
        <p className="mt-3 text-sm sm:text-base text-neutral-600">
          Browse photographs and videos organized by hackathons, campus fests, projects, workshops, and personal milestones.
        </p>
      </div>

      {albums.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#dcd5c7] bg-white p-14 text-center max-w-xl mx-auto">
          <Camera className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-neutral-900">No published albums yet</h2>
          <p className="text-sm text-neutral-500 mt-1">
            Create dynamic albums inside Admin Studio → Albums and upload photos or videos to see them here automatically.
          </p>
          <Link
            href="/admin/albums"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            <UploadCloud className="w-4 h-4" /> Manage Albums
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {albums.map((album) => (
            <Link
              key={album.id}
              href={`/albums/${album.slug}`}
              className="group rounded-3xl border border-[#e7e2d8] bg-white overflow-hidden shadow-2xs hover:shadow-xl transition flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-[#f3efe8] overflow-hidden">
                {album.cover_media?.public_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={album.cover_media.thumbnail_url || album.cover_media.public_url}
                    alt={album.title}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-[1.04] transition duration-500"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-neutral-400">
                    <Camera className="w-10 h-10" />
                  </div>
                )}

                {album.category && (
                  <span className="absolute top-3 left-3 rounded-full bg-white/90 backdrop-blur-xs px-3 py-1 text-[11px] font-semibold text-neutral-800">
                    {album.category.name}
                  </span>
                )}
                <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-mono-meta text-white">
                  {album.photo_count} photos · {album.video_count} videos
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h2 className="text-xl font-semibold text-neutral-900 group-hover:text-indigo-600 transition">
                    {album.title}
                  </h2>
                  {album.description && (
                    <p className="mt-1.5 text-sm text-neutral-600 line-clamp-2">
                      {album.description}
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-[#efeae0]">
                  <div className="flex flex-wrap gap-3 text-xs font-mono-meta text-neutral-500">
                    {album.event_date && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-indigo-500" /> {album.event_date}
                      </span>
                    )}
                    {album.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-indigo-500" /> {album.location}
                      </span>
                    )}
                  </div>

                  {album.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {album.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-md bg-[#faf8f5] border border-[#e7e2d8] px-2 py-0.5 text-[11px] text-neutral-600"
                        >
                          <Tag className="w-2.5 h-2.5" /> {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
