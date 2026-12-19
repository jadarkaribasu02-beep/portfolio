"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Film,
  FolderPlus,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  MEDIA_SECTION_OPTIONS,
  MEDIA_VISIBILITY_OPTIONS,
} from "@/lib/media-sections";
import {
  formatFileSize,
  parseTagsInput,
  PROJECT_MEDIA_ROLE_META,
  titleFromFileName,
  validateMediaFile,
} from "@/lib/media-utils";
import { uploadMediaAssetToStorage } from "@/lib/storage-upload";
import type {
  AlbumWithDetails,
  MediaCategory,
  MediaItemEnriched,
  MediaSectionAssignment,
  MediaType,
  MediaVisibilityStatus,
  ProjectMediaRole,
  ProjectWithDetails,
} from "@/types/cms";

type UploadStatus = "queued" | "uploading" | "saving" | "done" | "error";

interface QueuedFile {
  localId: string;
  file: File;
  previewUrl: string | null;
  mediaType: MediaType;
  title: string;
  caption: string;
  description: string;
  tagsInput: string;
  progress: number;
  status: UploadStatus;
  error?: string;
}

interface MediaUploaderProps {
  categories: MediaCategory[];
  albums: AlbumWithDetails[];
  projects?: ProjectWithDetails[];
  defaultAlbumId?: string;
  defaultProjectId?: string;
  defaultProjectRole?: ProjectMediaRole;
  onAlbumCreated?: (album: AlbumWithDetails) => void;
  onUploadComplete?: (uploadedItems: MediaItemEnriched[]) => void;
  compact?: boolean;
}

