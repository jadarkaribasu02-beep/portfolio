"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Camera,
  Check,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { parseTagsInput } from "@/lib/media-utils";
import type {
  AlbumWithDetails,
  MediaCategory,
  MediaItemEnriched,
} from "@/types/cms";

interface AlbumsManagerProps {
  initialAlbums: AlbumWithDetails[];
  categories: MediaCategory[];
  allMedia: MediaItemEnriched[];
}

export function AlbumsManager({
  initialAlbums,
  categories,
  allMedia: initialMedia,
}: AlbumsManagerProps) {
  const [albums, setAlbums] = useState<AlbumWithDetails[]>(initialAlbums);
  const [allMedia, setAllMedia] = useState<MediaItemEnriched[]>(initialMedia);

  // Create / Edit album modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<AlbumWithDetails | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [location, setLocation] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [coverMediaId, setCoverMediaId] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  // Album media workspace modal
  const [managingAlbum, setManagingAlbum] = useState<AlbumWithDetails | null>(null);
  const [showPicker, setShowPicker] = useState(false);

  const imageChoices = allMedia.filter((m) => m.media_type === "image");

  function openCreate() {
    setEditingAlbum(null);
    setTitle("");
    setDescription("");
    setEventDate("");
    setLocation("");
    setCategoryId("");
    setTagsInput("");
    setCoverMediaId("");
    setIsPublished(true);
    setFormOpen(true);
  }

  function openEdit(album: AlbumWithDetails) {
    setEditingAlbum(album);
    setTitle(album.title);
    setDescription(album.description);
    setEventDate(album.event_date ?? "");
    setLocation(album.location);
    setCategoryId(album.category_id ?? "");
    setTagsInput(album.tags.join(", "));
    setCoverMediaId(album.cover_media_id ?? "");
    setIsPublished(album.is_published);
    setFormOpen(true);
  }

  async function handleSaveAlbum(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        event_date: eventDate || null,
        location: location.trim(),
        category_id: categoryId || null,
        tags: parseTagsInput(tagsInput),
        cover_media_id: coverMediaId || null,
        is_published: isPublished,
      };

      const url = editingAlbum
        ? `/api/admin/albums/${editingAlbum.id}`
        : "/api/admin/albums";
      const res = await fetch(url, {
        method: editingAlbum ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save album");

      const category = categories.find((c) => c.id === json.album.category_id) ?? null;
      const coverMedia = allMedia.find((m) => m.id === json.album.cover_media_id) ?? null;

      if (editingAlbum) {
        setAlbums((prev) =>
          prev.map((a) =>
            a.id === editingAlbum.id
              ? {
                  ...a,
                  ...json.album,
                  category,
                  cover_media: coverMedia ?? a.cover_media,
                }
              : a
          )
        );
      } else {
        const created: AlbumWithDetails = {
          ...json.album,
          category,
          cover_media: coverMedia,
          media_count: 0,
          photo_count: 0,
          video_count: 0,
        };
        setAlbums((prev) => [created, ...prev]);
      }
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAlbum(album: AlbumWithDetails) {
    if (
      !window.confirm(
        `Delete album "${album.title}"? (Your underlying photos and videos remain safely in the Media Library.)`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/albums/${album.id}`, { method: "DELETE" });
    if (res.ok) {
      setAlbums((prev) => prev.filter((a) => a.id !== album.id));
      if (managingAlbum?.id === album.id) setManagingAlbum(null);
    }
  }

  function getMediaInAlbum(albumId: string) {
    return allMedia.filter((m) => m.albums.some((a) => a.id === albumId));
  }

  async function attachMediaToAlbum(album: AlbumWithDetails, mediaItem: MediaItemEnriched) {
    const res = await fetch(`/api/admin/albums/${album.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ add_media_ids: [mediaItem.id] }),
    });
    if (res.ok) {
      setAllMedia((prev) =>
        prev.map((m) =>
          m.id === mediaItem.id && !m.albums.some((a) => a.id === album.id)
            ? {
                ...m,
                albums: [...m.albums, { id: album.id, title: album.title, slug: album.slug }],
              }
            : m
        )
      );
      setAlbums((prev) =>
        prev.map((a) =>
          a.id === album.id
            ? {
                ...a,
                media_count: a.media_count + 1,
                photo_count: a.photo_count + (mediaItem.media_type === "image" ? 1 : 0),
                video_count: a.video_count + (mediaItem.media_type === "video" ? 1 : 0),
                cover_media: a.cover_media ?? (mediaItem.media_type === "image" ? mediaItem : null),
              }
            : a
        )
      );
    }
  }

  async function removeMediaFromAlbum(album: AlbumWithDetails, mediaItem: MediaItemEnriched) {
    const res = await fetch(`/api/admin/albums/${album.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ remove_media_id: mediaItem.id }),
    });
    if (res.ok) {
      setAllMedia((prev) =>
        prev.map((m) =>
          m.id === mediaItem.id
            ? { ...m, albums: m.albums.filter((a) => a.id !== album.id) }
            : m
        )
      );
      setAlbums((prev) =>
        prev.map((a) =>
          a.id === album.id
            ? {
                ...a,
                media_count: Math.max(0, a.media_count - 1),
                photo_count: Math.max(
                  0,
                  a.photo_count - (mediaItem.media_type === "image" ? 1 : 0)
                ),
                video_count: Math.max(
                  0,
                  a.video_count - (mediaItem.media_type === "video" ? 1 : 0)
                ),
              }
            : a
        )
      );
    }
  }

  async function setAlbumCover(album: AlbumWithDetails, mediaItem: MediaItemEnriched) {
    const res = await fetch(`/api/admin/albums/${album.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cover_media_id: mediaItem.id }),
    });
    if (res.ok) {
      setAlbums((prev) =>
        prev.map((a) =>
          a.id === album.id
            ? { ...a, cover_media_id: mediaItem.id, cover_media: mediaItem }
            : a
        )
      );
      setManagingAlbum((prev) =>
        prev?.id === album.id
          ? { ...prev, cover_media_id: mediaItem.id, cover_media: mediaItem }
          : prev
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900">Albums</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Create unlimited albums with cover photos, event dates, categories, tags, and mixed photo/video collections.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs transition"
        >
          <FolderPlus className="w-4 h-4" /> Create New Album
        </button>
      </div>

      {albums.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#dfd9cd] bg-white py-16 px-6 text-center">
          <Camera className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <p className="text-base font-semibold text-neutral-900">No albums created yet</p>
          <p className="text-sm text-neutral-500 mt-1">
            Create albums like &ldquo;Hackathons 2026&rdquo;, &ldquo;College Events&rdquo;, or &ldquo;RuralX Project&rdquo;.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="w-4 h-4" /> Create First Album
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {albums.map((album) => (
            <div
              key={album.id}
              className="rounded-2xl border border-[#e7e2d8] bg-white overflow-hidden shadow-2xs flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-neutral-100 overflow-hidden">
                {album.cover_media?.public_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={album.cover_media.thumbnail_url || album.cover_media.public_url}
                    alt={album.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center text-neutral-400">
                    <Camera className="w-8 h-8 mb-1" />
                    <span className="text-xs">No cover photo yet</span>
                  </div>
                )}

                <span
                  className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    album.is_published
                      ? "bg-emerald-500/90 text-white"
                      : "bg-amber-500/90 text-white"
                  }`}
                >
                  {album.is_published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  {album.is_published ? "Published" : "Draft"}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold text-neutral-900 truncate">
                      {album.title}
                    </h2>
                    {album.category && (
                      <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                        {album.category.name}
                      </span>
                    )}
                  </div>
                  {album.description && (
                    <p className="mt-1 text-xs text-neutral-600 line-clamp-2">
                      {album.description}
                    </p>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-neutral-500 font-mono-meta">
                    <span>
                      {album.photo_count} photos · {album.video_count} videos
                    </span>
                    {album.event_date && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {album.event_date}
                      </span>
                    )}
                    {album.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {album.location}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#efeae0] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setManagingAlbum(album);
                      setShowPicker(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <ImagePlus className="w-3.5 h-3.5" /> Manage Media
                  </button>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/albums/${album.slug}`}
                      target="_blank"
                      className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100"
                      title="View public album"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEdit(album)}
                      className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
                      title="Edit album details"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAlbum(album)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Delete album"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Album Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900">
                {editingAlbum ? `Edit "${editingAlbum.title}"` : "Create New Album"}
              </h2>
              <button type="button" onClick={() => setFormOpen(false)}>
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>

            <form onSubmit={handleSaveAlbum} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Album Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Hackathons 2026"
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the event, story, or highlights..."
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Event Date
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Bengaluru / Main Auditorium"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Tags
                  </label>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="hackathon, 2026, finals"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {imageChoices.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Cover Photograph
                  </label>
                  <select
                    value={coverMediaId}
                    onChange={(e) => setCoverMediaId(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  >
                    <option value="">Auto-pick first photo in album</option>
                    {imageChoices.map((img) => (
                      <option key={img.id} value={img.id}>
                        {img.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-sm font-medium text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                Published on public portfolio
              </label>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#e7e2d8]">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-[#dfd9cd] px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingAlbum ? "Save Album" : "Create Album"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Album Media Workspace Modal */}
      {managingAlbum && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#faf8f5] border border-[#e7e2d8] shadow-2xl p-5 sm:p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-neutral-900">
                  {managingAlbum.title} — Album Media
                </h2>
                <p className="text-xs text-neutral-600 mt-0.5">
                  Upload photos or videos directly into this album, attach existing media, or set the cover image.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManagingAlbum(null)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <MediaUploader
              compact
              categories={categories}
              albums={albums}
              defaultAlbumId={managingAlbum.id}
              onUploadComplete={(uploaded) => {
                setAllMedia((prev) => [...uploaded, ...prev]);
                setAlbums((prev) =>
                  prev.map((a) =>
                    a.id === managingAlbum.id
                      ? {
                          ...a,
                          media_count: a.media_count + uploaded.length,
                          photo_count:
                            a.photo_count +
                            uploaded.filter((u) => u.media_type === "image").length,
                          video_count:
                            a.video_count +
                            uploaded.filter((u) => u.media_type === "video").length,
                        }
                      : a
                  )
                );
              }}
            />

            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-neutral-900">
                Items in this Album ({getMediaInAlbum(managingAlbum.id).length})
              </h3>
              <button
                type="button"
                onClick={() => setShowPicker((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd9cd] bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-800 hover:border-indigo-400"
              >
                <Plus className="w-3.5 h-3.5" />
                {showPicker ? "Close Media Picker" : "Add Existing Media from Library"}
              </button>
            </div>

            {showPicker && (
              <div className="rounded-2xl border border-indigo-200 bg-white p-4 space-y-3">
                <p className="text-xs font-semibold text-indigo-900">
                  Click any item from your Media Library to add it to &ldquo;{managingAlbum.title}&rdquo;:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 max-h-60 overflow-y-auto">
                  {allMedia
                    .filter((m) => !m.albums.some((a) => a.id === managingAlbum.id))
                    .map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => attachMediaToAlbum(managingAlbum, m)}
                        className="group relative aspect-square rounded-xl overflow-hidden border border-[#e7e2d8] hover:border-indigo-500 text-left"
                      >
                        {m.media_type === "image" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={m.public_url}
                            alt={m.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="h-full w-full bg-neutral-100 flex items-center justify-center p-2 text-[11px] font-medium text-neutral-700 text-center">
                            {m.title}
                          </div>
                        )}
                        <span className="absolute inset-x-0 bottom-0 bg-black/65 px-2 py-1 text-[10px] text-white truncate">
                          + {m.title}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {getMediaInAlbum(managingAlbum.id).map((m) => {
                const isCover = managingAlbum.cover_media_id === m.id;
                return (
                  <div
                    key={m.id}
                    className="rounded-xl border border-[#e7e2d8] bg-white overflow-hidden"
                  >
                    <div className="aspect-[4/3] bg-neutral-100 relative">
                      {m.media_type === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={m.public_url}
                          alt={m.title}
                          className="h-full w-full object-cover"
                        />
                      ) : m.thumbnail_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={m.thumbnail_url}
                          alt={m.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-xs text-neutral-500">
                          {m.file_name}
                        </div>
                      )}
                      {isCover && (
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          <Check className="w-3 h-3" /> Cover Photo
                        </span>
                      )}
                    </div>
                    <div className="p-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-neutral-900 truncate">
                        {m.title}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {m.media_type === "image" && !isCover && (
                          <button
                            type="button"
                            onClick={() => setAlbumCover(managingAlbum, m)}
                            className="text-[11px] font-semibold text-indigo-600 hover:underline"
                          >
                            Set Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeMediaFromAlbum(managingAlbum, m)}
                          className="text-[11px] font-medium text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
