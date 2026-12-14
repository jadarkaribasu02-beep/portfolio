import Link from "next/link";
import {
  ArrowRight,
  Award,
  ExternalLink,
  FileDown,
  FolderKanban,
  Github,
  Globe,
  Images,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { AboutSection } from "@/components/AboutSection";
import { ContactSection } from "@/components/ContactSection";
import { HeroPortraitFrame } from "@/components/HeroPortraitFrame";
import { PublicGalleryView } from "@/components/PublicGalleryView";
import {
  getCategories,
  getMediaItems,
  getProjects,
  getSiteProfile,
} from "@/lib/cms-data";
import { normalizeEnvValue } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [profile, categories, projects, media] = await Promise.all([
    getSiteProfile(false),
    getCategories(false),
    getProjects({ includeUnpublished: false }),
    getMediaItems({ includeUnpublished: false }),
  ]);

  const featuredProjects =
    projects.filter((p) => p.featured).length > 0
      ? projects.filter((p) => p.featured).slice(0, 4)
      : projects.slice(0, 4);

  const featuredMedia =
    media.filter((m) => m.is_featured).length > 0
      ? media.filter((m) => m.is_featured).slice(0, 12)
      : media.slice(0, 12);

  const normalizedHeadline = profile.headline?.trim() ?? "";
  const heroHeadline =
    normalizedHeadline &&
    !["karibasu", "karibasu jadar"].includes(normalizedHeadline.toLowerCase())
      ? normalizedHeadline
      : "Building Software & Capturing the Journey";

  const deliveryConfigured = Boolean(
    (normalizeEnvValue(process.env.RESEND_API_KEY) &&
      (profile.email?.trim() || normalizeEnvValue(process.env.ADMIN_EMAIL))) ||
      normalizeEnvValue(process.env.CONTACT_WEBHOOK_URL)
  );

  return (
    <div className="space-y-20 pb-20">
      {/* Editorial Hero */}
      <section
        id="overview"
        className="scroll-mt-20 relative overflow-hidden border-b border-[#e7e2d8] bg-gradient-to-b from-white via-[#faf8f5] to-[#faf8f5]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          <div className="lg:col-span-7 space-y-6">
            {profile.availability_text && (
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-medium text-indigo-800">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>{profile.availability_text}</span>
              </div>
            )}

            {/* Name Typography: Stylish Readable Handwritten Script + Clean Sans */}
            <div className="space-y-3 animate-editorial-reveal">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-emerald-600/45" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-neutral-500">
                  Personal Portfolio
                </span>
              </div>

              <h1 className="font-script-name text-5xl sm:text-6xl lg:text-[4.65rem] font-bold tracking-[0.02em] text-neutral-900 leading-[1.04]">
                Karibasu Jadar
              </h1>

              <p className="text-lg sm:text-xl font-medium tracking-tight text-neutral-800 pt-0.5">
                {heroHeadline}
              </p>
            </div>

            <p className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-2xl">
              {profile.subheadline}
            </p>

            {profile.bio && (
              <p className="text-sm text-neutral-600 leading-relaxed max-w-2xl">
                {profile.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/gallery"
                className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white hover:bg-neutral-800 shadow-sm transition"
              >
                <Images className="w-4 h-4" /> Explore Visual Gallery
              </Link>
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 rounded-full border border-[#dcd5c7] bg-white px-6 py-3 text-sm font-semibold text-neutral-900 hover:border-indigo-400 transition"
              >
                <FolderKanban className="w-4 h-4 text-indigo-600" /> View Projects
              </Link>
              {profile.resume_media?.public_url && (
                <a
                  href={profile.resume_media.public_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#dcd5c7] bg-white px-5 py-3 text-sm font-medium text-neutral-700 hover:border-indigo-400 transition"
                >
                  <FileDown className="w-4 h-4 text-indigo-600" /> Resume
                </a>
              )}
            </div>

            {/* Live Database Counters */}
            <div className="pt-4 grid grid-cols-3 gap-4 max-w-lg">
              <div className="rounded-2xl border border-[#e7e2d8] bg-white/90 p-3.5">
                <p className="text-2xl font-semibold text-neutral-900">{media.length}</p>
                <p className="text-xs text-neutral-500">Published Media</p>
              </div>
              <div className="rounded-2xl border border-[#e7e2d8] bg-white/90 p-3.5">
                <p className="text-2xl font-semibold text-neutral-900">{projects.length}</p>
                <p className="text-xs text-neutral-500">Projects</p>
              </div>
              <div className="rounded-2xl border border-[#e7e2d8] bg-white/90 p-3.5">
                <p className="text-2xl font-semibold text-neutral-900">{categories.length}</p>
                <p className="text-xs text-neutral-500">Categories</p>
              </div>
            </div>
          </div>

          {/* Dynamic Hero Portrait Frame with Minimal Thin Circular Animation */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <HeroPortraitFrame
              ownerName={profile.owner_name}
              location={profile.location}
              avatarUrl={profile.avatar_media?.public_url ?? null}
            />
          </div>
        </div>
      </section>

      {/* About Me */}
      <AboutSection location={profile.location} />

      {/* Featured Projects */}
      <section
        id="projects"
        className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6"
      >
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono-meta uppercase tracking-wider text-indigo-600">
              Engineering Showcase
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-neutral-900 mt-1">
              Featured Projects
            </h2>
          </div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            All Projects <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {featuredProjects.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#dfd9cd] bg-white p-10 text-center">
            <FolderKanban className="w-9 h-9 text-indigo-500 mx-auto mb-3" />
            <p className="text-base font-semibold text-neutral-900">No projects published yet</p>
            <p className="text-sm text-neutral-500 mt-1 max-w-md mx-auto">
              Create your projects in the Admin Studio and attach screenshots, demo videos, and documentation.
            </p>
            <Link
              href="/admin/projects"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <UploadCloud className="w-4 h-4" /> Add Projects in Admin
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {featuredProjects.map((project) => (
              <article
                key={project.id}
                className="group rounded-3xl border border-[#e7e2d8] bg-white overflow-hidden shadow-2xs hover:shadow-lg transition flex flex-col"
              >
                <Link
                  href={`/projects/${project.slug}`}
                  className="block aspect-[16/9] bg-[#f3efe8] overflow-hidden relative"
                >
                  {project.cover_media?.public_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.cover_media.thumbnail_url || project.cover_media.public_url}
                      alt={project.title}
                      loading="lazy"
                      className="h-full w-full object-cover group-hover:scale-[1.03] transition duration-500"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-neutral-400">
                      <FolderKanban className="w-10 h-10" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-white/90 backdrop-blur-xs px-3 py-1 text-[11px] font-semibold text-neutral-800">
                    {project.category_label}
                  </span>
                </Link>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <Link href={`/projects/${project.slug}`}>
                      <h3 className="text-xl font-semibold text-neutral-900 group-hover:text-indigo-600 transition">
                        {project.title}
                      </h3>
                    </Link>
                    {project.tagline && (
                      <p className="mt-1.5 text-sm text-neutral-600 line-clamp-2">
                        {project.tagline}
                      </p>
                    )}

                    {project.tech_stack.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {project.tech_stack.slice(0, 6).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md bg-[#faf8f5] border border-[#e7e2d8] px-2.5 py-0.5 text-[11px] font-mono-meta text-neutral-700"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#efeae0] flex items-center justify-between gap-3">
                    <Link
                      href={`/projects/${project.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Explore Project Media ({project.media_links.length}){" "}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <div className="flex items-center gap-3 text-neutral-600">
                      {project.github_url && (
                        <a
                          href={project.github_url}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-neutral-900"
                          title="GitHub Repository"
                        >
                          <Github className="w-4 h-4" />
                        </a>
                      )}
                      {project.live_demo_url && (
                        <a
                          href={project.live_demo_url}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-neutral-900"
                          title="Live Demo"
                        >
                          <Globe className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Visual Moments Masonry Preview */}
      <section
        id="gallery"
        className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6"
      >
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono-meta uppercase tracking-wider text-indigo-600">
              Visual Library
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-neutral-900 mt-1">
              Recent Photographs & Clips
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/achievements"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 hover:text-indigo-600"
            >
              <Award className="w-3.5 h-3.5" /> Certificates
            </Link>
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Full Gallery <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <PublicGalleryView items={featuredMedia} categories={categories} hideAlbumFilter />
      </section>

      {/* Contact Section (in place of public Albums section) */}
      <ContactSection profile={profile} deliveryConfigured={deliveryConfigured} />
    </div>
  );
}
