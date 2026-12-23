"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Camera,
  FileText,
  Film,
  FolderOpen,
  Play,
  Search,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { MediaLightbox } from "@/components/MediaLightbox";
import { formatDuration, formatFileSize } from "@/lib/media-utils";
import type { AlbumWithDetails, MediaCategory, MediaItemEnriched, MediaType } from "@/types/cms";

interface PublicGalleryViewProps {
  items: MediaItemEnriched[];
  categories: MediaCategory[];
  albums?: AlbumWithDetails[];
  initialCategorySlug?: string;
  initialAlbumId?: string;
  hideAlbumFilter?: boolean;
  emptyTitle?: string;
  emptySubtitle?: string;
}

export function PublicGalleryView({
  items,
  categories,
  albums = [],
  initialCategorySlug = "all",
  initialAlbumId = "all",
  hideAlbumFilter = false,
  emptyTitle = "No published media yet",
  emptySubtitle = "Log in to the Admin Studio to upload photographs, videos, albums, and certificates. Published items appear here automatically.",
}: PublicGalleryViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategorySlug);
  const [selectedAlbum, setSelectedAlbum] = useState<string>(initialAlbumId);
  const [selectedType, setSelectedType] = useState<"all" | MediaType>("all");
  const [search, setSearch] = useState("");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== "all" && item.category?.slug !== selectedCategory) return false;
      if (selectedAlbum !== "all" && !item.albums.some((a) => a.id === selectedAlbum)) {
        return false;
      }
      if (selectedType !== "all" && item.media_type !== selectedType) return false;
      if (q) {
        const hay = [
          item.title,
          item.caption,
          item.description,
          item.category?.name ?? "",
          ...item.tags,
          ...item.albums.map((a) => a.title),
          ...item.projects.map((p) => p.title),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedCategory, selectedAlbum, selectedType, search]);

  return (
    <div className="space-y-6">
      {/* Category Pills + Filter Bar */}
      {items.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium border transition ${
                selectedCategory === "all"
                  ? "bg-gradient-to-r from-[#2b62cb] via-[#5168e0] to-[#9b5fb2] text-white border-transparent shadow-xs"
                  : "bg-white/65 backdrop-blur-md text-[#2b3f66] border-white/85 hover:border-amber-300/90"
              }`}
            >
              All ({items.length})
            </button>

            {categories.map((cat) => {
              const count = items.filter((m) => m.category_id === cat.id).length;
              if (count === 0) return null;
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium border transition ${
                    active
                      ? "bg-gradient-to-r from-[#2b62cb] via-[#5168e0] to-[#9b5fb2] text-white border-transparent shadow-xs"
                      : "bg-white/65 backdrop-blur-md text-[#2b3f66] border-white/85 hover:border-amber-300/90"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: active ? "#ffe596" : cat.color }}
                  />
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#6c7da3] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search moments, events, projects, tags..."
                className="w-full rounded-full border border-white/85 bg-white/70 backdrop-blur-md pl-10 pr-4 py-2 text-sm text-[#172342] placeholder:text-[#7182a6] focus:border-[#4b7be5] focus:bg-white/90 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!hideAlbumFilter && albums.length > 0 && (
                <select
                  value={selectedAlbum}
                  onChange={(e) => setSelectedAlbum(e.target.value)}
                  className="rounded-full border border-white/85 bg-white/70 backdrop-blur-md px-3.5 py-2 text-xs sm:text-sm text-[#2b3f66]"
                >
                  <option value="all">All Albums</option>
                  {albums.map((album) => (
                    <option key={album.id} value={album.id}>
                      {album.title}
                    </option>
                  ))}
                </select>
              )}

              <div className="inline-flex rounded-full border border-white/85 bg-white/65 backdrop-blur-md p-1">
                {(
                  [
                    { key: "all", label: "All" },
                    { key: "image", label: "Photos" },
                    { key: "video", label: "Videos" },
                    { key: "document", label: "Docs" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSelectedType(tab.key)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      selectedType === tab.key
                        ? "bg-gradient-to-r from-[#2b62cb] to-[#6366d1] text-white"
                        : "text-[#43557a] hover:text-[#172342]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Masonry Grid */}
      {filteredItems.length === 0 ? (
        <div className="fantasy-glass rounded-3xl border-dashed border-white/90 py-16 px-6 text-center max-w-2xl mx-auto">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-100 via-purple-100 to-pink-100 border border-white/90 text-[#2f5db8] mb-4">
            <Camera className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-semibold text-[#172342]">{emptyTitle}</h3>
          <p className="mt-2 text-sm text-[#43557a] leading-relaxed">{emptySubtitle}</p>
          {items.length === 0 ? (
            <Link
              href="/admin/media"
              className="fantasy-btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition"
            >
              <UploadCloud className="w-4 h-4" /> Open Media CMS
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSelectedAlbum("all");
                setSelectedType("all");
                setSearch("");
              }}
              className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/80 px-4 py-2 text-xs font-semibold text-[#172342]"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="masonry-grid">
          {filteredItems.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.44,
                delay: prefersReducedMotion ? 0 : Math.min((idx % 4) * 0.055, 0.22),
                ease: [0.22, 1, 0.36, 1],
              }}
              onClick={() => setLightboxIdx(idx)}
              className="masonry-item fantasy-card group relative cursor-pointer overflow-hidden rounded-2xl hover:-translate-y-1"
            >
              {item.media_type === "image" ? (
                <div className="relative overflow-hidden bg-gradient-to-br from-sky-100/70 via-purple-50/70 to-pink-100/70">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={(el) => {
                      if (el?.complete && el.naturalWidth > 0) {
                        el.classList.remove("opacity-0");
                        el.classList.add("opacity-100");
                      }
                    }}
                    src={item.public_url}
                    alt={item.caption || item.title}
                    loading="lazy"
                    width={item.width ?? undefined}
                    height={item.height ?? undefined}
                    className="w-full h-auto block object-cover opacity-0 transition-all duration-700 ease-out group-hover:scale-[1.03]"
                    onLoad={(e) => {
                      e.currentTarget.classList.remove("opacity-0");
                      e.currentTarget.classList.add("opacity-100");
                    }}
                    onError={(e) => {
                      e.currentTarget.classList.remove("opacity-0");
                      e.currentTarget.classList.add("opacity-100");
                    }}
                  />
                </div>
              ) : item.media_type === "video" ? (
                <div className="relative aspect-video bg-[#172342] overflow-hidden">
                  {item.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.thumbnail_url}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover opacity-90 group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  ) : (
                    <video
                      src={item.public_url}
                      preload="metadata"
                      muted
                      playsInline
                      className="h-full w-full object-cover opacity-85"
                    />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-[#172342]/25 group-hover:bg-[#172342]/35 transition">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#172342] shadow-lg group-hover:scale-110 transition">
                      <Play className="w-5 h-5 fill-[#172342] ml-0.5" />
                    </span>
                  </div>
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#172342]/75 px-2.5 py-0.5 text-[11px] font-mono-meta text-white">
                    <Film className="w-3 h-3" /> {formatDuration(item.duration_seconds)}
                  </span>
                </div>
              ) : (
                <div className="p-6 bg-gradient-to-br from-sky-100/75 via-white/60 to-pink-100/70 flex flex-col justify-between min-h-[170px]">
                  <div className="flex items-start justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/85 border border-white/90 text-[#2f5db8]">
                      <FileText className="w-5 h-5" />
                    </span>
                    <span className="rounded-full bg-white/85 border border-white/95 px-2.5 py-0.5 text-[10px] font-mono-meta text-[#36486e] uppercase">
                      {item.file_name.split(".").pop() ?? "DOC"}
                    </span>
                  </div>
                  <div className="mt-5">
                    <p className="text-sm font-semibold text-[#172342] line-clamp-2">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs font-mono-meta text-[#55668c]">
                      {formatFileSize(item.file_size)}
                    </p>
                  </div>
                </div>
              )}

              {/* Subtle Caption Overlay for Images & Videos */}
              {item.media_type !== "document" && (
                <div className="p-3.5 bg-white/65 border-t border-white/80">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#172342] leading-snug line-clamp-1">
                      {item.title}
                    </h3>
                    {item.category && (
                      <span
                        className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: `${item.category.color}18`,
                          color: item.category.color,
                        }}
                      >
                        {item.category.name}
                      </span>
                    )}
                  </div>
                  {(item.caption || item.albums.length > 0) && (
                    <p className="mt-1 text-xs text-[#4f6084] line-clamp-1 flex items-center gap-1.5">
                      {item.caption || (
                        <>
                          <FolderOpen className="w-3 h-3 shrink-0" />
                          {item.albums.map((a) => a.title).join(", ")}
                        </>
                      )}
                    </p>
                  )}
                </div>
              )}
            </motion.article>
          ))}
        </div>
      )}

      <MediaLightbox
        items={filteredItems}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onSelectIndex={setLightboxIdx}
      />
    </div>
  );
}