export function MediaUploader({
  categories,
  albums,
  projects = [],
  defaultAlbumId,
  defaultProjectId,
  defaultProjectRole = "screenshot",
  onAlbumCreated,
  onUploadComplete,
  compact = false,
}: MediaUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [bannerMessage, setBannerMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Batch upload configuration (private draft by default unless explicitly changed)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [selectedAlbumIds, setSelectedAlbumIds] = useState<string[]>(
    defaultAlbumId ? [defaultAlbumId] : []
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>(defaultProjectId ?? "");
  const [selectedProjectRole, setSelectedProjectRole] =
    useState<ProjectMediaRole>(defaultProjectRole);
  const [assignedSection, setAssignedSection] = useState<MediaSectionAssignment>(
    defaultProjectId ? "projects" : defaultAlbumId ? "albums" : "none"
  );
  const [visibilityStatus, setVisibilityStatus] = useState<MediaVisibilityStatus>("draft");
  const isPublished = visibilityStatus === "published";
  const [isUploadingBatch, setIsUploadingBatch] = useState<boolean>(false);

  // Inline create-album state while uploading
  const [showNewAlbumForm, setShowNewAlbumForm] = useState(false);
  const [newAlbumTitle, setNewAlbumTitle] = useState("");
  const [newAlbumDescription, setNewAlbumDescription] = useState("");
  const [newAlbumDate, setNewAlbumDate] = useState("");
  const [creatingAlbum, setCreatingAlbum] = useState(false);

  useEffect(() => {
    if (defaultAlbumId) {
      setSelectedAlbumIds((prev) => (prev.includes(defaultAlbumId) ? prev : [...prev, defaultAlbumId]));
    }
  }, [defaultAlbumId]);

  useEffect(() => {
    if (defaultProjectId !== undefined) setSelectedProjectId(defaultProjectId);
  }, [defaultProjectId]);

  useEffect(() => {
    if (defaultProjectRole) setSelectedProjectRole(defaultProjectRole);
  }, [defaultProjectRole]);

  useEffect(() => {
    return () => {
      queue.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const errors: string[] = [];
    const accepted: QueuedFile[] = [];

    for (const file of incoming) {
      const check = validateMediaFile(file);
      if (!check.valid) {
        errors.push(check.error);
        continue;
      }

      const previewUrl =
        check.mediaType === "image" || check.mediaType === "video"
          ? URL.createObjectURL(file)
          : null;

      accepted.push({
        localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl,
        mediaType: check.mediaType,
        title: titleFromFileName(file.name),
        caption: "",
        description: "",
        tagsInput: "",
        progress: 0,
        status: "queued",
      });
    }

    setValidationErrors(errors);
    if (accepted.length > 0) {
      setQueue((prev) => [...prev, ...accepted]);
      setBannerMessage(null);
    }
  }

  function removeQueuedItem(localId: string) {
    setQueue((prev) => {
      const target = prev.find((q) => q.localId === localId);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((q) => q.localId !== localId);
    });
  }

  function updateQueuedItem(localId: string, patch: Partial<QueuedFile>) {
    setQueue((prev) => prev.map((q) => (q.localId === localId ? { ...q, ...patch } : q)));
  }

  function toggleAlbumSelection(albumId: string) {
    setSelectedAlbumIds((prev) =>
      prev.includes(albumId) ? prev.filter((id) => id !== albumId) : [...prev, albumId]
    );
  }

  async function handleCreateAlbumInline(e: React.FormEvent) {
    e.preventDefault();
    if (!newAlbumTitle.trim()) return;
    setCreatingAlbum(true);
    try {
      const res = await fetch("/api/admin/albums", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newAlbumTitle.trim(),
          description: newAlbumDescription.trim(),
          event_date: newAlbumDate || null,
          category_id: selectedCategoryId || null,
          is_published: isPublished,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to create album");
      }
      const created: AlbumWithDetails = {
        ...json.album,
        category: categories.find((c) => c.id === json.album.category_id) ?? null,
        cover_media: null,
        media_count: 0,
        photo_count: 0,
        video_count: 0,
      };
      onAlbumCreated?.(created);
      setSelectedAlbumIds((prev) => [...prev, created.id]);
      setNewAlbumTitle("");
      setNewAlbumDescription("");
      setNewAlbumDate("");
      setShowNewAlbumForm(false);
    } catch (err) {
      setBannerMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Could not create album.",
      });
    } finally {
      setCreatingAlbum(false);
    }
  }

  async function uploadSingleItem(item: QueuedFile): Promise<MediaItemEnriched | null> {
    updateQueuedItem(item.localId, { status: "uploading", progress: 2, error: undefined });

    try {
      const storageMeta = await uploadMediaAssetToStorage(item.file, (pct) => {
        updateQueuedItem(item.localId, { progress: pct, status: "uploading" });
      });

      updateQueuedItem(item.localId, { status: "saving", progress: 100 });

      const res = await fetch("/api/admin/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: item.title.trim() || titleFromFileName(item.file.name),
          caption: item.caption.trim(),
          description: item.description.trim(),
          media_type: storageMeta.mediaType,
          mime_type: storageMeta.mimeType,
          file_name: item.file.name,
          file_size: item.file.size,
          storage_path: storageMeta.storagePath,
          public_url: storageMeta.publicUrl,
          thumbnail_path: storageMeta.thumbnailPath,
          thumbnail_url: storageMeta.thumbnailUrl,
          width: storageMeta.width,
          height: storageMeta.height,
          duration_seconds: storageMeta.durationSeconds,
          category_id: selectedCategoryId || null,
          tags: parseTagsInput(item.tagsInput),
          is_published: isPublished,
          visibility_status: visibilityStatus,
          assigned_section: selectedProjectId ? "projects" : assignedSection,
          assigned_entity_id: selectedProjectId || defaultAlbumId || null,
          album_ids: selectedAlbumIds,
          project_id: selectedProjectId || null,
          project_role: selectedProjectRole,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save media record.");
      }

      updateQueuedItem(item.localId, { status: "done", progress: 100 });

      const category = categories.find((c) => c.id === selectedCategoryId) ?? null;
      const linkedAlbums = albums
        .filter((a) => selectedAlbumIds.includes(a.id))
        .map((a) => ({ id: a.id, title: a.title, slug: a.slug }));
      const linkedProject = projects.find((p) => p.id === selectedProjectId);

      return {
        ...json.item,
        category,
        albums: linkedAlbums,
        projects: linkedProject
          ? [{ id: linkedProject.id, title: linkedProject.title, slug: linkedProject.slug, role: selectedProjectRole }]
          : [],
      } as MediaItemEnriched;
    } catch (err) {
      updateQueuedItem(item.localId, {
        status: "error",
        error: err instanceof Error ? err.message : "Upload failed.",
      });
      return null;
    }
  }

  async function handleUploadAll() {
    const pending = queue.filter((q) => q.status === "queued" || q.status === "error");
    if (pending.length === 0) return;

    setIsUploadingBatch(true);
    setBannerMessage(null);

    const uploadedItems: MediaItemEnriched[] = [];
    let failCount = 0;

    for (const item of pending) {
      const saved = await uploadSingleItem(item);
      if (saved) {
        uploadedItems.push(saved);
      } else {
        failCount += 1;
      }
    }

    setIsUploadingBatch(false);

    if (uploadedItems.length > 0) {
      onUploadComplete?.(uploadedItems);
    }

    if (failCount === 0 && uploadedItems.length > 0) {
      setBannerMessage({
        type: "success",
        text: `Successfully uploaded and saved ${uploadedItems.length} file${
          uploadedItems.length === 1 ? "" : "s"
        } to Supabase Storage & Database.${
          visibilityStatus === "published" && assignedSection !== "none"
            ? ` Published to ${assignedSection.replace(/_/g, " ")}.`
            : visibilityStatus === "published"
              ? " Visibility is Published, but section is Private — assign a section when ready to show publicly."
              : ` Saved as ${visibilityStatus} in Admin Media Library (hidden from public site).`
        }`,
      });
    } else if (failCount > 0) {
      setBannerMessage({
        type: "error",
        text: `${uploadedItems.length} uploaded, ${failCount} failed. Check item errors below to retry.`,
      });
    }
  }

  function clearCompleted() {
    setQueue((prev) => {
      prev
        .filter((q) => q.status === "done")
        .forEach((q) => {
          if (q.previewUrl) URL.revokeObjectURL(q.previewUrl);
        });
      return prev.filter((q) => q.status !== "done");
    });
  }

  const pendingCount = queue.filter((q) => q.status === "queued" || q.status === "error").length;
  const completedCount = queue.filter((q) => q.status === "done").length;

  return (
    <div className="rounded-2xl border border-[#e7e2d8] bg-white p-4 sm:p-6 shadow-xs space-y-5">
      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer rounded-2xl border-2 border-dashed transition flex flex-col items-center justify-center text-center ${
          compact ? "py-7 px-4" : "py-10 px-6"
        } ${
          dragging
            ? "border-indigo-500 bg-indigo-50/70"
            : "border-[#d8d1c4] bg-[#faf8f5]/70 hover:border-indigo-400 hover:bg-indigo-50/30"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*,.pdf,.md,.txt,.doc,.docx"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
          className="hidden"
        />
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600/10 text-indigo-600 mb-3">
          <UploadCloud className="w-6 h-6" />
        </div>
        <p className="text-sm sm:text-base font-semibold text-neutral-900">
          Drag & drop photos, videos, certificates, or project docs
        </p>
        <p className="mt-1 text-xs text-neutral-500 max-w-lg">
          Supports multiple selection · JPG, PNG, WebP, GIF, AVIF, MP4, WebM, MOV, PDF, Markdown, DOC/DOCX (up to 250 MB per file)
        </p>
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-4 py-1.5 text-xs font-semibold text-white">
          <ImagePlus className="w-3.5 h-3.5" /> Select Files
        </span>
      </div>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 space-y-1">
          <div className="flex items-center justify-between font-semibold">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" /> Some files were skipped
            </span>
            <button type="button" onClick={() => setValidationErrors([])}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {validationErrors.map((err, i) => (
            <p key={i}>• {err}</p>
          ))}
        </div>
      )}

      {/* Upload Batch Result Banner */}
      {bannerMessage && (
        <div
          className={`rounded-xl border p-3.5 text-xs sm:text-sm flex items-center justify-between gap-3 ${
            bannerMessage.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            {bannerMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            )}
            {bannerMessage.text}
          </span>
          <button type="button" onClick={() => setBannerMessage(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Batch Options (Category, Albums + Inline Create Album, Project Link, Visibility) */}
      <div className="rounded-xl border border-[#e7e2d8] bg-[#faf8f5] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Category
            </label>
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full rounded-xl border border-[#dfd9cd] bg-white px-3 py-2 text-sm text-neutral-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {projects.length > 0 && !defaultProjectId && (
            <>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Link to Project (Optional)
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd9cd] bg-white px-3 py-2 text-sm text-neutral-900 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">No project linked</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Project Media Role
                </label>
                <select
                  value={selectedProjectRole}
                  onChange={(e) => setSelectedProjectRole(e.target.value as ProjectMediaRole)}
                  disabled={!selectedProjectId}
                  className="w-full rounded-xl border border-[#dfd9cd] bg-white px-3 py-2 text-sm text-neutral-900 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
                >
                  {Object.entries(PROJECT_MEDIA_ROLE_META).map(([role, meta]) => (
                    <option key={role} value={role}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Destination Section
            </label>
            <select
              value={selectedProjectId ? "projects" : assignedSection}
              disabled={Boolean(selectedProjectId)}
              onChange={(e) => setAssignedSection(e.target.value as MediaSectionAssignment)}
              className="w-full rounded-xl border border-[#dfd9cd] bg-white px-3 py-2 text-sm text-neutral-900 focus:border-indigo-500 focus:outline-none disabled:bg-neutral-100"
            >
              {MEDIA_SECTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Visibility Status
            </label>
            <select
              value={visibilityStatus}
              onChange={(e) => setVisibilityStatus(e.target.value as MediaVisibilityStatus)}
              className="w-full rounded-xl border border-[#dfd9cd] bg-white px-3 py-2 text-sm text-neutral-900 focus:border-indigo-500 focus:outline-none"
            >
              {MEDIA_VISIBILITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                  {opt.value === "draft" ? " (Private default)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Album Picker + Create New Album While Uploading */}
        {!defaultAlbumId && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-neutral-700">
                Assign to Albums ({selectedAlbumIds.length} selected)
              </label>
              <button
                type="button"
                onClick={() => setShowNewAlbumForm((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                {showNewAlbumForm ? "Cancel new album" : "Create new album while uploading"}
              </button>
            </div>

            {showNewAlbumForm && (
              <form
                onSubmit={handleCreateAlbumInline}
                className="mb-3 rounded-xl border border-indigo-200 bg-white p-3.5 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newAlbumTitle}
                    onChange={(e) => setNewAlbumTitle(e.target.value)}
                    placeholder="Album title (e.g. Hackathons 2026)"
                    className="rounded-lg border border-[#dfd9cd] px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  <input
                    type="date"
                    value={newAlbumDate}
                    onChange={(e) => setNewAlbumDate(e.target.value)}
                    className="rounded-lg border border-[#dfd9cd] px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={newAlbumDescription}
                    onChange={(e) => setNewAlbumDescription(e.target.value)}
                    placeholder="Short album description..."
                    className="flex-1 rounded-lg border border-[#dfd9cd] px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={creatingAlbum}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {creatingAlbum ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    Create Album
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-wrap gap-2">
              {albums.length === 0 ? (
                <p className="text-xs text-neutral-500">
                  No albums yet — create one above to organize this upload!
                </p>
              ) : (
                albums.map((album) => {
                  const selected = selectedAlbumIds.includes(album.id);
                  return (
                    <button
                      key={album.id}
                      type="button"
                      onClick={() => toggleAlbumSelection(album.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition ${
                        selected
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-neutral-700 border-[#dfd9cd] hover:border-indigo-300"
                      }`}
                    >
                      {album.title}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Upload Queue with Live Previews, Caption/Description Editing & Progress */}
      {queue.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-neutral-900">
              Upload Queue ({queue.length} item{queue.length === 1 ? "" : "s"})
            </h3>
            <div className="flex items-center gap-2">
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={clearCompleted}
                  className="rounded-xl border border-[#dfd9cd] bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Clear completed ({completedCount})
                </button>
              )}
              <button
                type="button"
                onClick={handleUploadAll}
                disabled={isUploadingBatch || pendingCount === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition shadow-xs"
              >
                {isUploadingBatch ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Uploading...
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" /> Upload {pendingCount} File
                    {pendingCount === 1 ? "" : "s"}
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {queue.map((item) => (
              <div
                key={item.localId}
                className="rounded-xl border border-[#e7e2d8] bg-white p-3.5 flex flex-col sm:flex-row gap-4"
              >
                {/* Live Preview */}
                <div className="w-full sm:w-32 h-32 shrink-0 rounded-xl overflow-hidden bg-neutral-100 border border-[#e7e2d8] flex items-center justify-center relative">
                  {item.mediaType === "image" && item.previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : item.mediaType === "video" && item.previewUrl ? (
                    <video
                      src={item.previewUrl}
                      muted
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-neutral-500 p-2 text-center">
                      <FileText className="w-8 h-8 text-indigo-500 mb-1" />
                      <span className="text-[10px] font-mono-meta truncate max-w-full">
                        {item.file.name}
                      </span>
                    </div>
                  )}
                  <span className="absolute top-1.5 left-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-mono-meta text-white uppercase">
                    {item.mediaType === "video" ? (
                      <span className="inline-flex items-center gap-1">
                        <Film className="w-2.5 h-2.5" /> video
                      </span>
                    ) : (
                      item.mediaType
                    )}
                  </span>
                </div>

                {/* Metadata Fields + Progress */}
                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono-meta text-neutral-500 truncate">
                      {item.file.name} · {formatFileSize(item.file.size)}
                    </span>

                    <div className="flex items-center gap-2">
                      {item.status === "done" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded
                        </span>
                      )}
                      {item.status === "error" && (
                        <button
                          type="button"
                          onClick={() => uploadSingleItem(item)}
                          className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800 hover:bg-rose-200"
                        >
                          <RefreshCw className="w-3 h-3" /> Retry
                        </button>
                      )}
                      {item.status !== "uploading" && item.status !== "saving" && (
                        <button
                          type="button"
                          onClick={() => removeQueuedItem(item.localId)}
                          className="rounded-lg p-1 text-neutral-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Remove from queue"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={item.title}
                      disabled={item.status === "done" || item.status === "uploading"}
                      onChange={(e) => updateQueuedItem(item.localId, { title: e.target.value })}
                      placeholder="Title"
                      className="rounded-lg border border-[#dfd9cd] px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none disabled:bg-neutral-50"
                    />
                    <input
                      type="text"
                      value={item.caption}
                      disabled={item.status === "done" || item.status === "uploading"}
                      onChange={(e) => updateQueuedItem(item.localId, { caption: e.target.value })}
                      placeholder="Short caption (shown on hover & lightbox)"
                      className="rounded-lg border border-[#dfd9cd] px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none disabled:bg-neutral-50"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={item.description}
                      disabled={item.status === "done" || item.status === "uploading"}
                      onChange={(e) =>
                        updateQueuedItem(item.localId, { description: e.target.value })
                      }
                      placeholder="Detailed story or context..."
                      className="rounded-lg border border-[#dfd9cd] px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none disabled:bg-neutral-50"
                    />
                    <input
                      type="text"
                      value={item.tagsInput}
                      disabled={item.status === "done" || item.status === "uploading"}
                      onChange={(e) =>
                        updateQueuedItem(item.localId, { tagsInput: e.target.value })
                      }
                      placeholder="Tags (comma separated, e.g. hackathon, demo, award)"
                      className="rounded-lg border border-[#dfd9cd] px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none disabled:bg-neutral-50"
                    />
                  </div>

                  {/* Progress Bar */}
                  {(item.status === "uploading" ||
                    item.status === "saving" ||
                    item.status === "done") && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-mono-meta text-neutral-500">
                        <span>
                          {item.status === "uploading"
                            ? `Uploading to Supabase Storage... ${item.progress}%`
                            : item.status === "saving"
                              ? "Saving metadata to PostgreSQL..."
                              : "Complete"}
                        </span>
                        <span>{item.progress}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-200 ${
                            item.status === "done" ? "bg-emerald-500" : "bg-indigo-600"
                          }`}
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {item.error && (
                    <p className="text-xs font-medium text-rose-600">{item.error}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
