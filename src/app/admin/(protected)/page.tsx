import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Code2,
  Eye,
  FileText,
  FolderKanban,
  HardDrive,
  Heart,
  Images,
  Settings,
  Sparkles,
  UploadCloud,
  UserCheck,
} from "lucide-react";
import { InstagramIcon } from "@/components/InstagramIcon";
import {
  getAlbums,
  getBlurReels,
  getEducationEntries,
  getGrindProfiles,
  getLearningItems,
  getMediaItems,
  getPersonalInterests,
  getProjects,
  getSkills,
} from "@/lib/cms-data";
import { formatFileSize } from "@/lib/media-utils";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [media, albums, projects, skills, education, learning, interests, blurReels, grindProfiles] =
    await Promise.all([
      getMediaItems({ includeUnpublished: true }),
      getAlbums({ includeUnpublished: true }),
      getProjects({ includeUnpublished: true }),
      getSkills({ includeUnpublished: true }),
      getEducationEntries({ includeUnpublished: true }),
      getLearningItems({ includeUnpublished: true }),
      getPersonalInterests({ includeUnpublished: true }),
      getBlurReels({ includeUnselected: true }),
      getGrindProfiles({ includeHidden: true }),
    ]);

  const totalBytes = media.reduce((sum, item) => sum + (item.file_size || 0), 0);
  const publishedMediaCount = media.filter((m) => m.is_published).length;
  const videoCount = media.filter((m) => m.media_type === "video").length;
  const photoCount = media.filter((m) => m.media_type === "image").length;
  const docCount = media.filter((m) => m.media_type === "document").length;

  const stats = [
    {
      label: "Total Media Items",
      value: media.length,
      sub: `${publishedMediaCount} published · ${media.length - publishedMediaCount} drafts`,
      icon: Images,
      href: "/admin/media",
    },
    {
      label: "Albums",
      value: albums.length,
      sub: `${photoCount} photos · ${videoCount} videos`,
      icon: Camera,
      href: "/admin/albums",
    },
    {
      label: "Projects",
      value: projects.length,
      sub: `${projects.filter((p) => p.is_published).length} published showcases`,
      icon: FolderKanban,
      href: "/admin/projects",
    },
    {
      label: "Storage Used",
      value: formatFileSize(totalBytes),
      sub: `${docCount} documents & certificates`,
      icon: HardDrive,
      href: "/admin/settings",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900">
            Portfolio Studio Dashboard
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Upload photographs, videos, certificates, and project media — updates go live immediately.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/media"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs"
          >
            <UploadCloud className="w-4 h-4" /> Upload Media
          </Link>
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-2 rounded-xl border border-[#dfd9cd] bg-white px-4 py-2.5 text-sm font-semibold text-neutral-800 hover:border-indigo-300"
          >
            <Eye className="w-4 h-4" /> Live Portfolio
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-2xl border border-[#e7e2d8] bg-white p-5 hover:border-indigo-300 transition shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                {stat.label}
              </span>
              <stat.icon className="w-4 h-4 text-indigo-600" />
            </div>
            <p className="mt-3 text-3xl font-semibold text-neutral-900">{stat.value}</p>
            <p className="mt-1 text-xs text-neutral-500">{stat.sub}</p>
          </Link>
        ))}
      </div>

      {/* Quick CMS Workflows */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link
          href="/admin/about"
          className="group rounded-2xl border border-[#e7e2d8] bg-white p-5 hover:border-emerald-400 transition"
        >
          <UserCheck className="w-6 h-6 text-emerald-700 mb-3" />
          <h2 className="text-base font-semibold text-neutral-900 flex items-center justify-between">
            About, Education &amp; Learning
            <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-1 transition" />
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            {education.length} education · {learning.length} learning focus items — update intro, goals, and study topics live.
          </p>
        </Link>

        <Link
          href="/admin/skills"
          className="group rounded-2xl border border-[#e7e2d8] bg-white p-5 hover:border-emerald-400 transition"
        >
          <Sparkles className="w-6 h-6 text-emerald-700 mb-3" />
          <h2 className="text-base font-semibold text-neutral-900 flex items-center justify-between">
            Skills &amp; Categories
            <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-1 transition" />
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            {skills.length} published &amp; draft skills — add new languages, frameworks, and tools without code changes.
          </p>
        </Link>

        <Link
          href="/admin/interests"
          className="group rounded-2xl border border-[#e7e2d8] bg-white p-5 hover:border-emerald-400 transition"
        >
          <Heart className="w-6 h-6 text-emerald-700 mb-3" />
          <h2 className="text-base font-semibold text-neutral-900 flex items-center justify-between">
            Things I Love
            <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-1 transition" />
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            {interests.length} personal picks &amp; Spotify playlist &ldquo;Blur&rdquo; — manage artwork, ratings, and links.
          </p>
        </Link>

        <Link
          href="/admin/grind"
          className="group rounded-2xl border border-[#e7e2d8] bg-white p-5 hover:border-emerald-400 transition"
        >
          <Code2 className="w-6 h-6 text-emerald-700 mb-3" />
          <h2 className="text-base font-semibold text-neutral-900 flex items-center justify-between">
            Grind Coding Platforms
            <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-1 transition" />
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            {grindProfiles.filter((g) => g.is_visible).length} visible / {grindProfiles.length} total — manage GeeksforGeeks, LeetCode, Codeforces handles &amp; stats.
          </p>
        </Link>

        <Link
          href="/admin/blur"
          className="group rounded-2xl border border-[#e7e2d8] bg-white p-5 hover:border-emerald-400 transition"
        >
          <InstagramIcon className="w-6 h-6 text-emerald-700 mb-3" />
          <h2 className="text-base font-semibold text-neutral-900 flex items-center justify-between">
            Blur — Instagram Reels
            <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-1 transition" />
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            {blurReels.filter((r) => r.is_selected).length} / 15 selected Reels — sync via Meta API or add Reels manually.
          </p>
        </Link>

        <Link
          href="/admin/media"
          className="group rounded-2xl border border-[#e7e2d8] bg-white p-5 hover:border-indigo-400 transition"
        >
          <UploadCloud className="w-6 h-6 text-indigo-600 mb-3" />
          <h2 className="text-base font-semibold text-neutral-900 flex items-center justify-between">
            Multi-File Media Uploader
            <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-1 transition" />
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            Drag &amp; drop personal photos, hackathon clips, certificates, or project docs with live progress.
          </p>
        </Link>

        <Link
          href="/admin/albums"
          className="group rounded-2xl border border-[#e7e2d8] bg-white p-5 hover:border-indigo-400 transition"
        >
          <Camera className="w-6 h-6 text-indigo-600 mb-3" />
          <h2 className="text-base font-semibold text-neutral-900 flex items-center justify-between">
            Curate Event Albums
            <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-1 transition" />
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            Organize memories into dynamic albums with cover photos, event dates, locations, and tags.
          </p>
        </Link>

        <Link
          href="/admin/projects"
          className="group rounded-2xl border border-[#e7e2d8] bg-white p-5 hover:border-indigo-400 transition"
        >
          <FolderKanban className="w-6 h-6 text-indigo-600 mb-3" />
          <h2 className="text-base font-semibold text-neutral-900 flex items-center justify-between">
            Manage Project Showcases
            <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-1 transition" />
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            Attach screenshots, dev photos, demo videos, and GitHub links to every project.
          </p>
        </Link>
      </div>

      {/* Recent Uploads */}
      <div className="rounded-2xl border border-[#e7e2d8] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-neutral-900">Recent Uploads</h2>
          <div className="flex items-center gap-3">
            <Link
              href="/admin/settings"
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-indigo-600"
            >
              <Settings className="w-3.5 h-3.5" /> Settings & Starter Helper
            </Link>
            <Link
              href="/admin/media"
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Open Full Library →
            </Link>
          </div>
        </div>

        {media.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#dfd9cd] bg-[#faf8f5] p-8 text-center">
            <p className="text-sm font-medium text-neutral-800">No uploads yet</p>
            <p className="text-xs text-neutral-500 mt-1">
              Head to Media Library to upload your first photos, videos, or certificates — or visit Settings to initialize starter album & project containers.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {media.slice(0, 6).map((item) => (
              <Link
                key={item.id}
                href="/admin/media"
                className="group rounded-xl border border-[#e7e2d8] overflow-hidden bg-[#faf8f5]"
              >
                <div className="aspect-square bg-neutral-100 overflow-hidden flex items-center justify-center">
                  {item.media_type === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.public_url}
                      alt={item.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition"
                    />
                  ) : item.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.thumbnail_url}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FileText className="w-7 h-7 text-indigo-500" />
                  )}
                </div>
                <p className="p-2 text-[11px] font-medium text-neutral-800 truncate">
                  {item.title}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
