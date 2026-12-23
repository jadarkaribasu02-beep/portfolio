import Link from "next/link";
import { Calendar, Camera, MapPin, Tag, UploadCloud } from "lucide-react";
import { getAlbums } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AlbumsPage() {
  const albums = await getAlbums({ includeUnpublished: false });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-14 space-y-10">
      <div className="max-w-3xl space-y-1.5">
        <span className="text-[11px] font-mono-meta uppercase tracking-[0.2em] editorial-kicker">
          Curated Stories
        </span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#f5f0e6]">
          Albums &amp; Event Collections
        </h1>
        <p className="mt-2 font-serif-editorial italic text-lg text-[#b9b5ab]">
          Browse photographs and videos organized by hackathons, campus fests, projects, workshops, and personal milestones.
        </p>
      </div>

      {albums.length === 0 ? (
        <div className="editorial-surface rounded-3xl border-dashed border-white/15 p-14 text-center max-w-xl mx-auto">
          <Camera className="w-10 h-10 text-[#8cc2a6] mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-[#f3efe7]">No published albums yet</h2>
          <p className="text-sm text-[#8a877f] mt-1">
            Create dynamic albums inside Admin Studio → Albums and upload photos or videos to see them here automatically.
          </p>
          <Link
            href="/admin/albums"
            className="editorial-btn-primary mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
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
              className="group editorial-card rounded-3xl overflow-hidden hover:-translate-y-1 flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-[#161a22] overflow-hidden">
                {album.cover_media?.public_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={album.cover_media.thumbnail_url || album.cover_media.public_url}
                    alt={album.title}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-[1.04] transition duration-500"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-[#8a877f]/50">
                    <Camera className="w-10 h-10" />
                  </div>
                )}

                {album.category && (
                  <span className="absolute top-3 left-3 rounded-full bg-[#0b0d10]/80 border border-white/15 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-[#f3efe7]">
                    {album.category.name}
                  </span>
                )}
                <span className="absolute bottom-3 right-3 rounded-full bg-black/75 px-3 py-1 text-[11px] font-mono-meta text-white">
                  {album.photo_count} photos · {album.video_count} videos
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h2 className="text-xl font-semibold text-[#f3efe7] group-hover:text-[#9bcab1] transition">
                    {album.title}
                  </h2>
                  {album.description && (
                    <p className="mt-1.5 text-sm text-[#a5a299] line-clamp-2">
                      {album.description}
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-white/[0.07]">
                  <div className="flex flex-wrap gap-3 text-xs font-mono-meta text-[#8a877f]">
                    {album.event_date && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#7fb398]" /> {album.event_date}
                      </span>
                    )}
                    {album.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#7fb398]" /> {album.location}
                      </span>
                    )}
                  </div>

                  {album.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {album.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-md bg-white/[0.04] border border-white/10 px-2 py-0.5 text-[11px] text-[#c4c0b7]"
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
