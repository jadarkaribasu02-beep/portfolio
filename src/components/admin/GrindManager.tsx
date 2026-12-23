"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { GrindPlatformLogo } from "@/components/GrindPlatformLogo";
import {
  GRIND_PLATFORM_OPTIONS,
  normalizeGrindPlatform,
  resolveGrindProfileUrl,
} from "@/lib/grind-utils";
import type { GrindPlatformKey, GrindProfile } from "@/types/cms";

interface GrindManagerProps {
  initialProfiles: GrindProfile[];
  tableReady: boolean;
  setupReason?: "env_missing" | "table_missing" | null;
}

export function GrindManager({
  initialProfiles,
  tableReady,
  setupReason,
}: GrindManagerProps) {
  const [profiles, setProfiles] = useState<GrindProfile[]>(initialProfiles);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [reordering, setReordering] = useState(false);

  // Modal Form state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GrindProfile | null>(null);
  const [platform, setPlatform] = useState<GrindPlatformKey>("geeksforgeeks");
  const [displayName, setDisplayName] = useState("GeeksforGeeks");
  const [username, setUsername] = useState("");
  const [profileUrl, setProfileUrl] = useState("");
  const [tagline, setTagline] = useState("");
  const [rating, setRating] = useState("");
  const [maxRating, setMaxRating] = useState("");
  const [rankLabel, setRankLabel] = useState("");
  const [problemsSolved, setProblemsSolved] = useState("");
  const [contestsCount, setContestsCount] = useState("");
  const [isVisible, setIsVisible] = useState(true);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setPlatform("other");
    setDisplayName("");
    setUsername("");
    setProfileUrl("");
    setTagline("");
    setRating("");
    setMaxRating("");
    setRankLabel("");
    setProblemsSolved("");
    setContestsCount("");
    setIsVisible(true);
    setModalOpen(true);
  }

  function openEdit(item: GrindProfile) {
    setEditing(item);
    setPlatform(item.platform);
    setDisplayName(item.display_name);
    setUsername(item.username);
    setProfileUrl(item.profile_url);
    setTagline(item.tagline);
    setRating(item.rating !== null ? String(item.rating) : "");
    setMaxRating(item.max_rating !== null ? String(item.max_rating) : "");
    setRankLabel(item.rank_label || "");
    setProblemsSolved(item.problems_solved !== null ? String(item.problems_solved) : "");
    setContestsCount(item.contests_count !== null ? String(item.contests_count) : "");
    setIsVisible(item.is_visible);
    setModalOpen(true);
  }

  function handlePlatformChange(next: GrindPlatformKey) {
    setPlatform(next);
    const meta = GRIND_PLATFORM_OPTIONS.find((o) => o.value === next);
    if (!editing && meta) {
      if (!displayName.trim() || GRIND_PLATFORM_OPTIONS.some((o) => o.label === displayName)) {
        setDisplayName(meta.value === "other" ? "" : meta.label);
      }
      if (!tagline.trim()) {
        setTagline(meta.defaultTagline);
      }
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const payload = {
        platform,
        display_name:
          displayName.trim() ||
          GRIND_PLATFORM_OPTIONS.find((o) => o.value === platform)?.label ||
          "Coding Platform",
        username: username.trim(),
        profile_url: profileUrl.trim(),
        tagline: tagline.trim(),
        rating: rating.trim() === "" ? null : Number(rating),
        max_rating: maxRating.trim() === "" ? null : Number(maxRating),
        rank_label: rankLabel.trim(),
        problems_solved: problemsSolved.trim() === "" ? null : Number(problemsSolved),
        contests_count: contestsCount.trim() === "" ? null : Number(contestsCount),
        is_visible: isVisible,
        sort_order: editing ? editing.sort_order : profiles.length,
      };

      const url = editing ? `/api/admin/grind/${editing.id}` : "/api/admin/grind";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { profile?: GrindProfile; error?: string };

      if (!res.ok || !json.profile) {
        throw new Error(json.error || "Failed to save Grind platform.");
      }

      if (editing) {
        setProfiles((prev) => prev.map((p) => (p.id === json.profile!.id ? json.profile! : p)));
        setFeedback({ type: "success", text: `Updated ${json.profile.display_name}.` });
      } else {
        setProfiles((prev) => [...prev, json.profile!]);
        setFeedback({ type: "success", text: `Added ${json.profile.display_name}.` });
      }
      setModalOpen(false);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save platform.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisibility(item: GrindProfile) {
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/grind/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_visible: !item.is_visible }),
      });
      const json = (await res.json()) as { profile?: GrindProfile; error?: string };
      if (!res.ok || !json.profile) throw new Error(json.error || "Update failed.");
      setProfiles((prev) => prev.map((p) => (p.id === item.id ? json.profile! : p)));
      setFeedback({
        type: "success",
        text: `${item.display_name} is now ${json.profile.is_visible ? "visible" : "hidden"} on the public portfolio.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not toggle visibility.",
      });
    }
  }

  async function handleDelete(item: GrindProfile) {
    if (!window.confirm(`Delete "${item.display_name}" from Grind?`)) return;
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/grind/${item.id}`, { method: "DELETE" });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(json.error || "Delete failed.");
      setProfiles((prev) => prev.filter((p) => p.id !== item.id));
      setFeedback({ type: "success", text: `Deleted ${item.display_name}.` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not delete entry.",
      });
    }
  }

  async function moveEntry(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= profiles.length || reordering) return;

    const next = [...profiles];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    const reindexed = next.map((item, idx) => ({ ...item, sort_order: idx }));

    setProfiles(reindexed);
    setReordering(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/grind/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: reindexed.map((p) => p.id) }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Reorder failed.");
    } catch (err) {
      setProfiles(profiles);
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save new order.",
      });
    } finally {
      setReordering(false);
    }
  }

  const visiblePreview = profiles.filter((p) => p.is_visible);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900">
            Grind Platforms CMS
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Manage GeeksforGeeks, LeetCode, Codeforces, and any other coding profiles shown in the public Grind section.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs"
        >
          <Plus className="w-4 h-4" /> Add Platform
        </button>
      </div>

      {!tableReady && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-950">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">
              {setupReason === "env_missing"
                ? "Supabase environment variables are not configured in this environment."
                : "Database table `public.grind_profiles` is not ready yet."}
            </p>
            <p className="text-xs text-amber-900/80">
              {setupReason === "env_missing"
                ? "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local to connect this dashboard."
                : "Run supabase/migrations/005_grind_profiles.sql in your Supabase SQL Editor to create the table and RLS policies."}
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-2xl border p-3.5 text-sm flex items-center gap-2.5 ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Management List */}
      <div className="rounded-2xl border border-[#e7e2d8] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e7e2d8] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-neutral-900">
            Configured Platforms ({profiles.length})
          </h2>
          <span className="text-xs text-neutral-500">
            {visiblePreview.length} visible on live portfolio
          </span>
        </div>

        {profiles.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Code2 className="w-8 h-8 text-indigo-500 mx-auto" />
            <p className="text-sm font-semibold text-neutral-900">No platforms configured yet</p>
            <p className="text-xs text-neutral-500">
              Click &ldquo;Add Platform&rdquo; to add GeeksforGeeks, LeetCode, or Codeforces.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#efeae0]">
            {profiles.map((item, idx) => {
              const resolvedUrl = resolveGrindProfileUrl(
                item.platform,
                item.profile_url,
                item.username
              );
              return (
                <div
                  key={item.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#faf8f5] transition"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#11151d] border border-neutral-800">
                      <GrindPlatformLogo platform={item.platform} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-neutral-900">
                          {item.display_name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            item.is_visible
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-neutral-100 text-neutral-600 border border-neutral-200"
                          }`}
                        >
                          {item.is_visible ? "Visible" : "Hidden"}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 truncate">
                        {item.username ? `@${item.username}` : "No username set"}
                        {resolvedUrl ? ` · ${resolvedUrl}` : ""}
                      </p>
                      <div className="flex flex-wrap gap-2 text-[11px] font-mono-meta text-neutral-500 pt-0.5">
                        {item.rating !== null && <span>Rating: {item.rating}</span>}
                        {item.problems_solved !== null && <span>Solved: {item.problems_solved}</span>}
                        {item.contests_count !== null && <span>Contests: {item.contests_count}</span>}
                        {item.rank_label && <span>Rank: {item.rank_label}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveEntry(idx, -1)}
                      disabled={idx === 0 || reordering}
                      className="rounded-lg border border-[#e7e2d8] bg-white p-2 text-neutral-600 hover:text-neutral-900 disabled:opacity-35"
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveEntry(idx, 1)}
                      disabled={idx === profiles.length - 1 || reordering}
                      className="rounded-lg border border-[#e7e2d8] bg-white p-2 text-neutral-600 hover:text-neutral-900 disabled:opacity-35"
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleVisibility(item)}
                      className="rounded-lg border border-[#e7e2d8] bg-white p-2 text-neutral-600 hover:text-indigo-600"
                      title={item.is_visible ? "Hide from public site" : "Show on public site"}
                    >
                      {item.is_visible ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="rounded-lg border border-[#e7e2d8] bg-white p-2 text-neutral-600 hover:text-indigo-600"
                      title="Edit platform"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="rounded-lg border border-[#e7e2d8] bg-white p-2 text-neutral-600 hover:text-rose-600"
                      title="Delete platform"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Dark Editorial Public Card Preview */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-neutral-900">
            Live Public Preview (Dark Editorial Style)
          </h2>
          <span className="text-xs text-neutral-500">
            Showing {visiblePreview.length} visible card{visiblePreview.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="rounded-3xl bg-[#0c0e13] border border-neutral-800 p-6">
          {visiblePreview.length === 0 ? (
            <p className="text-xs text-neutral-400 text-center py-6">
              No visible platforms yet — enable visibility on an entry to preview it.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {visiblePreview.map((item) => {
                const resolvedUrl = resolveGrindProfileUrl(
                  item.platform,
                  item.profile_url,
                  item.username
                );
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/10 bg-[#131720] p-5 space-y-4 text-[#f3efe7]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] border border-white/10">
                          <GrindPlatformLogo platform={item.platform} className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{item.display_name}</p>
                          <p className="text-xs font-mono-meta text-neutral-400 truncate">
                            {item.username ? `@${item.username}` : "Handle not set"}
                          </p>
                        </div>
                      </div>
                      {resolvedUrl && <ArrowUpRight className="w-4 h-4 text-neutral-400 shrink-0" />}
                    </div>

                    {item.tagline && (
                      <p className="text-xs text-neutral-400 leading-relaxed">{item.tagline}</p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.07] text-[11px] font-mono-meta">
                      {item.problems_solved !== null && (
                        <span className="rounded-full bg-emerald-400/10 border border-emerald-400/25 px-2.5 py-0.5 text-emerald-300">
                          {item.problems_solved} solved
                        </span>
                      )}
                      {item.rating !== null && (
                        <span className="rounded-full bg-white/[0.05] border border-white/10 px-2.5 py-0.5 text-[#f3efe7]">
                          {item.rating}
                          {item.rank_label ? ` · ${item.rank_label}` : ""}
                        </span>
                      )}
                      {item.problems_solved === null && item.rating === null && (
                        <span className="text-neutral-500">
                          {resolvedUrl ? "Profile linked" : "Add username or URL"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-[#e7e2d8] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-neutral-900">
                {editing ? `Edit ${editing.display_name}` : "Add Coding Platform"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Platform Type
                </label>
                <select
                  value={platform}
                  onChange={(e) => handlePlatformChange(normalizeGrindPlatform(e.target.value))}
                  className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3 py-2 text-sm text-neutral-900"
                >
                  {GRIND_PLATFORM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="LeetCode"
                  className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3 py-2 text-sm text-neutral-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Username / Handle
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="your_handle"
                  className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3 py-2 text-sm text-neutral-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Rank / Title (optional)
                </label>
                <input
                  type="text"
                  value={rankLabel}
                  onChange={(e) => setRankLabel(e.target.value)}
                  placeholder="e.g. Pupil, Knight"
                  className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3 py-2 text-sm text-neutral-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Profile URL (auto-built from handle if left blank)
              </label>
              <input
                type="url"
                value={profileUrl}
                onChange={(e) => setProfileUrl(e.target.value)}
                placeholder={
                  GRIND_PLATFORM_OPTIONS.find((o) => o.value === platform)?.urlPlaceholder ||
                  "https://..."
                }
                className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3 py-2 text-sm text-neutral-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Short Note / Tagline
              </label>
              <textarea
                rows={2}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Daily DSA practice, patterns, and contests."
                className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3 py-2 text-sm text-neutral-900"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                  Rating
                </label>
                <input
                  type="number"
                  min={0}
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  placeholder="—"
                  className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3 py-2 text-sm text-neutral-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                  Max Rating
                </label>
                <input
                  type="number"
                  min={0}
                  value={maxRating}
                  onChange={(e) => setMaxRating(e.target.value)}
                  placeholder="—"
                  className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3 py-2 text-sm text-neutral-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                  Solved
                </label>
                <input
                  type="number"
                  min={0}
                  value={problemsSolved}
                  onChange={(e) => setProblemsSolved(e.target.value)}
                  placeholder="—"
                  className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3 py-2 text-sm text-neutral-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                  Contests
                </label>
                <input
                  type="number"
                  min={0}
                  value={contestsCount}
                  onChange={(e) => setContestsCount(e.target.value)}
                  placeholder="—"
                  className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3 py-2 text-sm text-neutral-900"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-neutral-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isVisible}
                onChange={(e) => setIsVisible(e.target.checked)}
                className="rounded border-neutral-300 text-indigo-600"
              />
              Visible on public portfolio
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#efeae0]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[#dfd9cd] bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {editing ? "Save Changes" : "Create Platform"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
