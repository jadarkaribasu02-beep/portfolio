"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  Github,
  Globe,
  ImagePlus,
  Loader2,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { parseTagsInput, PROJECT_MEDIA_ROLE_META } from "@/lib/media-utils";
import type {
  AlbumWithDetails,
  MediaCategory,
  MediaItemEnriched,
  ProjectMediaRole,
  ProjectWithDetails,
} from "@/types/cms";

interface ProjectsManagerProps {
  initialProjects: ProjectWithDetails[];
  categories: MediaCategory[];
  albums: AlbumWithDetails[];
  allMedia: MediaItemEnriched[];
}

export function ProjectsManager({
  initialProjects,
  categories,
  albums,
  allMedia: initialMedia,
}: ProjectsManagerProps) {
  const [projects, setProjects] = useState<ProjectWithDetails[]>(initialProjects);
  const [allMedia, setAllMedia] = useState<MediaItemEnriched[]>(initialMedia);

  // Create / Edit metadata modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectWithDetails | null>(null);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [techStackInput, setTechStackInput] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [liveDemoUrl, setLiveDemoUrl] = useState("");
  const [categoryLabel, setCategoryLabel] = useState("Engineering Project");
  const [eventDate, setEventDate] = useState("");
  const [featured, setFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  // Project Media Studio modal
  const [mediaProject, setMediaProject] = useState<ProjectWithDetails | null>(null);
  const [activeRole, setActiveRole] = useState<ProjectMediaRole>("screenshot");
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);

  function openCreate() {
    setEditingProject(null);
    setTitle("");
    setTagline("");
    setDescription("");
    setTechStackInput("");
    setGithubUrl("");
    setLiveDemoUrl("");
    setCategoryLabel("Engineering Project");
    setEventDate("");
    setFeatured(false);
    setIsPublished(true);
    setFormOpen(true);
  }

  function openEdit(project: ProjectWithDetails) {
    setEditingProject(project);
    setTitle(project.title);
    setTagline(project.tagline);
    setDescription(project.description);
    setTechStackInput(project.tech_stack.join(", "));
    setGithubUrl(project.github_url);
    setLiveDemoUrl(project.live_demo_url);
    setCategoryLabel(project.category_label);
    setEventDate(project.event_date ?? "");
    setFeatured(project.featured);
    setIsPublished(project.is_published);
    setFormOpen(true);
  }

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        tagline: tagline.trim(),
        description: description.trim(),
        tech_stack: parseTagsInput(techStackInput),
        github_url: githubUrl.trim(),
        live_demo_url: liveDemoUrl.trim(),
        category_label: categoryLabel.trim() || "Engineering Project",
        event_date: eventDate || null,
        featured,
        is_published: isPublished,
      };

      const url = editingProject
        ? `/api/admin/projects/${editingProject.id}`
        : "/api/admin/projects";
      const res = await fetch(url, {
        method: editingProject ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save project");

      if (editingProject) {
        setProjects((prev) =>
          prev.map((p) => (p.id === editingProject.id ? { ...p, ...json.project } : p))
        );
      } else {
        const created: ProjectWithDetails = {
          ...json.project,
          cover_media: null,
          media_links: [],
        };
        setProjects((prev) => [created, ...prev]);
      }
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProject(project: ProjectWithDetails) {
    if (
      !window.confirm(
        `Delete project "${project.title}"? (Uploaded files remain safely in your Media Library.)`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/projects/${project.id}`, { method: "DELETE" });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      if (mediaProject?.id === project.id) setMediaProject(null);
    }
  }

  async function refreshProjects() {
    const res = await fetch("/api/admin/projects");
    if (res.ok) {
      const json = await res.json();
      setProjects(json.projects);
      if (mediaProject) {
        const updated = (json.projects as ProjectWithDetails[]).find(
          (p) => p.id === mediaProject.id
        );
        if (updated) setMediaProject(updated);
      }
    }
  }

  async function attachExistingMedia(
    project: ProjectWithDetails,
    media: MediaItemEnriched,
    role: ProjectMediaRole
  ) {
    const res = await fetch(`/api/admin/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attach_media: { media_id: media.id, role },
      }),
    });
    if (res.ok) {
      await refreshProjects();
    }
  }

  async function detachLink(project: ProjectWithDetails, linkId: string) {
    const res = await fetch(`/api/admin/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ detach_link_id: linkId }),
    });
    if (res.ok) {
      await refreshProjects();
    }
  }

  async function setProjectCover(project: ProjectWithDetails, mediaId: string) {
    const res = await fetch(`/api/admin/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cover_media_id: mediaId }),
    });
    if (res.ok) {
      await refreshProjects();
    }
  }

  const orderedRoles = (Object.keys(PROJECT_MEDIA_ROLE_META) as ProjectMediaRole[]).sort(
    (a, b) => PROJECT_MEDIA_ROLE_META[a].order - PROJECT_MEDIA_ROLE_META[b].order
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900">Projects</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Manage every project&rsquo;s cover image, screenshots, development photos, presentation shots, demonstration videos, tech stack, and links.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs transition"
        >
          <Plus className="w-4 h-4" /> Add New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#dfd9cd] bg-white py-16 px-6 text-center">
          <FolderKanban className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <p className="text-base font-semibold text-neutral-900">No projects added yet</p>
          <p className="text-sm text-neutral-500 mt-1">
            Create projects like RuralX or LifeLink and attach screenshots, demo videos, and documentation.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="w-4 h-4" /> Create First Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {projects.map((project) => (
            <div
              key={project.id}
              className="rounded-2xl border border-[#e7e2d8] bg-white overflow-hidden shadow-2xs flex flex-col"
            >
              <div className="relative aspect-[16/9] bg-neutral-100 overflow-hidden">
                {project.cover_media?.public_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={project.cover_media.thumbnail_url || project.cover_media.public_url}
                    alt={project.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center text-neutral-400">
                    <FolderKanban className="w-8 h-8 mb-1" />
                    <span className="text-xs">No project cover image yet</span>
                  </div>
                )}

                <div className="absolute top-3 right-3 flex items-center gap-2">
                  {project.featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/95 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      <Star className="w-3 h-3 fill-white" /> Featured
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      project.is_published
                        ? "bg-emerald-500/90 text-white"
                        : "bg-neutral-700/90 text-white"
                    }`}
                  >
                    {project.is_published ? (
                      <Eye className="w-3 h-3" />
                    ) : (
                      <EyeOff className="w-3 h-3" />
                    )}
                    {project.is_published ? "Published" : "Draft"}
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-semibold text-neutral-900">{project.title}</h2>
                    <span className="text-xs font-mono-meta text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                      {project.media_links.length} media assets
                    </span>
                  </div>
                  {project.tagline && (
                    <p className="mt-1 text-sm text-neutral-600">{project.tagline}</p>
                  )}

                  {project.tech_stack.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {project.tech_stack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md bg-[#faf8f5] border border-[#e7e2d8] px-2 py-0.5 text-[11px] font-mono-meta text-neutral-700"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-neutral-600">
                    {project.github_url && (
                      <a
                        href={project.github_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:text-indigo-600"
                      >
                        <Github className="w-3.5 h-3.5" /> GitHub
                      </a>
                    )}
                    {project.live_demo_url && (
                      <a
                        href={project.live_demo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:text-indigo-600"
                      >
                        <Globe className="w-3.5 h-3.5" /> Live Demo
                      </a>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#efeae0] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMediaProject(project);
                      setActiveRole("screenshot");
                      setShowLibraryPicker(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <ImagePlus className="w-3.5 h-3.5" /> Manage Project Media
                  </button>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/projects/${project.slug}`}
                      target="_blank"
                      className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100"
                      title="Open public project page"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEdit(project)}
                      className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
                      title="Edit project details"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(project)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Delete project"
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

      {/* Create / Edit Project Details Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900">
                {editingProject ? `Edit "${editingProject.title}"` : "Add New Project"}
              </h2>
              <button type="button" onClick={() => setFormOpen(false)}>
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. RuralX"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Category Label
                  </label>
                  <input
                    type="text"
                    value={categoryLabel}
                    onChange={(e) => setCategoryLabel(e.target.value)}
                    placeholder="e.g. Civic Tech / AI Platform"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Tagline
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="One-line summary of the project's impact"
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Project Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Problem solved, architecture, results, and milestones..."
                  className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Technology Stack (comma separated)
                  </label>
                  <input
                    type="text"
                    value={techStackInput}
                    onChange={(e) => setTechStackInput(e.target.value)}
                    placeholder="Next.js, TypeScript, Supabase, Tailwind"
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Completion / Event Date
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    GitHub Repository URL
                  </label>
                  <input
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Live Demo URL
                  </label>
                  <input
                    type="url"
                    value={liveDemoUrl}
                    onChange={(e) => setLiveDemoUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-[#dfd9cd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  Published on public portfolio
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  Featured on Home Page
                </label>
              </div>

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
                  {editingProject ? "Save Project" : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Project Media Collection Studio Modal */}
      {mediaProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#faf8f5] border border-[#e7e2d8] shadow-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-neutral-900">
                  {mediaProject.title} — Media Collection
                </h2>
                <p className="text-xs text-neutral-600 mt-0.5">
                  {PROJECT_MEDIA_ROLE_META[activeRole].description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMediaProject(null)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Role Selector Tabs */}
            <div className="flex flex-wrap gap-2">
              {orderedRoles.map((role) => {
                const count = mediaProject.media_links.filter((l) => l.role === role).length;
                const active = activeRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setActiveRole(role)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                      active
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-neutral-700 border-[#dfd9cd] hover:border-indigo-300"
                    }`}
                  >
                    {PROJECT_MEDIA_ROLE_META[role].label} ({count})
                  </button>
                );
              })}
            </div>

            {/* Upload directly into active role */}
            <MediaUploader
              compact
              categories={categories}
              albums={albums}
              projects={projects}
              defaultProjectId={mediaProject.id}
              defaultProjectRole={activeRole}
              onUploadComplete={async (uploaded) => {
                setAllMedia((prev) => [...uploaded, ...prev]);
                await refreshProjects();
              }}
            />

            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-neutral-900">
                {PROJECT_MEDIA_ROLE_META[activeRole].label} in {mediaProject.title}
              </h3>
              <button
                type="button"
                onClick={() => setShowLibraryPicker((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd9cd] bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-800 hover:border-indigo-400"
              >
                <Plus className="w-3.5 h-3.5" />
                {showLibraryPicker
                  ? "Close Library Picker"
                  : `Attach Existing Media as ${PROJECT_MEDIA_ROLE_META[activeRole].label}`}
              </button>
            </div>

            {showLibraryPicker && (
              <div className="rounded-2xl border border-indigo-200 bg-white p-4 space-y-3">
                <p className="text-xs font-semibold text-indigo-900">
                  Select an existing item from your Media Library to link as{" "}
                  {PROJECT_MEDIA_ROLE_META[activeRole].label}:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 max-h-56 overflow-y-auto">
                  {allMedia.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => attachExistingMedia(mediaProject, m, activeRole)}
                      className="relative aspect-square rounded-xl overflow-hidden border border-[#e7e2d8] hover:border-indigo-500 text-left"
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
              {mediaProject.media_links
                .filter((l) => l.role === activeRole && l.media)
                .map((link) => {
                  const m = link.media!;
                  const isCover = mediaProject.cover_media_id === m.id;
                  return (
                    <div
                      key={link.id}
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
                        ) : m.media_type === "video" ? (
                          <video
                            src={m.public_url}
                            poster={m.thumbnail_url ?? undefined}
                            controls
                            className="h-full w-full object-cover bg-black"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center p-4 text-xs text-neutral-700 text-center">
                            {m.file_name}
                          </div>
                        )}

                        {isCover && (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                            <Check className="w-3 h-3" /> Project Cover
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
                              onClick={() => setProjectCover(mediaProject, m.id)}
                              className="text-[11px] font-semibold text-indigo-600 hover:underline"
                            >
                              Set Cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => detachLink(mediaProject, link.id)}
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
