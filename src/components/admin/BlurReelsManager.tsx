"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unplug,
  X,
} from "lucide-react";
import { InstagramIcon } from "@/components/InstagramIcon";
import { isSafeImageUrl, MAX_BLUR_SELECTED_REELS } from "@/lib/blur-utils";
import type { BlurReel, InstagramConnectionSummary } from "@/types/cms";

interface BlurReelsManagerProps {
  initialReels: BlurReel[];
  initialConnection: InstagramConnectionSummary;
  tablesReady: boolean;
  missingTables: string[];
  setupReason?: "env_missing" | "tables_missing" | null;
  oauthNotice?: { type: "success" | "error"; text: string } | null;
}

export function BlurReelsManager({
  initialReels,
  initialConnection,
  tablesReady,
  missingTables,
  setupReason,
  oauthNotice,
}: BlurReelsManagerProps) {
  const [reels, setReels] = useState<BlurReel[]>(initialReels);
  const [connection, setConnection] = useState<InstagramConnectionSummary>(initialConnection);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    oauthNotice ?? null
  );

  const [syncing, setSyncing] = useState<"latest" | "load_more" | "full" | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "selected" | "unselected" | "api" | "manual">("all");

  // Manual / Edit Reel modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReel, setEditingReel] = useState<BlurReel | null>(null);
  const [reelUrl, setReelUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [selectOnSave, setSelectOnSave] = useState(true);
  const [publishOnSave, setPublishOnSave] = useState(true);
  const [savingReel, setSavingReel] = useState(false);

  const selectedReels = useMemo(
    () =>
      reels
        .filter((r) => r.is_selected)
        .sort((a, b) => a.display_order - b.display_order || b.created_at.localeCompare(a.created_at)),
    [reels]
  );

  const publishedCount = useMemo(
    () => selectedReels.filter((r) => r.is_published).length,
    [selectedReels]
  );

  const filteredReels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reels.filter((r) => {
      if (filter === "selected" && !r.is_selected) return false;
      if (filter === "unselected" && r.is_selected) return false;
      if (filter === "api" && r.source !== "instagram_api") return false;
      if (filter === "manual" && r.source !== "manual") return false;
      if (q) {
        const hay = `${r.caption} ${r.reel_url}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reels, filter, search]);

  async function refreshStatusAndReels() {
    const [statusRes, reelsRes] = await Promise.all([
      fetch("/api/admin/blur/status"),
      fetch("/api/admin/blur/reels"),
    ]);
    if (statusRes.ok) {
      const statusJson = (await statusRes.json()) as { connection?: InstagramConnectionSummary };
      if (statusJson.connection) setConnection(statusJson.connection);
    }
    if (reelsRes.ok) {
      const reelsJson = (await reelsRes.json()) as { reels?: BlurReel[] };
      if (reelsJson.reels) setReels(reelsJson.reels);
    }
  }

  async function handleSync(mode: "latest" | "load_more" | "full") {
    setSyncing(mode);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/blur/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const json = (await res.json()) as {
        fetched?: number;
        upserted?: number;
        hasMore?: boolean;
        refreshedToken?: boolean;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error ?? "Instagram sync failed.");
      await refreshStatusAndReels();
      setFeedback({
        type: "success",
        text: `Synced ${json.fetched ?? 0} Reel${json.fetched === 1 ? "" : "s"} from Instagram${
          json.refreshedToken ? " (token refreshed automatically)" : ""
        }. Existing selected Reels remain untouched.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to sync Reels.",
      });
    } finally {
      setSyncing(null);
    }
  }

  async function handleDisconnect() {
    if (!window.confirm("Disconnect your Instagram account token? Saved Reels metadata will be kept.")) {
      return;
    }
    setDisconnecting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/blur/connection", { method: "DELETE" });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to disconnect.");
      await refreshStatusAndReels();
      setFeedback({ type: "success", text: "Instagram account disconnected." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Disconnect failed.",
      });
    } finally {
      setDisconnecting(false);
    }
  }

  function openAddManualModal() {
    setEditingReel(null);
    setReelUrl("");
    setThumbnailUrl("");
    setCaption("");
    const underCap = selectedReels.length < MAX_BLUR_SELECTED_REELS;
    setSelectOnSave(underCap);
    setPublishOnSave(underCap);
    setModalOpen(true);
  }

  function openEditModal(reel: BlurReel) {
    setEditingReel(reel);
    setReelUrl(reel.reel_url);
    setThumbnailUrl(reel.thumbnail_url);
    setCaption(reel.caption);
    setSelectOnSave(reel.is_selected);
    setPublishOnSave(reel.is_published);
    setModalOpen(true);
  }

  async function handleSaveReelModal(e: React.FormEvent) {
    e.preventDefault();
    setSavingReel(true);
    setFeedback(null);
    try {
      const url = editingReel
        ? `/api/admin/blur/reels/${editingReel.id}`
        : "/api/admin/blur/reels";
      const res = await fetch(url, {
        method: editingReel ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reel_url: reelUrl.trim(),
          thumbnail_url: thumbnailUrl.trim(),
          caption: caption.trim(),
          is_selected: selectOnSave,
          is_published: selectOnSave ? publishOnSave : false,
          display_order: editingReel ? editingReel.display_order : selectedReels.length,
        }),
      });
      const json = (await res.json()) as { reel?: BlurReel; error?: string };
      if (!res.ok || !json.reel) {
        throw new Error(json.error ?? "Failed to save Reel.");
      }

      if (editingReel) {
        setReels((prev) => prev.map((r) => (r.id === editingReel.id ? json.reel! : r)));
      } else {
        setReels((prev) => [json.reel!, ...prev]);
      }
      setModalOpen(false);
      setFeedback({
        type: "success",
        text: editingReel ? "Reel updated." : "Manual Reel saved to Blur.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save Reel.",
      });
    } finally {
      setSavingReel(false);
    }
  }

  async function toggleSelect(reel: BlurReel) {
    const nextSelected = !reel.is_selected;
    if (nextSelected && selectedReels.length >= MAX_BLUR_SELECTED_REELS) {
      setFeedback({
        type: "error",
        text: `Maximum of ${MAX_BLUR_SELECTED_REELS} selected Reels reached. Deselect one before selecting another.`,
      });
      return;
    }

    setFeedback(null);
    const prevReels = reels;
    setReels((prev) =>
      prev.map((r) =>
        r.id === reel.id
          ? {
              ...r,
              is_selected: nextSelected,
              is_published: nextSelected ? true : false,
              display_order: nextSelected ? selectedReels.length : r.display_order,
            }
          : r
      )
    );

    const res = await fetch(`/api/admin/blur/reels/${reel.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        is_selected: nextSelected,
        is_published: nextSelected ? true : false,
        display_order: nextSelected ? selectedReels.length : reel.display_order,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { reel?: BlurReel; error?: string };
    if (!res.ok) {
      setReels(prevReels);
      setFeedback({ type: "error", text: json.error ?? "Failed to update selection." });
      return;
    }
    if (json.reel) {
      setReels((prev) => prev.map((r) => (r.id === reel.id ? json.reel! : r)));
    }
  }

  async function togglePublish(reel: BlurReel) {
    const nextPub = !reel.is_published;
    const prevReels = reels;
    setReels((prev) =>
      prev.map((r) => (r.id === reel.id ? { ...r, is_published: nextPub } : r))
    );
    const res = await fetch(`/api/admin/blur/reels/${reel.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: nextPub }),
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      setReels(prevReels);
      setFeedback({ type: "error", text: json.error ?? "Failed to update visibility." });
    }
  }

  async function handleReorderSelected(index: number, delta: -1 | 1) {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= selectedReels.length) return;

    const reordered = [...selectedReels];
    [reordered[index], reordered[targetIdx]] = [reordered[targetIdx], reordered[index]];
    const orderedIds = reordered.map((r) => r.id);
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));

    const prevReels = reels;
    setReorderingId(selectedReels[index].id);
    setReels((prev) =>
      prev.map((r) =>
        orderMap.has(r.id) ? { ...r, display_order: orderMap.get(r.id)! } : r
      )
    );
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/blur/reels/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to reorder Reels.");
      setFeedback({ type: "success", text: "Blur Reel display order saved." });
    } catch (err) {
      setReels(prevReels);
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save order.",
      });
    } finally {
      setReorderingId(null);
    }
  }

  async function handleDeleteReel(reel: BlurReel) {
    if (!window.confirm("Remove this Reel metadata from Blur? (Your Instagram post is never affected.)")) {
      return;
    }
    const res = await fetch(`/api/admin/blur/reels/${reel.id}`, { method: "DELETE" });
    if (res.ok) {
      setReels((prev) => prev.filter((r) => r.id !== reel.id));
      setFeedback({ type: "success", text: "Reel metadata deleted." });
    } else {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      setFeedback({ type: "error", text: json.error ?? "Delete failed." });
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900 flex items-center gap-2.5">
            <InstagramIcon className="h-6 w-6 text-emerald-700" />
            Blur — Instagram Reels
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Curate up to {MAX_BLUR_SELECTED_REELS} Instagram Reels for the public Blur section. Metadata only — zero video files are stored in Supabase Storage.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddManualModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 shadow-xs shrink-0"
        >
          <Plus className="h-4 w-4" /> Add Reel Manually
        </button>
      </div>

      {/* Migration Alert */}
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
              values in <code className="font-mono-meta bg-white/80 px-1.5 py-0.5 rounded">.env.local</code>{" "}
              and restart the server.
            </p>
          ) : (
            <p>
              Run{" "}
              <code className="font-mono-meta bg-white/80 px-1.5 py-0.5 rounded">
                supabase/migrations/004_blur_reels_and_media_sections.sql
              </code>{" "}
              in your Supabase SQL Editor to enable{" "}
              <span className="font-mono-meta">{missingTables.join(", ")}</span> and section-scoped Gallery controls.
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

      {/* Instagram Official API Connection Card */}
      <div className="rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-semibold text-neutral-900">
                Meta Instagram API Connection
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  connection.connected
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-neutral-100 text-neutral-600"
                }`}
              >
                {connection.connected ? "Connected" : "Not connected"}
              </span>
            </div>
            <p className="text-xs text-neutral-500">
              Uses official Meta Instagram API with Instagram Login (`graph.instagram.com`) for Creator &amp; Business accounts. Tokens remain encrypted server-side only.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {connection.oauth_configured ? (
              <a
                href="/api/admin/blur/oauth/start"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd9cd] bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:border-emerald-400"
              >
                <InstagramIcon className="h-3.5 w-3.5" />
                {connection.connected ? "Reconnect Instagram" : "Connect Instagram"}
              </a>
            ) : null}

            {connection.connected && (
              <>
                <button
                  type="button"
                  disabled={syncing !== null}
                  onClick={() => handleSync("latest")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {syncing === "latest" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Sync Latest
                </button>
                {connection.has_more_pages && (
                  <button
                    type="button"
                    disabled={syncing !== null}
                    onClick={() => handleSync("load_more")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
                  >
                    {syncing === "load_more" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    Load Older Reels
                  </button>
                )}
                <button
                  type="button"
                  disabled={disconnecting}
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                >
                  <Unplug className="h-3.5 w-3.5" /> Disconnect
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-[#faf8f5] border border-[#ece7dc] p-3">
            <p className="text-neutral-500">Account</p>
            <p className="font-semibold text-neutral-900 mt-0.5 truncate">
              {connection.ig_username ? `@${connection.ig_username}` : "—"}
              {connection.account_type ? ` (${connection.account_type})` : ""}
            </p>
          </div>
          <div className="rounded-xl bg-[#faf8f5] border border-[#ece7dc] p-3">
            <p className="text-neutral-500">Selected for Blur</p>
            <p className="font-semibold text-neutral-900 mt-0.5">
              {selectedReels.length} / {MAX_BLUR_SELECTED_REELS} ({publishedCount} live)
            </p>
          </div>
          <div className="rounded-xl bg-[#faf8f5] border border-[#ece7dc] p-3">
            <p className="text-neutral-500">Last Sync</p>
            <p className="font-semibold text-neutral-900 mt-0.5">
              {connection.last_synced_at
                ? new Date(connection.last_synced_at).toLocaleString()
                : "Never synced"}
            </p>
          </div>
          <div className="rounded-xl bg-[#faf8f5] border border-[#ece7dc] p-3">
            <p className="text-neutral-500">Token Expires</p>
            <p className="font-semibold text-neutral-900 mt-0.5">
              {connection.token_expires_at
                ? new Date(connection.token_expires_at).toLocaleDateString()
                : connection.direct_token_configured
                  ? "Managed via env"
                  : "—"}
            </p>
          </div>
        </div>

        {connection.last_sync_error && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            Last sync error: {connection.last_sync_error}
          </p>
        )}

        {!connection.oauth_configured && !connection.direct_token_configured && (
          <div className="rounded-xl border border-[#e7e2d8] bg-[#faf8f5] p-3.5 text-xs text-neutral-700 space-y-1.5">
            <p className="font-semibold text-neutral-900">
              Official API not configured yet — manual Reel fallback is ready above
            </p>
            <p>
              To enable automatic sync, set{" "}
              <code className="font-mono-meta bg-white px-1 py-0.5 rounded">INSTAGRAM_APP_ID</code>,{" "}
              <code className="font-mono-meta bg-white px-1 py-0.5 rounded">INSTAGRAM_APP_SECRET</code>,{" "}
              <code className="font-mono-meta bg-white px-1 py-0.5 rounded">INSTAGRAM_REDIRECT_URI</code>{" "}
              (<span className="font-mono-meta">{connection.redirect_uri}</span>),{" "}
              <code className="font-mono-meta bg-white px-1 py-0.5 rounded">INSTAGRAM_TOKEN_ENCRYPTION_KEY</code>, and{" "}
              <code className="font-mono-meta bg-white px-1 py-0.5 rounded">CRON_SECRET</code> in your server environment.
            </p>
          </div>
        )}
      </div>

      {/* Selected Reels Order & Visibility Panel */}
      <div className="rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">
              Selected Public Reels ({selectedReels.length} / {MAX_BLUR_SELECTED_REELS})
            </h2>
            <p className="text-xs text-neutral-500">
              Reorder or hide Reels shown publicly in the Blur section. New Instagram posts never displace your selection.
            </p>
          </div>
        </div>

        {selectedReels.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#dfd9cd] bg-[#faf8f5] p-6 text-center text-xs text-neutral-600">
            No Reels selected yet. Choose up to {MAX_BLUR_SELECTED_REELS} from fetched Instagram Reels below, or add one manually.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {selectedReels.map((reel, idx) => (
              <div
                key={reel.id}
                className="flex gap-3 rounded-xl border border-[#e7e2d8] bg-[#faf8f5] p-3"
              >
                <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-neutral-200 flex items-center justify-center">
                  {reel.thumbnail_url && isSafeImageUrl(reel.thumbnail_url) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={reel.thumbnail_url}
                      alt={reel.caption || "Reel"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <InstagramIcon className="h-4 w-4 text-neutral-500" />
                  )}
                </div>

                <div className="min-w-0 flex-1 flex flex-col justify-between gap-1.5">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono-meta text-neutral-500">
                        #{idx + 1} · {reel.source === "manual" ? "Manual" : "API"}
                      </span>
                      <button
                        type="button"
                        onClick={() => togglePublish(reel)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          reel.is_published
                            ? "bg-emerald-600 text-white"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {reel.is_published ? <Eye className="h-2.5 w-2.5" /> : <EyeOff className="h-2.5 w-2.5" />}
                        {reel.is_published ? "Live" : "Hidden"}
                      </button>
                    </div>
                    <p className="text-xs font-medium text-neutral-900 line-clamp-2 mt-0.5">
                      {reel.caption || reel.reel_url}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0 || reorderingId !== null}
                        onClick={() => handleReorderSelected(idx, -1)}
                        className="h-6 w-6 inline-flex items-center justify-center rounded border border-[#dfd9cd] bg-white text-neutral-600 hover:border-emerald-400 disabled:opacity-35"
                        title="Move earlier"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === selectedReels.length - 1 || reorderingId !== null}
                        onClick={() => handleReorderSelected(idx, 1)}
                        className="h-6 w-6 inline-flex items-center justify-center rounded border border-[#dfd9cd] bg-white text-neutral-600 hover:border-emerald-400 disabled:opacity-35"
                        title="Move later"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(reel)}
                        className="text-[11px] font-semibold text-emerald-700 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSelect(reel)}
                        className="text-[11px] font-medium text-neutral-600 hover:text-rose-600"
                      >
                        Deselect
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Browse All Fetched & Manual Reels */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", `All (${reels.length})`],
                ["selected", `Selected (${selectedReels.length})`],
                ["unselected", `Unselected (${reels.length - selectedReels.length})`],
                ["api", "Instagram API"],
                ["manual", "Manual"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium border transition ${
                  filter === key
                    ? "bg-emerald-700 text-white border-emerald-700"
                    : "bg-white text-neutral-700 border-[#e7e2d8] hover:border-emerald-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search captions or URLs..."
              className="w-full rounded-xl border border-[#dfd9cd] bg-white pl-9 pr-3 py-1.5 text-xs sm:text-sm"
            />
          </div>
        </div>

        {filteredReels.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#dfd9cd] bg-white p-10 text-center text-xs sm:text-sm text-neutral-500">
            No Reels stored yet. Sync from Instagram API or click <strong>Add Reel Manually</strong>.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredReels.map((reel) => (
              <article
                key={reel.id}
                className={`rounded-2xl border bg-white overflow-hidden flex flex-col justify-between transition ${
                  reel.is_selected ? "border-emerald-500 ring-1 ring-emerald-200" : "border-[#e7e2d8]"
                }`}
              >
                <div className="relative aspect-[9/16] bg-[#f4f0e8] overflow-hidden">
                  {reel.thumbnail_url && isSafeImageUrl(reel.thumbnail_url) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={reel.thumbnail_url}
                      alt={reel.caption || "Instagram Reel"}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-neutral-400">
                      <InstagramIcon className="h-6 w-6" />
                    </div>
                  )}

                  <span className="absolute top-2 left-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white">
                    {reel.source === "manual" ? "Manual" : "IG API"}
                  </span>

                  <button
                    type="button"
                    onClick={() => toggleSelect(reel)}
                    className={`absolute top-2 right-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold shadow-xs ${
                      reel.is_selected
                        ? "bg-emerald-600 text-white"
                        : "bg-white/95 text-neutral-800 hover:bg-emerald-50"
                    }`}
                  >
                    {reel.is_selected && <Check className="h-3 w-3" />}
                    {reel.is_selected ? "Selected" : "Select"}
                  </button>
                </div>

                <div className="p-3 space-y-2">
                  <p className="text-xs text-neutral-800 line-clamp-2 min-h-[2rem]">
                    {reel.caption || "Untitled Reel"}
                  </p>
                  <div className="flex items-center justify-between pt-1.5 border-t border-[#efeae0] text-[11px]">
                    <a
                      href={reel.reel_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(reel)}
                        className="text-neutral-600 hover:text-emerald-700"
                        title="Edit / Replace Reel"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReel(reel)}
                        className="text-neutral-400 hover:text-rose-600"
                        title="Delete metadata"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Add Manual / Edit Reel Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#e7e2d8] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#efeae0] pb-3">
              <h2 className="text-lg font-semibold text-neutral-900">
                {editingReel ? "Edit Reel Metadata" : "Add Instagram Reel Manually"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReelModal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Instagram Reel URL
                </label>
                <input
                  type="url"
                  required
                  value={reelUrl}
                  onChange={(e) => setReelUrl(e.target.value)}
                  placeholder="https://www.instagram.com/reel/..."
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Thumbnail Image URL (optional — never stores video files)
                </label>
                <input
                  type="url"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Caption (optional)
                </label>
                <textarea
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Short caption or moment note..."
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectOnSave}
                    onChange={(e) => {
                      setSelectOnSave(e.target.checked);
                      if (!e.target.checked) setPublishOnSave(false);
                    }}
                  />
                  Select for Blur ({selectedReels.length}/{MAX_BLUR_SELECTED_REELS})
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-800 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!selectOnSave}
                    checked={selectOnSave && publishOnSave}
                    onChange={(e) => setPublishOnSave(e.target.checked)}
                  />
                  Publish publicly
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#efeae0]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#dfd9cd] px-4 py-2 text-xs font-semibold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReel}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {savingReel && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {editingReel ? "Save Changes" : "Save Reel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
