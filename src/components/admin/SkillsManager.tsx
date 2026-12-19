"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FolderKanban,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { getSkillIcon, SKILL_ICON_OPTIONS } from "@/lib/icon-registry";
import type { SkillCategory, SkillItem } from "@/types/cms";

interface SkillsManagerProps {
  initialCategories: SkillCategory[];
  initialSkills: SkillItem[];
  extensionTablesReady: boolean;
  missingTables: string[];
  setupReason?: "env_missing" | "tables_missing" | null;
}

const PROFICIENCY_PRESETS = ["", "Core", "Advanced", "Intermediate", "Familiar", "Exploring"];

export function SkillsManager({
  initialCategories,
  initialSkills,
  extensionTablesReady,
  missingTables,
  setupReason,
}: SkillsManagerProps) {
  const [categories, setCategories] = useState<SkillCategory[]>(initialCategories);
  const [skills, setSkills] = useState<SkillItem[]>(initialSkills);
  const [activeTab, setActiveTab] = useState<"skills" | "categories">("skills");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Filters
  const [search, setSearch] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("all");
  const [reorderingKey, setReorderingKey] = useState<string | null>(null);

  // Skill Modal state
  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<SkillItem | null>(null);
  const [skillName, setSkillName] = useState("");
  const [skillCategoryId, setSkillCategoryId] = useState("");
  const [skillProficiency, setSkillProficiency] = useState("");
  const [skillIcon, setSkillIcon] = useState("code");
  const [skillDescription, setSkillDescription] = useState("");
  const [skillFeatured, setSkillFeatured] = useState(false);
  const [skillPublished, setSkillPublished] = useState(true);
  const [skillSortOrder, setSkillSortOrder] = useState(0);
  const [savingSkill, setSavingSkill] = useState(false);

  // Category Modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<SkillCategory | null>(null);
  const [catName, setCatName] = useState("");
  const [catDescription, setCatDescription] = useState("");
  const [catIcon, setCatIcon] = useState("code");
  const [catPublished, setCatPublished] = useState(true);
  const [catSortOrder, setCatSortOrder] = useState(0);
  const [savingCat, setSavingCat] = useState(false);

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills.filter((s) => {
      if (filterCategoryId !== "all" && s.category_id !== filterCategoryId) return false;
      if (q) {
        const hay = `${s.name} ${s.description} ${s.proficiency_level ?? ""} ${
          s.category?.name ?? ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [skills, search, filterCategoryId]);

  // --- Skill Handlers ---
  function openCreateSkill() {
    setEditingSkill(null);
    setSkillName("");
    setSkillCategoryId(categories[0]?.id ?? "");
    setSkillProficiency("");
    setSkillIcon("code");
    setSkillDescription("");
    setSkillFeatured(false);
    setSkillPublished(true);
    setSkillSortOrder(skills.length + 1);
    setSkillModalOpen(true);
  }

  function openEditSkill(skill: SkillItem) {
    setEditingSkill(skill);
    setSkillName(skill.name);
    setSkillCategoryId(skill.category_id ?? "");
    setSkillProficiency(skill.proficiency_level ?? "");
    setSkillIcon(skill.icon || "code");
    setSkillDescription(skill.description);
    setSkillFeatured(skill.is_featured);
    setSkillPublished(skill.is_published);
    setSkillSortOrder(skill.sort_order);
    setSkillModalOpen(true);
  }

  async function handleSaveSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!skillName.trim()) return;
    setSavingSkill(true);
    setFeedback(null);
    try {
      const payload = {
        name: skillName.trim(),
        category_id: skillCategoryId || null,
        proficiency_level: skillProficiency.trim() || null,
        icon: skillIcon,
        description: skillDescription.trim(),
        is_featured: skillFeatured,
        is_published: skillPublished,
        sort_order: skillSortOrder,
      };
      const url = editingSkill
        ? `/api/admin/skills/${editingSkill.id}`
        : "/api/admin/skills";
      const res = await fetch(url, {
        method: editingSkill ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save skill.");

      const linkedCat = categories.find((c) => c.id === json.skill.category_id) ?? null;
      const enriched: SkillItem = { ...json.skill, category: linkedCat };

      if (editingSkill) {
        setSkills((prev) => prev.map((s) => (s.id === editingSkill.id ? enriched : s)));
      } else {
        setSkills((prev) => [...prev, enriched]);
      }
      setSkillModalOpen(false);
      setFeedback({ type: "success", text: `Saved skill "${enriched.name}".` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save skill.",
      });
    } finally {
      setSavingSkill(false);
    }
  }

  async function handleDeleteSkill(skill: SkillItem) {
    if (!window.confirm(`Delete skill "${skill.name}"?`)) return;
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/skills/${skill.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Delete failed.");
      setSkills((prev) => prev.filter((s) => s.id !== skill.id));
      setFeedback({ type: "success", text: `Deleted skill "${skill.name}".` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete skill.",
      });
    }
  }

  async function toggleSkillPublished(skill: SkillItem) {
    const next = !skill.is_published;
    setSkills((prev) => prev.map((s) => (s.id === skill.id ? { ...s, is_published: next } : s)));
    const res = await fetch(`/api/admin/skills/${skill.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: next }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setSkills((prev) =>
        prev.map((s) => (s.id === skill.id ? { ...s, is_published: skill.is_published } : s))
      );
      setFeedback({ type: "error", text: json.error || "Failed to update visibility." });
    }
  }

  // --- Skill Category Handlers ---
  function openCreateCategory() {
    setEditingCat(null);
    setCatName("");
    setCatDescription("");
    setCatIcon("code");
    setCatPublished(true);
    setCatSortOrder(categories.length + 1);
    setCatModalOpen(true);
  }

  function openEditCategory(cat: SkillCategory) {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatDescription(cat.description);
    setCatIcon(cat.icon || "code");
    setCatPublished(cat.is_published);
    setCatSortOrder(cat.sort_order);
    setCatModalOpen(true);
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    setSavingCat(true);
    setFeedback(null);
    try {
      const payload = {
        name: catName.trim(),
        description: catDescription.trim(),
        icon: catIcon,
        is_published: catPublished,
        sort_order: catSortOrder,
      };
      const url = editingCat
        ? `/api/admin/skill-categories/${editingCat.id}`
        : "/api/admin/skill-categories";
      const res = await fetch(url, {
        method: editingCat ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save skill category.");

      if (editingCat) {
        setCategories((prev) =>
          prev.map((c) => (c.id === editingCat.id ? json.category : c))
        );
        setSkills((prev) =>
          prev.map((s) => (s.category_id === editingCat.id ? { ...s, category: json.category } : s))
        );
      } else {
        setCategories((prev) => [...prev, json.category]);
      }
      setCatModalOpen(false);
      setFeedback({ type: "success", text: `Saved category "${json.category.name}".` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save skill category.",
      });
    } finally {
      setSavingCat(false);
    }
  }

  async function handleDeleteCategory(cat: SkillCategory) {
    if (
      !window.confirm(
        `Delete skill category "${cat.name}"? Skills assigned to it will remain uncategorized.`
      )
    ) {
      return;
    }
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/skill-categories/${cat.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Delete failed.");
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      setSkills((prev) =>
        prev.map((s) =>
          s.category_id === cat.id ? { ...s, category_id: null, category: null } : s
        )
      );
      setFeedback({ type: "success", text: `Deleted category "${cat.name}".` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete skill category.",
      });
    }
  }

  async function reorderListPair<T extends { id: string; sort_order: number }>(opts: {
    items: T[];
    setItems: (next: T[]) => void;
    firstId: string;
    secondId: string;
    endpoint: string;
    label: string;
  }) {
    const { items, setItems, firstId, secondId, endpoint, label } = opts;
    const idxA = items.findIndex((item) => item.id === firstId);
    const idxB = items.findIndex((item) => item.id === secondId);
    if (idxA === -1 || idxB === -1) return;

    const previous = items;
    const next = [...items];
    [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
    const indexed = next.map((item, sortIndex) => ({ ...item, sort_order: sortIndex }));

    setReorderingKey(firstId);
    setItems(indexed);
    setFeedback(null);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: indexed.map((item) => item.id) }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? `Failed to save ${label} order.`);
      }
      setFeedback({ type: "success", text: `${label} order updated on public portfolio.` });
    } catch (err) {
      setItems(previous);
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : `Failed to reorder ${label}.`,
      });
    } finally {
      setReorderingKey(null);
    }
  }

  function handleMoveSkill(visibleIndex: number, delta: -1 | 1) {
    if (search.trim()) return;
    const neighborIndex = visibleIndex + delta;
    const current = filteredSkills[visibleIndex];
    const neighbor = filteredSkills[neighborIndex];
    if (!current || !neighbor) return;

    void reorderListPair({
      items: skills,
      setItems: setSkills,
      firstId: current.id,
      secondId: neighbor.id,
      endpoint: "/api/admin/skills/reorder",
      label: "Skill",
    });
  }

  function handleMoveCategory(catIndex: number, delta: -1 | 1) {
    const neighborIndex = catIndex + delta;
    const current = categories[catIndex];
    const neighbor = categories[neighborIndex];
    if (!current || !neighbor) return;

    void reorderListPair({
      items: categories,
      setItems: setCategories,
      firstId: current.id,
      secondId: neighbor.id,
      endpoint: "/api/admin/skill-categories/reorder",
      label: "Category",
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900">
            Skills &amp; Categories
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Add new languages, frameworks, databases, and tools as you learn them — changes publish automatically.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openCreateCategory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd9cd] bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-neutral-800 hover:border-emerald-400"
          >
            <FolderKanban className="w-4 h-4 text-emerald-700" /> Add Category
          </button>
          <button
            type="button"
            onClick={openCreateSkill}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 shadow-xs"
          >
            <Plus className="w-4 h-4" /> Add Skill
          </button>
        </div>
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
              in your Supabase SQL Editor to enable persistent storage for:{" "}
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

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#e7e2d8] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("skills")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
            activeTab === "skills"
              ? "bg-emerald-700 text-white shadow-xs"
              : "bg-white border border-[#e7e2d8] text-neutral-700 hover:border-emerald-300"
          }`}
        >
          <Sparkles className="w-4 h-4" /> Skills ({skills.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("categories")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
            activeTab === "categories"
              ? "bg-emerald-700 text-white shadow-xs"
              : "bg-white border border-[#e7e2d8] text-neutral-700 hover:border-emerald-300"
          }`}
        >
          <FolderKanban className="w-4 h-4" /> Skill Categories ({categories.length})
        </button>
      </div>

      {activeTab === "skills" ? (
        <div className="space-y-4">
          {/* Search & Filter */}
          <div className="rounded-2xl border border-[#e7e2d8] bg-white p-3.5 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search skills or categories..."
                className="w-full rounded-xl border border-[#dfd9cd] bg-[#faf8f5] pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={filterCategoryId}
              onChange={(e) => setFilterCategoryId(e.target.value)}
              className="rounded-xl border border-[#dfd9cd] bg-white px-3 py-2 text-sm"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {filteredSkills.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dfd9cd] bg-white py-14 px-6 text-center">
              <Sparkles className="w-9 h-9 text-emerald-600 mx-auto mb-3" />
              <p className="text-base font-semibold text-neutral-900">
                {skills.length === 0 ? "No skills added yet" : "No skills match your filter"}
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Add skills like TypeScript, React, Next.js, C++, Java, PostgreSQL, or Git and organize them by category.
              </p>
              <button
                type="button"
                onClick={openCreateSkill}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="w-4 h-4" /> Add Your First Skill
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSkills.map((skill, visibleIdx) => {
                const Icon = getSkillIcon(skill.icon);
                const disableReorder = Boolean(search.trim()) || reorderingKey !== null;
                return (
                  <div
                    key={skill.id}
                    className="rounded-2xl border border-[#e7e2d8] bg-white p-4 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-700">
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-neutral-900 truncate flex items-center gap-1.5">
                              {skill.name}
                              {skill.is_featured && (
                                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                              )}
                            </h3>
                            <p className="text-xs text-neutral-500 truncate">
                              {skill.category?.name ?? "Uncategorized"}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleSkillPublished(skill)}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                            skill.is_published
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {skill.is_published ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                          {skill.is_published ? "Live" : "Draft"}
                        </button>
                      </div>

                      {skill.proficiency_level && (
                        <span className="inline-flex rounded-full bg-[#faf8f5] border border-[#e7e2d8] px-2.5 py-0.5 text-[11px] font-medium text-neutral-700">
                          {skill.proficiency_level}
                        </span>
                      )}

                      {skill.description && (
                        <p className="text-xs text-neutral-600 line-clamp-2">
                          {skill.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-[#efeae0] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={disableReorder || visibleIdx === 0}
                          onClick={() => handleMoveSkill(visibleIdx, -1)}
                          title={search.trim() ? "Clear search to reorder skills" : "Move earlier"}
                          aria-label={`Move ${skill.name} earlier`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e7e2d8] text-neutral-600 hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-35 disabled:pointer-events-none transition"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={disableReorder || visibleIdx === filteredSkills.length - 1}
                          onClick={() => handleMoveSkill(visibleIdx, 1)}
                          title={search.trim() ? "Clear search to reorder skills" : "Move later"}
                          aria-label={`Move ${skill.name} later`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e7e2d8] text-neutral-600 hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-35 disabled:pointer-events-none transition"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditSkill(skill)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSkill(skill)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {categories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dfd9cd] bg-white py-14 px-6 text-center">
              <FolderKanban className="w-9 h-9 text-emerald-600 mx-auto mb-3" />
              <p className="text-base font-semibold text-neutral-900">No skill categories yet</p>
              <p className="text-xs text-neutral-500 mt-1">
                Create categories like Programming Languages, Frontend Development, Backend Development, Databases, and Tools.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat, catIdx) => {
                const Icon = getSkillIcon(cat.icon);
                const skillCount = skills.filter((s) => s.category_id === cat.id).length;
                const disableCatReorder = reorderingKey !== null;
                return (
                  <div
                    key={cat.id}
                    className="rounded-2xl border border-[#e7e2d8] bg-white p-5 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-700">
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-base font-semibold text-neutral-900 truncate">
                              {cat.name}
                            </h3>
                            <p className="text-xs font-mono-meta text-neutral-500">
                              {skillCount} skill{skillCount === 1 ? "" : "s"}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            cat.is_published
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {cat.is_published ? "Live" : "Hidden"}
                        </span>
                      </div>

                      {cat.description && (
                        <p className="text-xs text-neutral-600">{cat.description}</p>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-[#efeae0] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={disableCatReorder || catIdx === 0}
                          onClick={() => handleMoveCategory(catIdx, -1)}
                          title="Move category earlier"
                          aria-label={`Move ${cat.name} earlier`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e7e2d8] text-neutral-600 hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-35 disabled:pointer-events-none transition"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={disableCatReorder || catIdx === categories.length - 1}
                          onClick={() => handleMoveCategory(catIdx, 1)}
                          title="Move category later"
                          aria-label={`Move ${cat.name} later`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e7e2d8] text-neutral-600 hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-35 disabled:pointer-events-none transition"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditCategory(cat)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SKILL CREATE/EDIT MODAL */}
      {skillModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900">
                {editingSkill ? `Edit "${editingSkill.name}"` : "Add New Skill"}
              </h2>
              <button type="button" onClick={() => setSkillModalOpen(false)}>
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>

            <form onSubmit={handleSaveSkill} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Skill Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={skillName}
                    onChange={(e) => setSkillName(e.target.value)}
                    placeholder="e.g. TypeScript, Next.js, PostgreSQL"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Category
                  </label>
                  <select
                    value={skillCategoryId}
                    onChange={(e) => setSkillCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Proficiency (Optional)
                  </label>
                  <select
                    value={skillProficiency}
                    onChange={(e) => setSkillProficiency(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  >
                    <option value="">None (Clean Card)</option>
                    {PROFICIENCY_PRESETS.filter(Boolean).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Icon
                  </label>
                  <select
                    value={skillIcon}
                    onChange={(e) => setSkillIcon(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  >
                    {SKILL_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    value={skillSortOrder}
                    onChange={(e) => setSkillSortOrder(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Short Note (Optional)
                </label>
                <input
                  type="text"
                  value={skillDescription}
                  onChange={(e) => setSkillDescription(e.target.value)}
                  placeholder="e.g. App Router, SSR & API routes"
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skillPublished}
                    onChange={(e) => setSkillPublished(e.target.checked)}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  Published
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skillFeatured}
                    onChange={(e) => setSkillFeatured(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  Highlight as Core
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#e7e2d8]">
                <button
                  type="button"
                  onClick={() => setSkillModalOpen(false)}
                  className="rounded-xl border border-[#dfd9cd] px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSkill}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {savingSkill && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingSkill ? "Save Skill" : "Add Skill"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SKILL CATEGORY CREATE/EDIT MODAL */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900">
                {editingCat ? `Edit "${editingCat.name}"` : "Add Skill Category"}
              </h2>
              <button type="button" onClick={() => setCatModalOpen(false)}>
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Cloud & DevOps"
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  placeholder="Short summary for this category..."
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Category Icon
                  </label>
                  <select
                    value={catIcon}
                    onChange={(e) => setCatIcon(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  >
                    {SKILL_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    value={catSortOrder}
                    onChange={(e) => setCatSortOrder(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={catPublished}
                  onChange={(e) => setCatPublished(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
                Published on public portfolio
              </label>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#e7e2d8]">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="rounded-xl border border-[#dfd9cd] px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCat}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {savingCat && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingCat ? "Save Category" : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
