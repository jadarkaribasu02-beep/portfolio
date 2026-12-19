"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Film,
  Loader2,
  RefreshCw,
  Search,
  Square,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { MediaLightbox } from "@/components/MediaLightbox";
import { MediaUploader } from "@/components/admin/MediaUploader";
import {
  getMediaSectionMeta,
  getMediaVisibilityMeta,
  MEDIA_SECTION_OPTIONS,
  MEDIA_VISIBILITY_OPTIONS,
} from "@/lib/media-sections";
import { formatDuration, formatFileSize, parseTagsInput } from "@/lib/media-utils";
import { uploadMediaAssetToStorage } from "@/lib/storage-upload";
import type {
  AlbumWithDetails,
  MediaCategory,
  MediaItemEnriched,
  MediaSectionAssignment,
  MediaType,
  MediaVisibilityStatus,
  ProjectWithDetails,
} from "@/types/cms";

interface MediaLibraryManagerProps {
  initialItems: MediaItemEnriched[];
  categories: MediaCategory[];
  initialAlbums: AlbumWithDetails[];
  projects: ProjectWithDetails[];
  sectionMigrationReady?: boolean;
  sectionMigrationReason?: "env_missing" | "migration_missing" | null;
}

export function MediaLibraryManager({
  initialItems,
  categories,
  initialAlbums,
  projects,
  sectionMigrationReady = true,
  sectionMigrationReason = null,
}: MediaLibraryManagerProps) {
  const [items, setItems] = useState<MediaItemEnriched[]>(initialItems);
  const [albums, setAlbums] = useState<AlbumWithDetails[]>(initialAlbums);
  const [showUploader, setShowUploader] = useState(initialItems.length === 0);

  // Filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | MediaType>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [albumFilter, setAlbumFilter] = useState<string>("all");
  const [sectionFilter, setSectionFilter] = useState<"all" | MediaSectionAssignment>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | MediaVisibilityStatus>("all");

  // Selection for bulk operations
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAlbumId, setBulkAlbumId] = useState<string>("");
  const [bulkSection, setBulkSection] = useState<MediaSectionAssignment>("gallery");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  // Lightbox
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Edit drawer state
  const [editingItem, setEditingItem] = useState<MediaItemEnriched | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editTagsInput, setEditTagsInput] = useState("");
  const [editCapturedAt, setEditCapturedAt] = useState("");
  const [editVisibility, setEditVisibility] = useState<MediaVisibilityStatus>("draft");
  const [editSection, setEditSection] = useState<MediaSectionAssignment>("none");
  const [editSortOrder, setEditSortOrder] = useState(0);
  const [editFeatured, setEditFeatured] = useState(false);
  const [editAlbumIds, setEditAlbumIds] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  // File replacement inside Edit drawer
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingFile, setReplacingFile] = useState(false);
  const [replaceProgress, setReplaceProgress] = useState(0);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const effectiveStatus: MediaVisibilityStatus =
        item.visibility_status ?? (item.is_published ? "published" : "draft");
      const effectiveSection: MediaSectionAssignment = item.assigned_section ?? "none";

      if (typeFilter !== "all" && item.media_type !== typeFilter) return false;
      if (categoryFilter !== "all" && item.category_id !== categoryFilter) return false;
      if (albumFilter !== "all" && !item.albums.some((a) => a.id === albumFilter)) return false;
      if (sectionFilter !== "all" && effectiveSection !== sectionFilter) return false;
      if (statusFilter !== "all" && effectiveStatus !== statusFilter) return false;
      if (q) {
        const hay = [
          item.title,
          item.caption,
          item.description,
          item.file_name,
          effectiveSection,
          effectiveStatus,
          ...item.tags,
          ...item.albums.map((a) => a.title),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, typeFilter, categoryFilter, albumFilter, sectionFilter, statusFilter]);

  function openEditModal(item: MediaItemEnriched) {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditCaption(item.caption);
    setEditDescription(item.description);
    setEditCategoryId(item.category_id ?? "");
    setEditTagsInput(item.tags.join(", "));
    setEditCapturedAt(item.captured_at ? item.captured_at.slice(0, 10) : "");
    setEditVisibility(item.visibility_status ?? (item.is_published ? "published" : "draft"));
    setEditSection(item.assigned_section ?? "none");
    setEditSortOrder(item.sort_order ?? 0);
    setEditFeatured(item.is_featured);
    setEditAlbumIds(item.albums.map((a) => a.id));
  }

  function toggleSelection(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function toggleQuickPublish(item: MediaItemEnriched) {
    const currentStatus: MediaVisibilityStatus =
      item.visibility_status ?? (item.is_published ? "published" : "draft");
    const nextStatus: MediaVisibilityStatus =
      currentStatus === "published" ? "unpublished" : "published";
    const nextPub = nextStatus === "published";

    setItems((prev) =>
      prev.map((m) =>
        m.id === item.id
          ? { ...m, is_published: nextPub, visibility_status: nextStatus }
          : m
      )
    );
    const res = await fetch(`/api/admin/media/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: nextPub, visibility_status: nextStatus }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setItems((prev) =>
        prev.map((m) =>
          m.id === item.id
            ? { ...m, is_published: item.is_published, visibility_status: currentStatus }
            : m
        )
      );
      setFeedback({ type: "error", text: json.error || "Failed to update visibility status." });
    }
  }

  async function handleReorderMedia(visibleIdx: number, delta: -1 | 1) {
    const reorderDisabled =
      Boolean(search.trim()) ||
      typeFilter !== "all" ||
      categoryFilter !== "all" ||
      albumFilter !== "all" ||
      statusFilter !== "all";
    if (reorderDisabled) return;

    const current = filteredItems[visibleIdx];
    const neighbor = filteredItems[visibleIdx + delta];
    if (!current || !neighbor) return;

    const prevItems = items;
    const nextItems = [...items];
    const idxA = nextItems.findIndex((m) => m.id === current.id);
    const idxB = nextItems.findIndex((m) => m.id === neighbor.id);
    if (idxA === -1 || idxB === -1) return;

    [nextItems[idxA], nextItems[idxB]] = [nextItems[idxB], nextItems[idxA]];
    const indexed = nextItems.map((m, i) => ({ ...m, sort_order: i }));

    setReorderingId(current.id);
    setItems(indexed);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/media/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: indexed.map((m) => m.id) }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to save media order.");
      setFeedback({ type: "success", text: "Media display order updated." });
    } catch (err) {
      setItems(prevItems);
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to reorder media.",
      });
    } finally {
      setReorderingId(null);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      const tags = parseTagsInput(editTagsInput);
      const res = await fetch(`/api/admin/media/${editingItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          caption: editCaption.trim(),
          description: editDescription.trim(),
          category_id: editCategoryId || null,
          tags,
          captured_at: editCapturedAt ? new Date(editCapturedAt).toISOString() : null,
          is_published: editVisibility === "published",
          visibility_status: editVisibility,
          assigned_section: editSection,
          sort_order: editSortOrder,
          is_featured: editFeatured,
          album_ids: editAlbumIds,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed");

      const updatedCat = categories.find((c) => c.id === editCategoryId) ?? null;
      const updatedAlbums = albums
        .filter((a) => editAlbumIds.includes(a.id))
        .map((a) => ({ id: a.id, title: a.title, slug: a.slug }));

      setItems((prev) =>
        prev.map((m) =>
          m.id === editingItem.id
            ? {
                ...m,
                ...json.item,
                category: updatedCat,
                albums: updatedAlbums,
              }
            : m
        )
      );
      setEditingItem(null);
      setFeedback({ type: "success", text: "Media metadata saved and public site updated." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not save changes.",
      });
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleReplaceFile(file: File) {
    if (!editingItem) return;
    setReplacingFile(true);
    setReplaceProgress(2);
    try {
      const uploaded = await uploadMediaAssetToStorage(file, setReplaceProgress);
      const res = await fetch(`/api/admin/media/${editingItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          replace_file: {
            media_type: uploaded.mediaType,
            mime_type: uploaded.mimeType,
            file_name: file.name,
            file_size: file.size,
            storage_path: uploaded.storagePath,
            public_url: uploaded.publicUrl,
            thumbnail_path: uploaded.thumbnailPath,
            thumbnail_url: uploaded.thumbnailUrl,
            width: uploaded.width,
            height: uploaded.height,
            duration_seconds: uploaded.durationSeconds,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to replace file.");

      setItems((prev) =>
        prev.map((m) => (m.id === editingItem.id ? { ...m, ...json.item } : m))
      );
      setEditingItem((prev) => (prev ? { ...prev, ...json.item } : null));
      setFeedback({
        type: "success",
        text: `Replaced file with "${file.name}" and cleaned up previous storage object.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "File replacement failed.",
      });
    } finally {
      setReplacingFile(false);
      setReplaceProgress(0);
    }
  }

  async function handleDeleteSingle(item: MediaItemEnriched) {
    if (!window.confirm(`Permanently delete "${item.title}" from Supabase Storage and Database?`)) {
      return;
    }
    const res = await fetch(`/api/admin/media/${item.id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((m) => m.id !== item.id));
      setSelectedIds((prev) => prev.filter((id) => id !== item.id));
      if (editingItem?.id === item.id) setEditingItem(null);
      setFeedback({ type: "success", text: `Deleted "${item.title}".` });
    } else {
      const json = await res.json().catch(() => ({}));
      setFeedback({ type: "error", text: json.error || "Delete failed." });
    }
  }

  async function runBulkAction(
    action: "publish" | "unpublish" | "draft" | "assign_section" | "assign_album" | "delete"
  ) {
    if (selectedIds.length === 0) return;
    if (action === "assign_album" && !bulkAlbumId) return;
    if (
      action === "delete" &&
      !window.confirm(`Delete ${selectedIds.length} selected items from Storage and Database?`)
    ) {
      return;
    }

    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/media/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          mediaIds: selectedIds,
          section: action === "assign_section" ? bulkSection : undefined,
          albumId: bulkAlbumId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Bulk action failed");

      if (action === "publish" || action === "unpublish" || action === "draft") {
        const nextStatus: MediaVisibilityStatus =
          action === "publish" ? "published" : action === "draft" ? "draft" : "unpublished";
        setItems((prev) =>
          prev.map((m) =>
            selectedIds.includes(m.id)
              ? { ...m, is_published: nextStatus === "published", visibility_status: nextStatus }
              : m
          )
        );
      } else if (action === "assign_section") {
        setItems((prev) =>
          prev.map((m) =>
            selectedIds.includes(m.id) ? { ...m, assigned_section: bulkSection } : m
          )
        );
      } else if (action === "assign_album") {
        const targetAlbum = albums.find((a) => a.id === bulkAlbumId);
        if (targetAlbum) {
          setItems((prev) =>
            prev.map((m) =>
              selectedIds.includes(m.id) && !m.albums.some((a) => a.id === targetAlbum.id)
                ? {
                    ...m,
                    albums: [
                      ...m.albums,
                      { id: targetAlbum.id, title: targetAlbum.title, slug: targetAlbum.slug },
                    ],
                  }
                : m
            )
          );
        }
      } else if (action === "delete") {
        setItems((prev) => prev.filter((m) => !selectedIds.includes(m.id)));
      }

      setSelectedIds([]);
      setFeedback({ type: "success", text: "Bulk update applied." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Bulk update failed.",
      });
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900">
            Media Library
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Upload, organize, edit captions, replace files, and control public visibility without touching code.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowUploader((v) => !v)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs transition"
        >
          <Upload className="w-4 h-4" />
          {showUploader ? "Hide Uploader" : "Upload Photos / Videos / Docs"}
        </button>
      </div>

      {!sectionMigrationReady && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950 space-y-1">
          <p className="font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            {sectionMigrationReason === "env_missing"
              ? "Supabase Connection Required"
              : "Database Migration Required for Section Controls"}
          </p>
          {sectionMigrationReason === "env_missing" ? (
            <p>Configure Supabase credentials in <code className="font-mono-meta">.env.local</code> and restart the server.</p>
          ) : (
            <p>
              Run{" "}
              <code className="font-mono-meta bg-white/80 px-1.5 py-0.5 rounded">
                supabase/migrations/004_blur_reels_and_media_sections.sql
              </code>{" "}
              in your Supabase SQL Editor to activate <code className="font-mono-meta">assigned_section</code> and{" "}
              <code className="font-mono-meta">visibility_status</code> (Draft / Published / Unpublished).
            </p>
          )}
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {showUploader && (
        <MediaUploader
          categories={categories}
          albums={albums}
          projects={projects}
          onAlbumCreated={(album) => setAlbums((prev) => [album, ...prev])}
          onUploadComplete={(newItems) => {
            setItems((prev) => [...newItems, ...prev]);
          }}
        />
      )}

      {/* Search & Filter Toolbar */}
      <div className="rounded-2xl border border-[#e7e2d8] bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, captions, tags, sections..."
              className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "all" | MediaType)}
            className="rounded-xl border border-[#dfd9cd] bg-white px-3 py-2 text-sm"
          >
            <option value="all">All Types</option>
            <option value="image">Photographs</option>
            <option value="video">Videos</option>
            <option value="document">Documents & Certificates</option>
          </select>

          <select
            value={sectionFilter}
            onChange={(e) =>
              setSectionFilter(e.target.value as "all" | MediaSectionAssignment)
            }
            className="rounded-xl border border-[#dfd9cd] bg-white px-3 py-2 text-sm"
          >
            <option value="all">All Sections</option>
            {MEDIA_SECTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.shortLabel}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-[#dfd9cd] bg-white px-3 py-2 text-sm"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | MediaVisibilityStatus)
            }
            className="rounded-xl border border-[#dfd9cd] bg-white px-3 py-2 text-sm"
          >
            <option value="all">All Visibility</option>
            {MEDIA_VISIBILITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <select
            value={albumFilter}
            onChange={(e) => setAlbumFilter(e.target.value)}
            className="rounded-xl border border-[#dfd9cd] bg-white px-3 py-1.5 text-xs sm:text-sm"
          >
            <option value="all">All Albums</option>
            {albums.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-neutral-500">
            New uploads stay private (Draft / Unassigned) until you assign a section and publish them.
          </span>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-indigo-50 border border-indigo-200 px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-indigo-950">
              {selectedIds.length} item{selectedIds.length === 1 ? "" : "s"} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => runBulkAction("publish")}
                className="rounded-lg bg-white border border-indigo-200 px-2.5 py-1 font-medium text-neutral-800 hover:bg-emerald-50"
              >
                Publish
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => runBulkAction("draft")}
                className="rounded-lg bg-white border border-indigo-200 px-2.5 py-1 font-medium text-neutral-800 hover:bg-neutral-100"
              >
                Set Draft
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => runBulkAction("unpublish")}
                className="rounded-lg bg-white border border-indigo-200 px-2.5 py-1 font-medium text-neutral-800 hover:bg-amber-50"
              >
                Unpublish
              </button>
              <div className="flex items-center gap-1">
                <select
                  value={bulkSection}
                  onChange={(e) => setBulkSection(e.target.value as MediaSectionAssignment)}
                  className="rounded-lg border border-indigo-200 bg-white px-2 py-1"
                >
                  {MEDIA_SECTION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Section: {opt.shortLabel}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => runBulkAction("assign_section")}
                  className="rounded-lg bg-emerald-700 px-2.5 py-1 font-semibold text-white disabled:opacity-50"
                >
                  Set Section
                </button>
              </div>
              <div className="flex items-center gap-1">
                <select
                  value={bulkAlbumId}
                  onChange={(e) => setBulkAlbumId(e.target.value)}
                  className="rounded-lg border border-indigo-200 bg-white px-2 py-1"
                >
                  <option value="">Add to album...</option>
                  {albums.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!bulkAlbumId || bulkBusy}
                  onClick={() => runBulkAction("assign_album")}
                  className="rounded-lg bg-indigo-600 px-2.5 py-1 font-semibold text-white disabled:opacity-50"
                >
                  Apply
                </button>
              </div>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => runBulkAction("delete")}
                className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-indigo-700 hover:underline ml-1"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Media Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#dfd9cd] bg-white py-16 px-6 text-center">
          <p className="text-base font-semibold text-neutral-800">No media items match your filter</p>
          <p className="text-sm text-neutral-500 mt-1">
            Upload photographs, videos, or documents above to populate your live portfolio library.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map((item, idx) => {
            const isSelected = selectedIds.includes(item.id);
            const visMeta = getMediaVisibilityMeta(item.visibility_status, item.is_published);
            const secMeta = getMediaSectionMeta(item.assigned_section);
            const reorderLocked =
              reorderingId !== null ||
              Boolean(search.trim()) ||
              typeFilter !== "all" ||
              categoryFilter !== "all" ||
              albumFilter !== "all" ||
              statusFilter !== "all";
            return (
              <div
                key={item.id}
                className={`group rounded-2xl border bg-white overflow-hidden transition shadow-2xs hover:shadow-md ${
                  isSelected ? "border-indigo-500 ring-2 ring-indigo-200" : "border-[#e7e2d8]"
                }`}
              >
                <div className="relative aspect-[4/3] bg-neutral-100 overflow-hidden">
                  {item.media_type === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.public_url}
                      alt={item.title}
                      loading="lazy"
                      onClick={() => setLightboxIdx(idx)}
                      className="h-full w-full object-cover cursor-pointer group-hover:scale-105 transition duration-500"
                    />
                  ) : item.media_type === "video" ? (
                    <div
                      onClick={() => setLightboxIdx(idx)}
                      className="relative h-full w-full cursor-pointer bg-neutral-900 flex items-center justify-center"
                    >
                      {item.thumbnail_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.thumbnail_url}
                          alt={item.title}
                          className="h-full w-full object-cover opacity-90"
                        />
                      ) : (
                        <Film className="w-10 h-10 text-white/60" />
                      )}
                      <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-mono-meta text-white flex items-center gap-1">
                        <Film className="w-3 h-3" /> {formatDuration(item.duration_seconds)}
                      </span>
                    </div>
                  ) : (
                    <div
                      onClick={() => setLightboxIdx(idx)}
                      className="h-full w-full cursor-pointer flex flex-col items-center justify-center p-4 text-center bg-indigo-50/40"
                    >
                      <FileText className="w-10 h-10 text-indigo-600 mb-2" />
                      <span className="text-xs font-medium text-neutral-700 line-clamp-2">
                        {item.file_name}
                      </span>
                    </div>
                  )}

                  {/* Top left select checkbox */}
                  <button
                    type="button"
                    onClick={() => toggleSelection(item.id)}
                    className="absolute top-2.5 left-2.5 rounded-lg bg-white/90 p-1 text-neutral-700 shadow-xs hover:bg-white"
                    title="Select item"
                  >
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>

                  {/* Top right quick publish toggle */}
                  <button
                    type="button"
                    onClick={() => toggleQuickPublish(item)}
                    className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs ${visMeta.badgeClass}`}
                    title="Click to toggle Published / Unpublished"
                  >
                    {visMeta.value === "published" ? (
                      <>
                        <Eye className="w-3 h-3" /> Published
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3 h-3" /> {visMeta.label}
                      </>
                    )}
                  </button>
                </div>

                <div className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-neutral-900 truncate">{item.title}</p>
                      <p className="text-xs text-neutral-500 truncate">
                        {item.caption || formatFileSize(item.file_size)}
                      </p>
                    </div>
                    {item.is_featured && (
                      <Star className="w-4 h-4 shrink-0 text-amber-500 fill-amber-400" />
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${secMeta.badgeClass}`}
                    >
                      {secMeta.shortLabel}
                    </span>
                    {item.category && (
                      <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-700">
                        {item.category.name}
                      </span>
                    )}
                    {item.albums.slice(0, 2).map((a) => (
                      <span
                        key={a.id}
                        className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] text-indigo-700"
                      >
                        {a.title}
                      </span>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-[#efeae0] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={reorderLocked || idx === 0}
                        onClick={() => handleReorderMedia(idx, -1)}
                        title="Move earlier"
                        className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#e7e2d8] text-neutral-600 hover:border-indigo-300 disabled:opacity-35"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={reorderLocked || idx === filteredItems.length - 1}
                        onClick={() => handleReorderMedia(idx, 1)}
                        title="Move later"
                        className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#e7e2d8] text-neutral-600 hover:border-indigo-300 disabled:opacity-35"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSingle(item)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit & Replace File Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#e7e2d8] shadow-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900">Edit Media Item</h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* File replacement bar */}
            <div className="rounded-xl border border-[#e7e2d8] bg-[#faf8f5] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-neutral-800">Stored File</p>
                <p className="text-xs font-mono-meta text-neutral-500 truncate">
                  {editingItem.file_name} · {formatFileSize(editingItem.file_size)}
                </p>
              </div>
              <div>
                <input
                  ref={replaceInputRef}
                  type="file"
                  accept="image/*,video/*,.pdf,.md,.txt,.doc,.docx"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleReplaceFile(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={replacingFile}
                  onClick={() => replaceInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd9cd] bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:border-indigo-400"
                >
                  {replacingFile ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Replacing {replaceProgress}%
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 text-indigo-600" /> Replace File
                    </>
                  )}
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Caption
                  </label>
                  <input
                    type="text"
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Description / Story
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Category
                  </label>
                  <select
                    value={editCategoryId}
                    onChange={(e) => setEditCategoryId(e.target.value)}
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
                    Event / Capture Date
                  </label>
                  <input
                    type="date"
                    value={editCapturedAt}
                    onChange={(e) => setEditCapturedAt(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Tags
                  </label>
                  <input
                    type="text"
                    value={editTagsInput}
                    onChange={(e) => setEditTagsInput(e.target.value)}
                    placeholder="comma, separated"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Albums
                </label>
                <div className="flex flex-wrap gap-2">
                  {albums.map((a) => {
                    const checked = editAlbumIds.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() =>
                          setEditAlbumIds((prev) =>
                            checked ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                          )
                        }
                        className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                          checked
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white text-neutral-700 border-[#dfd9cd]"
                        }`}
                      >
                        {a.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Destination Section
                  </label>
                  <select
                    value={editSection}
                    onChange={(e) => setEditSection(e.target.value as MediaSectionAssignment)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm bg-white"
                  >
                    {MEDIA_SECTION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Visibility Status
                  </label>
                  <select
                    value={editVisibility}
                    onChange={(e) => setEditVisibility(e.target.value as MediaVisibilityStatus)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm bg-white"
                  >
                    {MEDIA_VISIBILITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={editSortOrder}
                    onChange={(e) => setEditSortOrder(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-neutral-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editFeatured}
                    onChange={(e) => setEditFeatured(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  Feature in assigned section highlight
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#e7e2d8]">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="rounded-xl border border-[#dfd9cd] px-4 py-2 text-sm font-medium text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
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
