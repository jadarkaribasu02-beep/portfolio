"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Heart,
  ImagePlus,
  Loader2,
  Music2,
  Plus,
  Save,
  Search,
  Star,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  formatInterestRating,
  getInterestCategoryMeta,
  INTEREST_CATEGORY_OPTIONS,
} from "@/lib/interest-utils";
import { uploadMediaAssetToStorage } from "@/lib/storage-upload";
import type {
  InterestCategory,
  MediaItemEnriched,
  PersonalInterestItem,
  SpotifyPlaylistSettings,
} from "@/types/cms";

interface ThingsILoveManagerProps {
  initialSpotify: SpotifyPlaylistSettings | null;
  initialInterests: PersonalInterestItem[];
  mediaImages: MediaItemEnriched[];
  tablesReady: boolean;
  missingTables: string[];
  setupReason?: "env_missing" | "tables_missing" | null;
}

function getEffectiveCoverUrl(item: PersonalInterestItem): string | null {
  return item.cover_media?.public_url || item.cover_image_url || null;
}

export function ThingsILoveManager({
  initialSpotify,
  initialInterests,
  mediaImages,
  tablesReady,
  missingTables,
  setupReason,
}: ThingsILoveManagerProps) {
  const [images, setImages] = useState<MediaItemEnriched[]>(mediaImages);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // --- Spotify Playlist ("Blur") state ---
  const [spotifyTitle, setSpotifyTitle] = useState(initialSpotify?.title ?? "Blur");
  const [spotifySubtitle, setSpotifySubtitle] = useState(
    initialSpotify?.subtitle ?? "A collection of my favourite sounds."
  );
  const [spotifyUrl, setSpotifyUrl] = useState(initialSpotify?.playlist_url ?? "");
  const [spotifyArtworkMediaId, setSpotifyArtworkMediaId] = useState<string | null>(
    initialSpotify?.artwork_media_id ?? null
  );
  const [spotifyArtworkUrl, setSpotifyArtworkUrl] = useState(
    initialSpotify?.artwork_url ?? ""
  );
  const [spotifyPublished, setSpotifyPublished] = useState(
    initialSpotify?.is_published ?? true
  );
  const [savingSpotify, setSavingSpotify] = useState(false);
  const [uploadingSpotifyArt, setUploadingSpotifyArt] = useState(false);
  const spotifyFileRef = useRef<HTMLInputElement | null>(null);

  // --- Personal Interests state ---
  const [interests, setInterests] = useState<PersonalInterestItem[]>(initialInterests);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<"all" | InterestCategory>("all");
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PersonalInterestItem | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<InterestCategory>("anime");
  const [description, setDescription] = useState("");
  const [coverMediaId, setCoverMediaId] = useState<string | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [ratingInput, setRatingInput] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);
  const [savingItem, setSavingItem] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverFileRef = useRef<HTMLInputElement | null>(null);

  const selectedSpotifyMedia = useMemo(
    () => images.find((img) => img.id === spotifyArtworkMediaId) ?? null,
    [images, spotifyArtworkMediaId]
  );

  const effectiveSpotifyArt =
    selectedSpotifyMedia?.public_url ||
    initialSpotify?.artwork_media?.public_url ||
    spotifyArtworkUrl ||
    null;

  const selectedCoverMedia = useMemo(
    () => images.find((img) => img.id === coverMediaId) ?? null,
    [images, coverMediaId]
  );

  const effectiveModalCover =
    selectedCoverMedia?.public_url || coverImageUrl || null;

  const filteredInterests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return interests.filter((item) => {
      if (filterCategory !== "all" && item.category !== filterCategory) return false;
      if (q) {
        const hay = `${item.title} ${item.description} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [interests, search, filterCategory]);

  /** Uploads an image straight into Supabase Storage (`portfolio-media`) and registers it in `media_items`. */
  async function uploadImageToMediaLibrary(file: File): Promise<MediaItemEnriched> {
    if (!file.type.startsWith("image/")) {
      throw new Error("Please choose an image file (JPG, PNG, WebP, GIF, or AVIF).");
    }

    const uploaded = await uploadMediaAssetToStorage(file);
    const baseTitle = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || "Interest artwork";

    const res = await fetch("/api/admin/media", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: baseTitle,
        caption: "Artwork uploaded via Things I Love CMS",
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
        is_published: true,
        visibility_status: "published",
        assigned_section: "things_i_love",
        is_featured: false,
      }),
    });

    const json = (await res.json()) as { item?: MediaItemEnriched; error?: string };
    if (!res.ok || !json.item) {
      throw new Error(json.error ?? "Uploaded to storage, but failed to register media record.");
    }

    const enriched: MediaItemEnriched = {
      ...json.item,
      category: json.item.category ?? null,
      albums: json.item.albums ?? [],
      projects: json.item.projects ?? [],
    };
    setImages((prev) => [enriched, ...prev]);
    return enriched;
  }

  async function handleSpotifyArtworkFile(file: File) {
    setUploadingSpotifyArt(true);
    setFeedback(null);
    try {
      const saved = await uploadImageToMediaLibrary(file);
      setSpotifyArtworkMediaId(saved.id);
      setSpotifyArtworkUrl("");
      setFeedback({
        type: "success",
        text: "Playlist artwork uploaded. Click Save Spotify Settings to publish it.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Artwork upload failed.",
      });
    } finally {
      setUploadingSpotifyArt(false);
    }
  }

  async function handleSaveSpotify(e: React.FormEvent) {
    e.preventDefault();
    setSavingSpotify(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/spotify", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: spotifyTitle.trim() || "Blur",
          subtitle: spotifySubtitle.trim(),
          playlist_url: spotifyUrl.trim(),
          artwork_media_id: spotifyArtworkMediaId,
          artwork_url: spotifyArtworkUrl.trim(),
          is_published: spotifyPublished,
        }),
      });
      const json = (await res.json()) as { settings?: SpotifyPlaylistSettings; error?: string };
      if (!res.ok || !json.settings) {
        throw new Error(json.error ?? "Failed to save Spotify playlist settings.");
      }
      setSpotifyTitle(json.settings.title);
      setSpotifySubtitle(json.settings.subtitle);
      setSpotifyUrl(json.settings.playlist_url);
      setSpotifyArtworkMediaId(json.settings.artwork_media_id);
      setSpotifyArtworkUrl(json.settings.artwork_url);
      setSpotifyPublished(json.settings.is_published);
      setFeedback({
        type: "success",
        text: "Spotify playlist widget saved and updated on your public portfolio.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save Spotify playlist settings.",
      });
    } finally {
      setSavingSpotify(false);
    }
  }

  function openCreateModal() {
    setEditingItem(null);
    setTitle("");
    setCategory(filterCategory === "all" ? "anime" : filterCategory);
    setDescription("");
    setCoverMediaId(null);
    setCoverImageUrl("");
    setExternalUrl("");
    setRatingInput("");
    setSortOrder(interests.length + 1);
    setIsPublished(true);
    setModalOpen(true);
  }

  function openEditModal(item: PersonalInterestItem) {
    setEditingItem(item);
    setTitle(item.title);
    setCategory(item.category);
    setDescription(item.description);
    setCoverMediaId(item.cover_media_id);
    setCoverImageUrl(item.cover_image_url);
    setExternalUrl(item.external_url);
    setRatingInput(item.rating !== null && item.rating !== undefined ? String(item.rating) : "");
    setSortOrder(item.sort_order);
    setIsPublished(item.is_published);
    setModalOpen(true);
  }

  async function handleModalCoverFile(file: File) {
    setUploadingCover(true);
    setFeedback(null);
    try {
      const saved = await uploadImageToMediaLibrary(file);
      setCoverMediaId(saved.id);
      setCoverImageUrl("");
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Cover image upload failed.",
      });
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSaveInterest(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSavingItem(true);
    setFeedback(null);
    try {
      const payload = {
        title: title.trim(),
        category,
        description: description.trim(),
        cover_media_id: coverMediaId,
        cover_image_url: coverImageUrl.trim(),
        external_url: externalUrl.trim(),
        rating: ratingInput.trim() === "" ? null : Number(ratingInput),
        sort_order: sortOrder,
        is_published: isPublished,
      };
      const endpoint = editingItem
        ? `/api/admin/interests/${editingItem.id}`
        : "/api/admin/interests";
      const res = await fetch(endpoint, {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { interest?: PersonalInterestItem; error?: string };
      if (!res.ok || !json.interest) {
        throw new Error(json.error ?? "Failed to save interest item.");
      }

      const linkedMedia = images.find((img) => img.id === json.interest?.cover_media_id) ?? null;
      const enriched: PersonalInterestItem = {
        ...json.interest,
        cover_media: linkedMedia,
      };

      if (editingItem) {
        setInterests((prev) => prev.map((it) => (it.id === editingItem.id ? enriched : it)));
      } else {
        setInterests((prev) => [...prev, enriched]);
      }
      setModalOpen(false);
      setFeedback({
        type: "success",
        text: `Saved "${enriched.title}" to Things I Love.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save interest item.",
      });
    } finally {
      setSavingItem(false);
    }
  }

  async function handleDeleteInterest(item: PersonalInterestItem) {
    if (!window.confirm(`Delete "${item.title}" from Things I Love?`)) return;
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/interests/${item.id}`, { method: "DELETE" });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Delete failed.");
      setInterests((prev) => prev.filter((it) => it.id !== item.id));
      setFeedback({ type: "success", text: `Deleted "${item.title}".` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete interest item.",
      });
    }
  }

  async function toggleInterestPublished(item: PersonalInterestItem) {
    const nextVal = !item.is_published;
    setInterests((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, is_published: nextVal } : it))
    );
    const res = await fetch(`/api/admin/interests/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: nextVal }),
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      setInterests((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, is_published: item.is_published } : it))
      );
      setFeedback({
        type: "error",
        text: json.error ?? "Failed to update visibility.",
      });
    }
  }

  async function handleMoveInterest(visibleIndex: number, delta: -1 | 1) {
    if (search.trim() || filterCategory !== "all") return;
    const neighborIndex = visibleIndex + delta;
    const current = filteredInterests[visibleIndex];
    const neighbor = filteredInterests[neighborIndex];
    if (!current || !neighbor) return;

    const previous = interests;
    const next = [...interests];
    const idxA = next.findIndex((it) => it.id === current.id);
    const idxB = next.findIndex((it) => it.id === neighbor.id);
    if (idxA === -1 || idxB === -1) return;

    [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
    const reindexed = next.map((it, sortIdx) => ({ ...it, sort_order: sortIdx }));

    setReorderingId(current.id);
    setInterests(reindexed);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/interests/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: reindexed.map((it) => it.id) }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to update display order.");
      }
      setFeedback({ type: "success", text: "Display order updated on public portfolio." });
    } catch (err) {
      setInterests(previous);
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to reorder items.",
      });
    } finally {
      setReorderingId(null);
    }
  }

  const reorderLocked = Boolean(search.trim()) || filterCategory !== "all" || reorderingId !== null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900">
            Things I Love Management
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Curate your Spotify playlist widget, anime recommendations, movies, games, books, and personal favourites — published automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 shadow-xs shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Interest
        </button>
      </div>

      {!tablesReady && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950 space-y-1">
          <p className="font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            {setupReason === "env_missing"
              ? "Supabase Connection Required"
              : "Database Migration Required"}
          </p>
          {setupReason === "env_missing" ? (
            <p>
              Set your real{" "}
              <code className="font-mono-meta bg-white/80 px-1.5 py-0.5 rounded">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              and{" "}
              <code className="font-mono-meta bg-white/80 px-1.5 py-0.5 rounded">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              in{" "}
              <code className="font-mono-meta bg-white/80 px-1.5 py-0.5 rounded">.env.local</code>{" "}
              and restart the server.
            </p>
          ) : (
            <p>
              Run{" "}
              <code className="font-mono-meta bg-white/80 px-1.5 py-0.5 rounded">
                supabase/migrations/003_things_i_love.sql
              </code>{" "}
              in your Supabase SQL Editor to activate persistent storage for:{" "}
              <span className="font-mono-meta">{missingTables.join(", ")}</span>.
            </p>
          )}
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Spotify Playlist Settings Card */}
      <form
        onSubmit={handleSaveSpotify}
        className="rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efeae0] pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700">
              <Music2 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">
                Spotify Playlist Widget
              </h2>
              <p className="text-xs text-neutral-500">
                Configure your playlist collectible card. Add your real Spotify URL when ready — no iframe or fake links are used.
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSpotify}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {savingSpotify ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Spotify Settings
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Artwork Preview & Upload */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center gap-4">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#e7e2d8] bg-[#faf8f5] flex items-center justify-center">
                {effectiveSpotifyArt ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={effectiveSpotifyArt}
                    alt="Playlist artwork preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Music2 className="w-7 h-7 text-emerald-600/60" />
                )}
              </div>

              <div className="space-y-2 min-w-0 flex-1">
                <input
                  ref={spotifyFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleSpotifyArtworkFile(file);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingSpotifyArt}
                  onClick={() => spotifyFileRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3 py-2 text-xs font-semibold text-neutral-800 hover:border-emerald-400 disabled:opacity-60"
                >
                  {uploadingSpotifyArt ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5 text-emerald-700" />
                  )}
                  Upload Artwork
                </button>
                {(spotifyArtworkMediaId || spotifyArtworkUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSpotifyArtworkMediaId(null);
                      setSpotifyArtworkUrl("");
                    }}
                    className="text-[11px] font-medium text-rose-600 hover:underline"
                  >
                    Remove artwork
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                Or choose from Media Library
              </label>
              <select
                value={spotifyArtworkMediaId ?? ""}
                onChange={(e) => {
                  setSpotifyArtworkMediaId(e.target.value || null);
                  if (e.target.value) setSpotifyArtworkUrl("");
                }}
                className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-xs bg-white"
              >
                <option value="">None selected</option>
                {images.map((img) => (
                  <option key={img.id} value={img.id}>
                    {img.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Playlist Metadata */}
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Playlist Title
                </label>
                <input
                  type="text"
                  required
                  value={spotifyTitle}
                  onChange={(e) => setSpotifyTitle(e.target.value)}
                  placeholder="Blur"
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Subtitle
                </label>
                <input
                  type="text"
                  value={spotifySubtitle}
                  onChange={(e) => setSpotifySubtitle(e.target.value)}
                  placeholder="A collection of my favourite sounds."
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Spotify Playlist URL
              </label>
              <input
                type="url"
                value={spotifyUrl}
                onChange={(e) => setSpotifyUrl(e.target.value)}
                placeholder="https://open.spotify.com/playlist/..."
                className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                  Optional direct artwork URL
                </label>
                <input
                  type="url"
                  value={spotifyArtworkUrl}
                  onChange={(e) => {
                    setSpotifyArtworkUrl(e.target.value);
                    if (e.target.value.trim()) setSpotifyArtworkMediaId(null);
                  }}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-1.5 text-xs"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={spotifyPublished}
                  onChange={(e) => setSpotifyPublished(e.target.checked)}
                  className="rounded border-neutral-300 text-emerald-700"
                />
                Show Spotify widget on public portfolio
              </label>
            </div>
          </div>
        </div>
      </form>

      {/* Personal Interests Collection */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilterCategory("all")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                filterCategory === "all"
                  ? "bg-emerald-700 text-white border-emerald-700"
                  : "bg-white text-neutral-700 border-[#e7e2d8] hover:border-emerald-300"
              }`}
            >
              All ({interests.length})
            </button>
            {INTEREST_CATEGORY_OPTIONS.map((opt) => {
              const count = interests.filter((i) => i.category === opt.value).length;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilterCategory(opt.value)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium border transition ${
                    filterCategory === opt.value
                      ? "bg-emerald-700 text-white border-emerald-700"
                      : "bg-white text-neutral-700 border-[#e7e2d8] hover:border-emerald-300"
                  }`}
                >
                  {opt.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search interests..."
              className="w-full rounded-xl border border-[#dfd9cd] bg-white pl-9 pr-3 py-1.5 text-xs sm:text-sm"
            />
          </div>
        </div>

        {filteredInterests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#dfd9cd] bg-white p-10 text-center space-y-2">
            <Heart className="w-7 h-7 text-emerald-600/70 mx-auto" />
            <p className="text-sm font-semibold text-neutral-900">
              {interests.length === 0
                ? "No personal interests added yet"
                : "No items match this filter"}
            </p>
            <p className="text-xs text-neutral-500 max-w-md mx-auto">
              Add your favourite anime, movies, series, games, books, or music recommendations — they publish automatically to Things I Love.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredInterests.map((item, visibleIdx) => {
              const meta = getInterestCategoryMeta(item.category);
              const coverUrl = getEffectiveCoverUrl(item);
              const ratingLabel = formatInterestRating(item.rating);

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#e7e2d8] bg-white overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/10] bg-[#f4f0e8] relative overflow-hidden">
                      {coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={coverUrl}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-neutral-400">
                          <ImagePlus className="w-7 h-7" />
                        </div>
                      )}
                      <span
                        className={`absolute top-2.5 left-2.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-xs ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleInterestPublished(item)}
                        className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          item.is_published
                            ? "bg-emerald-600 text-white"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {item.is_published ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3" />
                        )}
                        {item.is_published ? "Live" : "Hidden"}
                      </button>
                    </div>

                    <div className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-neutral-900 line-clamp-1">
                          {item.title}
                        </h3>
                        {ratingLabel && (
                          <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />
                            {ratingLabel}
                          </span>
                        )}
                      </div>
                      {item.description && (
                        <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                      {item.external_url && (
                        <a
                          href={item.external_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline"
                        >
                          External link <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="px-4 py-2.5 border-t border-[#efeae0] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={reorderLocked || visibleIdx === 0}
                        onClick={() => handleMoveInterest(visibleIdx, -1)}
                        title={
                          filterCategory !== "all" || search.trim()
                            ? "Show All and clear search to reorder"
                            : "Move earlier"
                        }
                        aria-label={`Move ${item.title} earlier`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e7e2d8] text-neutral-600 hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-35 disabled:pointer-events-none"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={reorderLocked || visibleIdx === filteredInterests.length - 1}
                        onClick={() => handleMoveInterest(visibleIdx, 1)}
                        title={
                          filterCategory !== "all" || search.trim()
                            ? "Show All and clear search to reorder"
                            : "Move later"
                        }
                        aria-label={`Move ${item.title} later`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e7e2d8] text-neutral-600 hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-35 disabled:pointer-events-none"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteInterest(item)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Interest Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#e7e2d8] bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#efeae0] pb-3">
              <h2 className="text-lg font-semibold text-neutral-900">
                {editingItem ? "Edit Interest" : "Add Personal Interest"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveInterest} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Attack on Titan"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as InterestCategory)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm bg-white"
                  >
                    {INTEREST_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Why you love it or a short personal note..."
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              {/* Cover Image Upload / Picker */}
              <div className="rounded-xl border border-[#e7e2d8] bg-[#faf8f5] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-700">Cover Image</span>
                  {(coverMediaId || coverImageUrl) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCoverMediaId(null);
                        setCoverImageUrl("");
                      }}
                      className="text-[11px] font-medium text-rose-600 hover:underline"
                    >
                      Clear cover
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 shrink-0 rounded-xl overflow-hidden border border-[#e7e2d8] bg-white flex items-center justify-center">
                    {effectiveModalCover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={effectiveModalCover}
                        alt="Cover preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="w-5 h-5 text-neutral-400" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      ref={coverFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleModalCoverFile(file);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingCover}
                      onClick={() => coverFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd9cd] bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:border-emerald-400 disabled:opacity-60"
                    >
                      {uploadingCover ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="w-3.5 h-3.5 text-emerald-700" />
                      )}
                      Upload to Supabase Storage
                    </button>
                    <select
                      value={coverMediaId ?? ""}
                      onChange={(e) => {
                        setCoverMediaId(e.target.value || null);
                        if (e.target.value) setCoverImageUrl("");
                      }}
                      className="w-full rounded-lg border border-[#dfd9cd] bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="">Or pick from Media Library</option>
                      {images.map((img) => (
                        <option key={img.id} value={img.id}>
                          {img.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <input
                  type="url"
                  value={coverImageUrl}
                  onChange={(e) => {
                    setCoverImageUrl(e.target.value);
                    if (e.target.value.trim()) setCoverMediaId(null);
                  }}
                  placeholder="Or paste cover image URL (https://...)"
                  className="w-full rounded-lg border border-[#dfd9cd] bg-white px-3 py-1.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    External URL (optional)
                  </label>
                  <input
                    type="url"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Rating / 10 (optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="0.5"
                    value={ratingInput}
                    onChange={(e) => setRatingInput(e.target.value)}
                    placeholder="9.0"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-semibold text-neutral-700">
                    Order
                    <input
                      type="number"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                      className="ml-2 w-20 rounded-lg border border-[#dfd9cd] px-2 py-1 text-xs"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPublished}
                      onChange={(e) => setIsPublished(e.target.checked)}
                    />
                    Visible on public portfolio
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-[#dfd9cd] px-4 py-2 text-xs font-semibold text-neutral-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingItem}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {savingItem ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    {editingItem ? "Save Changes" : "Add Interest"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
