"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Database,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  MediaCategory,
  MediaItemEnriched,
  SetupDiagnostics,
  SiteProfile,
} from "@/types/cms";

interface SettingsManagerProps {
  initialProfile: SiteProfile;
  initialCategories: MediaCategory[];
  allMedia: MediaItemEnriched[];
  diagnostics: SetupDiagnostics;
}

export function SettingsManager({
  initialProfile,
  initialCategories,
  allMedia,
  diagnostics,
}: SettingsManagerProps) {
  const [profile, setProfile] = useState<SiteProfile>(initialProfile);
  const [categories, setCategories] = useState<MediaCategory[]>(initialCategories);
  const [savingProfile, setSavingProfile] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // New category form
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catColor, setCatColor] = useState("#6366F1");
  const [creatingCat, setCreatingCat] = useState(false);

  // Starter container helper
  const [scaffolding, setScaffolding] = useState(false);

  const imageItems = allMedia.filter((m) => m.media_type === "image");
  const documentItems = allMedia.filter((m) => m.media_type === "document");

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save profile");
      setMessage("Portfolio profile saved and public homepage updated.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    setCreatingCat(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: catName.trim(),
          description: catDesc.trim(),
          color: catColor,
        }),
      });
      const json = await res.json();
      if (res.ok && json.category) {
        setCategories((prev) => [...prev, json.category]);
        setCatName("");
        setCatDesc("");
      }
    } finally {
      setCreatingCat(false);
    }
  }

  async function handleDeleteCategory(id: string) {
    if (!window.confirm("Delete this category? Media items in it will become uncategorized.")) {
      return;
    }
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
    }
  }

  async function handleInitializeStarterStructure() {
    setScaffolding(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/starter-structure", { method: "POST" });
      if (res.ok) {
        setMessage(
          "Starter albums (Hackathons 2026, College Events, RuralX Project, LifeLink Project, Technical Presentations, Certificates & Achievements, Personal Memories) and starter projects (RuralX, LifeLink) created!"
        );
      }
    } finally {
      setScaffolding(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900">
          Settings, Categories & Portfolio Profile
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Configure your public portfolio bio, links, avatar, resume, media categories, and Supabase health.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Portfolio Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900">Portfolio Owner Profile</h2>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {savingProfile ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Profile
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Your Name / Brand
            </label>
            <input
              type="text"
              value={profile.owner_name}
              onChange={(e) => setProfile({ ...profile, owner_name: e.target.value })}
              className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Availability Badge
            </label>
            <input
              type="text"
              value={profile.availability_text}
              onChange={(e) => setProfile({ ...profile, availability_text: e.target.value })}
              className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1">
            Hero Headline
          </label>
          <input
            type="text"
            value={profile.headline}
            onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
            className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1">
            Subheadline
          </label>
          <input
            type="text"
            value={profile.subheadline}
            onChange={(e) => setProfile({ ...profile, subheadline: e.target.value })}
            className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1">
            About / Bio
          </label>
          <textarea
            rows={3}
            value={profile.bio}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Location
            </label>
            <input
              type="text"
              value={profile.location}
              onChange={(e) => setProfile({ ...profile, location: e.target.value })}
              className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Contact Email
            </label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              GitHub URL
            </label>
            <input
              type="url"
              value={profile.github_url}
              onChange={(e) => setProfile({ ...profile, github_url: e.target.value })}
              className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              LinkedIn URL
            </label>
            <input
              type="url"
              value={profile.linkedin_url}
              onChange={(e) => setProfile({ ...profile, linkedin_url: e.target.value })}
              className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Profile Photo (from Media Library)
            </label>
            <select
              value={profile.avatar_media_id ?? ""}
              onChange={(e) =>
                setProfile({ ...profile, avatar_media_id: e.target.value || null })
              }
              className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
            >
              <option value="">Default studio illustration</option>
              {imageItems.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Resume / CV Document (from Media Library)
            </label>
            <select
              value={profile.resume_media_id ?? ""}
              onChange={(e) =>
                setProfile({ ...profile, resume_media_id: e.target.value || null })
              }
              className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
            >
              <option value="">None linked</option>
              {documentItems.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>

      {/* Media Categories CRUD */}
      <div className="rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-semibold text-neutral-900">Media Categories</h2>

        <form onSubmit={handleCreateCategory} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Category name (e.g. Research)"
            className="rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            placeholder="Short description..."
            className="sm:col-span-2 rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              type="color"
              value={catColor}
              onChange={(e) => setCatColor(e.target.value)}
              className="h-10 w-12 rounded-xl border border-[#dfd9cd] p-1 cursor-pointer"
              title="Accent color"
            />
            <button
              type="submit"
              disabled={creatingCat}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-neutral-900 px-3 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-xl border border-[#e7e2d8] bg-[#faf8f5] p-3.5 flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-sm font-semibold text-neutral-900 truncate">
                    {cat.name}
                  </span>
                </div>
                {cat.description && (
                  <p className="mt-1 text-xs text-neutral-600 line-clamp-2">{cat.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDeleteCategory(cat.id)}
                className="rounded-lg p-1 text-neutral-400 hover:text-rose-600 hover:bg-rose-50"
                title="Delete category"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Starter Structure & System Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-[#e7e2d8] bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-neutral-900">
              Starter Albums & Projects Helper
            </h2>
          </div>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Want your starter containers ready immediately? Click below to create empty albums
            (Hackathons 2026, College Events, RuralX Project, LifeLink Project, Technical
            Presentations, Certificates & Achievements, Personal Memories) and project containers
            (RuralX, LifeLink) with zero sample/fake photos.
          </p>
          <button
            type="button"
            disabled={scaffolding}
            onClick={handleInitializeStarterStructure}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
          >
            {scaffolding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Create Starter Albums & Projects
          </button>
        </div>

        <div className="rounded-2xl border border-[#e7e2d8] bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-semibold text-neutral-900">
              Supabase Connection Health
            </h2>
          </div>
          <ul className="text-xs space-y-1.5 text-neutral-700 font-mono-meta">
            <li>Env Configured: {diagnostics.envConfigured ? "OK" : "MISSING"}</li>
            <li>PostgreSQL Tables: {diagnostics.databaseReady ? "OK" : "MISSING"}</li>
            <li>Storage Bucket (portfolio-media): {diagnostics.storageReady ? "OK" : "CHECK"}</li>
            <li>Authorized Admin Registered: {diagnostics.hasAdmin ? "OK" : "PENDING"}</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
