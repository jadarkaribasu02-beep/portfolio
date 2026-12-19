"use client";

import { useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import type {
  AboutProfile,
  EducationEntry,
  LearningItem,
  LearningStatus,
  SiteProfile,
} from "@/types/cms";

interface AboutEducationLearningManagerProps {
  initialAbout: AboutProfile | null;
  initialEducation: EducationEntry[];
  initialLearning: LearningItem[];
  initialProfile: SiteProfile;
  extensionTablesReady: boolean;
  missingTables: string[];
  setupReason?: "env_missing" | "tables_missing" | null;
}

const LEARNING_STATUS_LABELS: Record<LearningStatus, string> = {
  exploring: "Exploring",
  active: "Actively Learning",
  building: "Building With It",
  completed: "Completed",
};

export function AboutEducationLearningManager({
  initialAbout,
  initialEducation,
  initialLearning,
  initialProfile,
  extensionTablesReady,
  missingTables,
  setupReason,
}: AboutEducationLearningManagerProps) {
  const [activeTab, setActiveTab] = useState<"about" | "education" | "learning" | "profile">("about");
  const [profileState, setProfileState] = useState<SiteProfile>(initialProfile);
  const [savingProfile, setSavingProfile] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // --- About Me state ---
  const [headline, setHeadline] = useState(initialAbout?.headline ?? "");
  const [personalIntro, setPersonalIntro] = useState(initialAbout?.personal_intro ?? "");
  const [careerGoals, setCareerGoals] = useState(initialAbout?.career_goals ?? "");
  const [currentFocus, setCurrentFocus] = useState(initialAbout?.current_focus ?? "");
  const [interests, setInterests] = useState<string[]>(initialAbout?.interests ?? []);
  const [aboutPublished, setAboutPublished] = useState(initialAbout?.is_published ?? true);
  const [newInterest, setNewInterest] = useState("");
  const [editingInterestIdx, setEditingInterestIdx] = useState<number | null>(null);
  const [editingInterestValue, setEditingInterestValue] = useState("");
  const [savingAbout, setSavingAbout] = useState(false);

  // --- Education state ---
  const [educationList, setEducationList] = useState<EducationEntry[]>(initialEducation);
  const [eduModalOpen, setEduModalOpen] = useState(false);
  const [editingEdu, setEditingEdu] = useState<EducationEntry | null>(null);
  const [eduInstitution, setEduInstitution] = useState("");
  const [eduDegree, setEduDegree] = useState("");
  const [eduField, setEduField] = useState("");
  const [eduStartYear, setEduStartYear] = useState("");
  const [eduEndYear, setEduEndYear] = useState("");
  const [eduGrade, setEduGrade] = useState("");
  const [eduLocation, setEduLocation] = useState("");
  const [eduDescription, setEduDescription] = useState("");
  const [eduCurrent, setEduCurrent] = useState(true);
  const [eduPublished, setEduPublished] = useState(true);
  const [eduSortOrder, setEduSortOrder] = useState(0);
  const [savingEdu, setSavingEdu] = useState(false);

  // --- Current Learning state ---
  const [learningList, setLearningList] = useState<LearningItem[]>(initialLearning);
  const [learnModalOpen, setLearnModalOpen] = useState(false);
  const [editingLearn, setEditingLearn] = useState<LearningItem | null>(null);
  const [learnTitle, setLearnTitle] = useState("");
  const [learnCategory, setLearnCategory] = useState("");
  const [learnStatus, setLearnStatus] = useState<LearningStatus>("active");
  const [learnDescription, setLearnDescription] = useState("");
  const [learnResourceUrl, setLearnResourceUrl] = useState("");
  const [learnStartedLabel, setLearnStartedLabel] = useState("");
  const [learnPublished, setLearnPublished] = useState(true);
  const [learnSortOrder, setLearnSortOrder] = useState(0);
  const [savingLearn, setSavingLearn] = useState(false);

  // --- About Me Handlers ---
  function handleAddInterest() {
    const clean = newInterest.trim();
    if (!clean) return;
    if (!interests.some((i) => i.toLowerCase() === clean.toLowerCase())) {
      setInterests((prev) => [...prev, clean]);
    }
    setNewInterest("");
  }

  function handleSaveInterestEdit(idx: number) {
    const clean = editingInterestValue.trim();
    if (!clean) return;
    setInterests((prev) => prev.map((val, i) => (i === idx ? clean : val)));
    setEditingInterestIdx(null);
    setEditingInterestValue("");
  }

  function handleDeleteInterest(idx: number) {
    setInterests((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner_name: profileState.owner_name,
          headline: profileState.headline,
          subheadline: profileState.subheadline,
          bio: profileState.bio,
          location: profileState.location,
          email: profileState.email,
          github_url: profileState.github_url,
          linkedin_url: profileState.linkedin_url,
          website_url: profileState.website_url,
          availability_text: profileState.availability_text,
          avatar_media_id: profileState.avatar_media_id,
          resume_media_id: profileState.resume_media_id,
        }),
      });
      const json = (await res.json()) as { profile?: SiteProfile; error?: string };
      if (!res.ok || !json.profile) {
        throw new Error(json.error ?? "Failed to update profile information.");
      }
      setProfileState((prev) => ({
        ...prev,
        ...json.profile,
      }));
      setFeedback({ type: "success", text: "Profile information updated on public portfolio." });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Failed to update profile information.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSaveAbout(e: React.FormEvent) {
    e.preventDefault();
    setSavingAbout(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/about", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline,
          personal_intro: personalIntro,
          interests,
          career_goals: careerGoals,
          current_focus: currentFocus,
          is_published: aboutPublished,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save About Me.");
      setFeedback({
        type: "success",
        text: "About Me saved to Supabase and reflected on your public portfolio.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save About Me.",
      });
    } finally {
      setSavingAbout(false);
    }
  }

  async function handleClearAbout() {
    if (!window.confirm("Clear your About Me content? You can re-enter it anytime.")) {
      return;
    }
    setSavingAbout(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/about", { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to clear About Me.");
      setHeadline("");
      setPersonalIntro("");
      setCareerGoals("");
      setCurrentFocus("");
      setInterests([]);
      setFeedback({ type: "success", text: "About Me entry cleared." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to clear About Me.",
      });
    } finally {
      setSavingAbout(false);
    }
  }

  // --- Education Handlers ---
  function openCreateEducation() {
    setEditingEdu(null);
    setEduInstitution("");
    setEduDegree("");
    setEduField("");
    setEduStartYear("");
    setEduEndYear("");
    setEduGrade("");
    setEduLocation("");
    setEduDescription("");
    setEduCurrent(true);
    setEduPublished(true);
    setEduSortOrder(educationList.length + 1);
    setEduModalOpen(true);
  }

  function openEditEducation(entry: EducationEntry) {
    setEditingEdu(entry);
    setEduInstitution(entry.institution);
    setEduDegree(entry.degree);
    setEduField(entry.field_of_study);
    setEduStartYear(entry.start_year);
    setEduEndYear(entry.end_year);
    setEduGrade(entry.grade);
    setEduLocation(entry.location);
    setEduDescription(entry.description);
    setEduCurrent(entry.is_current);
    setEduPublished(entry.is_published);
    setEduSortOrder(entry.sort_order);
    setEduModalOpen(true);
  }

  async function handleSaveEducation(e: React.FormEvent) {
    e.preventDefault();
    if (!eduInstitution.trim() || !eduDegree.trim()) return;
    setSavingEdu(true);
    setFeedback(null);
    try {
      const payload = {
        institution: eduInstitution.trim(),
        degree: eduDegree.trim(),
        field_of_study: eduField.trim(),
        start_year: eduStartYear.trim(),
        end_year: eduEndYear.trim(),
        grade: eduGrade.trim(),
        location: eduLocation.trim(),
        description: eduDescription.trim(),
        is_current: eduCurrent,
        is_published: eduPublished,
        sort_order: eduSortOrder,
      };
      const url = editingEdu
        ? `/api/admin/education/${editingEdu.id}`
        : "/api/admin/education";
      const res = await fetch(url, {
        method: editingEdu ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save education entry.");

      if (editingEdu) {
        setEducationList((prev) =>
          prev.map((item) => (item.id === editingEdu.id ? json.entry : item))
        );
      } else {
        setEducationList((prev) => [json.entry, ...prev]);
      }
      setEduModalOpen(false);
      setFeedback({ type: "success", text: "Education record saved." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save education entry.",
      });
    } finally {
      setSavingEdu(false);
    }
  }

  async function handleDeleteEducation(entry: EducationEntry) {
    if (!window.confirm(`Delete education record at "${entry.institution}"?`)) return;
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/education/${entry.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Delete failed.");
      setEducationList((prev) => prev.filter((item) => item.id !== entry.id));
      setFeedback({ type: "success", text: "Education record deleted." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete education entry.",
      });
    }
  }

  // --- Current Learning Handlers ---
  function openCreateLearning() {
    setEditingLearn(null);
    setLearnTitle("");
    setLearnCategory("");
    setLearnStatus("active");
    setLearnDescription("");
    setLearnResourceUrl("");
    setLearnStartedLabel("");
    setLearnPublished(true);
    setLearnSortOrder(learningList.length + 1);
    setLearnModalOpen(true);
  }

  function openEditLearning(item: LearningItem) {
    setEditingLearn(item);
    setLearnTitle(item.title);
    setLearnCategory(item.category_label);
    setLearnStatus(item.status);
    setLearnDescription(item.description);
    setLearnResourceUrl(item.resource_url);
    setLearnStartedLabel(item.started_label);
    setLearnPublished(item.is_published);
    setLearnSortOrder(item.sort_order);
    setLearnModalOpen(true);
  }

  async function handleSaveLearning(e: React.FormEvent) {
    e.preventDefault();
    if (!learnTitle.trim()) return;
    setSavingLearn(true);
    setFeedback(null);
    try {
      const payload = {
        title: learnTitle.trim(),
        category_label: learnCategory.trim(),
        status: learnStatus,
        description: learnDescription.trim(),
        resource_url: learnResourceUrl.trim(),
        started_label: learnStartedLabel.trim(),
        is_published: learnPublished,
        sort_order: learnSortOrder,
      };
      const url = editingLearn
        ? `/api/admin/learning/${editingLearn.id}`
        : "/api/admin/learning";
      const res = await fetch(url, {
        method: editingLearn ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save learning item.");

      if (editingLearn) {
        setLearningList((prev) =>
          prev.map((item) => (item.id === editingLearn.id ? json.item : item))
        );
      } else {
        setLearningList((prev) => [...prev, json.item]);
      }
      setLearnModalOpen(false);
      setFeedback({ type: "success", text: "Current learning topic saved." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save learning item.",
      });
    } finally {
      setSavingLearn(false);
    }
  }

  async function handleDeleteLearning(item: LearningItem) {
    if (!window.confirm(`Delete learning topic "${item.title}"?`)) return;
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/learning/${item.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Delete failed.");
      setLearningList((prev) => prev.filter((l) => l.id !== item.id));
      setFeedback({ type: "success", text: "Learning topic deleted." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete learning item.",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900">
          About Me, Education &amp; Current Learning
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Edit your personal introduction, interests, career goals, education history, and current learning focus — reflected live on your public portfolio.
        </p>
      </div>

      {!extensionTablesReady && (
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
              values in{" "}
              <code className="font-mono-meta bg-white/80 px-1.5 py-0.5 rounded">.env.local</code>{" "}
              and restart the server.
            </p>
          ) : (
            <p>
              Run{" "}
              <code className="font-mono-meta bg-white/80 px-1.5 py-0.5 rounded">
                supabase/migrations/002_portfolio_cms_extensions.sql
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

      {/* Section Switcher Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#e7e2d8] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("about")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
            activeTab === "about"
              ? "bg-emerald-700 text-white shadow-xs"
              : "bg-white border border-[#e7e2d8] text-neutral-700 hover:border-emerald-300"
          }`}
        >
          <User className="w-4 h-4" /> About Me &amp; Interests
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("education")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
            activeTab === "education"
              ? "bg-emerald-700 text-white shadow-xs"
              : "bg-white border border-[#e7e2d8] text-neutral-700 hover:border-emerald-300"
          }`}
        >
          <GraduationCap className="w-4 h-4" /> Education ({educationList.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("learning")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
            activeTab === "learning"
              ? "bg-emerald-700 text-white shadow-xs"
              : "bg-white border border-[#e7e2d8] text-neutral-700 hover:border-emerald-300"
          }`}
        >
          <BookOpen className="w-4 h-4" /> Current Learning ({learningList.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
            activeTab === "profile"
              ? "bg-emerald-700 text-white shadow-xs"
              : "bg-white border border-[#e7e2d8] text-neutral-700 hover:border-emerald-300"
          }`}
        >
          <Sparkles className="w-4 h-4" /> Profile Information
        </button>
      </div>

      {/* TAB 0: PUBLIC HERO & PROFILE INFORMATION */}
      {activeTab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">
                Public Profile Information
              </h2>
              <p className="text-xs text-neutral-500">
                Update your portfolio name, hero headline, location, availability, and contact links persisted in Supabase.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition"
            >
              {savingProfile ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Profile Info
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Display Name
              </label>
              <input
                type="text"
                required
                value={profileState.owner_name}
                onChange={(e) =>
                  setProfileState({ ...profileState, owner_name: e.target.value })
                }
                className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Location
              </label>
              <input
                type="text"
                value={profileState.location}
                onChange={(e) =>
                  setProfileState({ ...profileState, location: e.target.value })
                }
                placeholder="Davanagere, Karnataka, India"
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
              value={profileState.headline}
              onChange={(e) =>
                setProfileState({ ...profileState, headline: e.target.value })
              }
              className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Hero Subheadline
            </label>
            <textarea
              rows={2}
              value={profileState.subheadline}
              onChange={(e) =>
                setProfileState({ ...profileState, subheadline: e.target.value })
              }
              className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Availability Badge
              </label>
              <input
                type="text"
                value={profileState.availability_text}
                onChange={(e) =>
                  setProfileState({ ...profileState, availability_text: e.target.value })
                }
                className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                value={profileState.email}
                onChange={(e) =>
                  setProfileState({ ...profileState, email: e.target.value })
                }
                className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                GitHub URL
              </label>
              <input
                type="url"
                value={profileState.github_url}
                onChange={(e) =>
                  setProfileState({ ...profileState, github_url: e.target.value })
                }
                className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                LinkedIn URL
              </label>
              <input
                type="url"
                value={profileState.linkedin_url}
                onChange={(e) =>
                  setProfileState({ ...profileState, linkedin_url: e.target.value })
                }
                className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Website URL
              </label>
              <input
                type="url"
                value={profileState.website_url}
                onChange={(e) =>
                  setProfileState({ ...profileState, website_url: e.target.value })
                }
                className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <p className="text-xs text-neutral-500">
            Portrait &amp; resume file selections can be updated in{" "}
            <a href="/admin/settings" className="font-semibold text-emerald-700 hover:underline">
              Settings
            </a>
            ; existing photo/resume attachments are preserved automatically when saving here.
          </p>
        </form>
      )}

      {/* TAB 1: ABOUT ME MANAGEMENT */}
      {activeTab === "about" && (
        <form
          onSubmit={handleSaveAbout}
          className="rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">About Me Details</h2>
              <p className="text-xs text-neutral-500">
                Manage your personal introduction, interests, career goals, and current focus summary.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearAbout}
                disabled={savingAbout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
              <button
                type="submit"
                disabled={savingAbout}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {savingAbout ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save About Me
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Section Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Computer Science & Engineering Student"
                className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="flex items-end">
              <label className="inline-flex items-center gap-2.5 cursor-pointer rounded-xl border border-[#dfd9cd] bg-[#faf8f5] px-3.5 py-2 text-sm font-medium text-neutral-800 w-full">
                <input
                  type="checkbox"
                  checked={aboutPublished}
                  onChange={(e) => setAboutPublished(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
                <span>Show About Me section on public portfolio</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Personal Introduction
            </label>
            <textarea
              rows={4}
              value={personalIntro}
              onChange={(e) => setPersonalIntro(e.target.value)}
              placeholder="Write a natural introduction about who you are, your studies, and what you enjoy building..."
              className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Career Goals
              </label>
              <textarea
                rows={3}
                value={careerGoals}
                onChange={(e) => setCareerGoals(e.target.value)}
                placeholder="Your engineering & career aspirations..."
                className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Current Focus Summary
              </label>
              <textarea
                rows={3}
                value={currentFocus}
                onChange={(e) => setCurrentFocus(e.target.value)}
                placeholder="What you are actively focused on right now..."
                className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Interests CRUD List */}
          <div className="rounded-xl border border-[#e7e2d8] bg-[#faf8f5] p-4 space-y-3">
            <label className="block text-xs font-semibold text-neutral-800">
              Interests ({interests.length})
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newInterest}
                onChange={(e) => setNewInterest(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddInterest();
                  }
                }}
                placeholder="Add an interest (e.g. Web Development, DSA, System Design)"
                className="flex-1 rounded-xl border border-[#dfd9cd] bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddInterest}
                className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>

            {interests.length === 0 ? (
              <p className="text-xs text-neutral-500">
                No interests added yet. Add interests above and click Save About Me.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {interests.map((interest, idx) =>
                  editingInterestIdx === idx ? (
                    <div
                      key={`${interest}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-400 bg-white px-2.5 py-1"
                    >
                      <input
                        type="text"
                        value={editingInterestValue}
                        onChange={(e) => setEditingInterestValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSaveInterestEdit(idx);
                          }
                        }}
                        className="text-xs w-36 focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveInterestEdit(idx)}
                        className="text-[11px] font-semibold text-emerald-700"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingInterestIdx(null)}
                        className="text-neutral-400 hover:text-neutral-700"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <span
                      key={`${interest}-${idx}`}
                      className="inline-flex items-center gap-2 rounded-full border border-[#dfd9cd] bg-white px-3 py-1 text-xs font-medium text-neutral-800"
                    >
                      <span>{interest}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingInterestIdx(idx);
                          setEditingInterestValue(interest);
                        }}
                        className="text-neutral-400 hover:text-emerald-700"
                        title="Edit interest"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteInterest(idx)}
                        className="text-neutral-400 hover:text-rose-600"
                        title="Remove interest"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )
                )}
              </div>
            )}
          </div>
        </form>
      )}

      {/* TAB 2: EDUCATION MANAGEMENT */}
      {activeTab === "education" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">Education History</h2>
              <p className="text-xs text-neutral-500">
                Add colleges, degrees, timelines, and academic highlights shown in your About Me section.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateEducation}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Education
            </button>
          </div>

          {educationList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dfd9cd] bg-white py-14 px-6 text-center">
              <GraduationCap className="w-9 h-9 text-emerald-600 mx-auto mb-3" />
              <p className="text-base font-semibold text-neutral-900">No education entries yet</p>
              <p className="text-xs text-neutral-500 mt-1">
                Add your college, degree, and timeline so visitors can view your academic background.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {educationList.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-[#e7e2d8] bg-white p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-neutral-900">
                          {entry.institution}
                        </h3>
                        <p className="text-sm text-emerald-800 font-medium">
                          {entry.degree}
                          {entry.field_of_study ? ` · ${entry.field_of_study}` : ""}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          entry.is_published
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {entry.is_published ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3" />
                        )}
                        {entry.is_published ? "Published" : "Draft"}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs font-mono-meta text-neutral-500">
                      {(entry.start_year || entry.end_year) && (
                        <span>
                          {entry.start_year || "Start"} —{" "}
                          {entry.end_year || (entry.is_current ? "Present" : "")}
                        </span>
                      )}
                      {entry.grade && <span>· {entry.grade}</span>}
                      {entry.location && <span>· {entry.location}</span>}
                    </div>

                    {entry.description && (
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        {entry.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#efeae0] flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditEducation(entry)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEducation(entry)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CURRENT LEARNING MANAGEMENT */}
      {activeTab === "learning" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">
                Current Learning &amp; Focus
              </h2>
              <p className="text-xs text-neutral-500">
                Track what you are currently studying, exploring, or building with.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateLearning}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Learning Topic
            </button>
          </div>

          {learningList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dfd9cd] bg-white py-14 px-6 text-center">
              <Sparkles className="w-9 h-9 text-emerald-600 mx-auto mb-3" />
              <p className="text-base font-semibold text-neutral-900">
                No active learning topics yet
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Add technologies or subjects you are currently exploring.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {learningList.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#e7e2d8] bg-white p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-neutral-900">{item.title}</h3>
                        {item.category_label && (
                          <p className="text-xs text-neutral-500">{item.category_label}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          {LEARNING_STATUS_LABELS[item.status]}
                        </span>
                        {!item.is_published && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            Draft
                          </span>
                        )}
                      </div>
                    </div>

                    {item.description && (
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    {item.started_label && (
                      <p className="text-[11px] font-mono-meta text-neutral-500">
                        Timeline: {item.started_label}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#efeae0] flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditLearning(item)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLearning(item)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EDUCATION CREATE/EDIT MODAL */}
      {eduModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900">
                {editingEdu ? "Edit Education Record" : "Add Education Record"}
              </h2>
              <button type="button" onClick={() => setEduModalOpen(false)}>
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>

            <form onSubmit={handleSaveEducation} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Institution *
                  </label>
                  <input
                    type="text"
                    required
                    value={eduInstitution}
                    onChange={(e) => setEduInstitution(e.target.value)}
                    placeholder="e.g. JIT Davanagere"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Degree *
                  </label>
                  <input
                    type="text"
                    required
                    value={eduDegree}
                    onChange={(e) => setEduDegree(e.target.value)}
                    placeholder="e.g. Bachelor of Engineering (B.E.)"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Field of Study
                  </label>
                  <input
                    type="text"
                    value={eduField}
                    onChange={(e) => setEduField(e.target.value)}
                    placeholder="e.g. Computer Science & Engineering"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={eduLocation}
                    onChange={(e) => setEduLocation(e.target.value)}
                    placeholder="e.g. Davanagere, Karnataka"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Start Year
                  </label>
                  <input
                    type="text"
                    value={eduStartYear}
                    onChange={(e) => setEduStartYear(e.target.value)}
                    placeholder="2023"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    End Year
                  </label>
                  <input
                    type="text"
                    value={eduEndYear}
                    onChange={(e) => setEduEndYear(e.target.value)}
                    placeholder="2027"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Grade / CGPA
                  </label>
                  <input
                    type="text"
                    value={eduGrade}
                    onChange={(e) => setEduGrade(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    value={eduSortOrder}
                    onChange={(e) => setEduSortOrder(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Description / Highlights
                </label>
                <textarea
                  rows={3}
                  value={eduDescription}
                  onChange={(e) => setEduDescription(e.target.value)}
                  placeholder="Relevant coursework, clubs, or achievements..."
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={eduCurrent}
                    onChange={(e) => setEduCurrent(e.target.checked)}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  Currently pursuing
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={eduPublished}
                    onChange={(e) => setEduPublished(e.target.checked)}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  Published on public portfolio
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#e7e2d8]">
                <button
                  type="button"
                  onClick={() => setEduModalOpen(false)}
                  className="rounded-xl border border-[#dfd9cd] px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdu}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {savingEdu && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingEdu ? "Save Changes" : "Create Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CURRENT LEARNING CREATE/EDIT MODAL */}
      {learnModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900">
                {editingLearn ? "Edit Learning Topic" : "Add Learning Topic"}
              </h2>
              <button type="button" onClick={() => setLearnModalOpen(false)}>
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>

            <form onSubmit={handleSaveLearning} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Topic / Technology *
                  </label>
                  <input
                    type="text"
                    required
                    value={learnTitle}
                    onChange={(e) => setLearnTitle(e.target.value)}
                    placeholder="e.g. System Design / Docker"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Area / Tag
                  </label>
                  <input
                    type="text"
                    value={learnCategory}
                    onChange={(e) => setLearnCategory(e.target.value)}
                    placeholder="e.g. Backend, DSA, Cloud"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Status
                  </label>
                  <select
                    value={learnStatus}
                    onChange={(e) => setLearnStatus(e.target.value as LearningStatus)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  >
                    <option value="exploring">Exploring</option>
                    <option value="active">Actively Learning</option>
                    <option value="building">Building With It</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Started / Timeline
                  </label>
                  <input
                    type="text"
                    value={learnStartedLabel}
                    onChange={(e) => setLearnStartedLabel(e.target.value)}
                    placeholder="e.g. Dec 2026"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    value={learnSortOrder}
                    onChange={(e) => setLearnSortOrder(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Learning Focus / Note
                </label>
                <textarea
                  rows={3}
                  value={learnDescription}
                  onChange={(e) => setLearnDescription(e.target.value)}
                  placeholder="What are you building or practicing with this topic?"
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Reference URL (Optional)
                </label>
                <input
                  type="url"
                  value={learnResourceUrl}
                  onChange={(e) => setLearnResourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={learnPublished}
                  onChange={(e) => setLearnPublished(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
                Published on public portfolio
              </label>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#e7e2d8]">
                <button
                  type="button"
                  onClick={() => setLearnModalOpen(false)}
                  className="rounded-xl border border-[#dfd9cd] px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingLearn}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {savingLearn && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingLearn ? "Save Changes" : "Create Topic"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
