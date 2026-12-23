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
              className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium border transition cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-[#f3efe7] text-[#0e1116] border-transparent shadow-xs"
                  : "bg-white/[0.03] text-[#c4c0b7] border-white/12 hover:border-[#7fb398]/45 hover:text-white"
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
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium border transition cursor-pointer ${
                    active
                      ? "bg-[#f3efe7] text-[#0e1116] border-transparent shadow-xs"
                      : "bg-white/[0.03] text-[#c4c0b7] border-white/12 hover:border-[#7fb398]/45 hover:text-white"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: active ? "#4f8e6d" : cat.color }}
                  />
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#8a877f] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search moments, events, projects, tags..."
                className="w-full rounded-full border border-white/12 bg-white/[0.03] pl-10 pr-4 py-2 text-sm text-[#f3efe7] placeholder:text-[#6f6d66] focus:border-[#7fb398]/70 focus:bg-white/[0.06] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!hideAlbumFilter && albums.length > 0 && (
                <select
                  value={selectedAlbum}
                  onChange={(e) => setSelectedAlbum(e.target.value)}
                  className="rounded-full border border-white/12 bg-[#14181f] px-3.5 py-2 text-xs sm:text-sm text-[#d6d2c8]"
                >
                  <option value="all">All Albums</option>
                  {albums.map((album) => (
                    <option key={album.id} value={album.id}>
                      {album.title}
                    </option>
                  ))}
                </select>
              )}

              <div className="inline-flex rounded-full border border-white/12 bg-white/[0.03] p-1">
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
                    className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      selectedType === tab.key
                        ? "bg-[#f3efe7] text-[#0e1116]"
                        : "text-[#a5a299] hover:text-white"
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
        <div className="editorial-surface rounded-3xl border-dashed border-white/15 py-16 px-6 text-center max-w-2xl mx-auto">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#7fb398]/12 border border-[#7fb398]/25 text-[#9bcab1] mb-4">
            <Camera className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-semibold text-[#f3efe7]">{emptyTitle}</h3>
          <p className="mt-2 text-sm text-[#8a877f] leading-relaxed">{emptySubtitle}</p>
          {items.length === 0 ? (
            <Link
              href="/admin/media"
              className="editorial-btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition"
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
              className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-[#f3efe7]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#ffd447]" /> Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="masonry-grid">
          {filteredItems.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.46,
                delay: prefersReducedMotion ? 0 : Math.min((idx % 4) * 0.06, 0.24),
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={() => setLightboxIdx(idx)}
              className="masonry-item editorial-card group relative cursor-pointer overflow-hidden rounded-2xl hover:-translate-y-1"
            >
              {item.media_type === "image" ? (
                <div className="relative overflow-hidden bg-[#161a22]">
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
                    className="w-full h-auto block object-cover opacity-0 transition-all duration-700 ease-out group-hover:scale-[1.04]"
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
                <div className="relative aspect-video bg-[#0b0d10] overflow-hidden">
                  {item.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.thumbnail_url}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover opacity-90 group-hover:scale-[1.04] transition-transform duration-500"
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
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f3efe7] text-[#0e1116] shadow-lg group-hover:scale-110 transition">
                      <Play className="w-5 h-5 fill-[#0e1116] ml-0.5" />
                    </span>
                  </div>
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-mono-meta text-white">
                    <Film className="w-3 h-3" /> {formatDuration(item.duration_seconds)}
                  </span>
                </div>
              ) : (
                <div className="p-6 bg-[#141820] flex flex-col justify-between min-h-[170px]">
                  <div className="flex items-start justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.05] border border-white/10 text-[#9bcab1]">
                      <FileText className="w-5 h-5" />
                    </span>
                    <span className="rounded-full bg-white/[0.05] border border-white/10 px-2.5 py-0.5 text-[10px] font-mono-meta text-[#c4c0b7] uppercase">
                      {item.file_name.split(".").pop() ?? "DOC"}
                    </span>
                  </div>
                  <div className="mt-5">
                    <p className="text-sm font-semibold text-[#f3efe7] line-clamp-2">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs font-mono-meta text-[#8a877f]">
                      {formatFileSize(item.file_size)}
                    </p>
                  </div>
                </div>
              )}

              {item.media_type !== "document" && (
                <div className="p-3.5 bg-[#12161d]/90 border-t border-white/[0.07]">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#f3efe7] leading-snug line-clamp-1">
                      {item.title}
                    </h3>
                    {item.category && (
                      <span
                        className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: `${item.category.color}28`,
                          color: "#f3efe7",
                        }}
                      >
                        {item.category.name}
                      </span>
                    )}
                  </div>
                  {(item.caption || item.albums.length > 0) && (
                    <p className="mt-1 text-xs text-[#9c9991] line-clamp-1 flex items-center gap-1.5">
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
