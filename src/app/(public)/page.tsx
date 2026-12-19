import Link from "next/link";
import {
  ArrowRight,
  Award,
  ExternalLink,
  FolderKanban,
  Github,
  Globe,
  UploadCloud,
} from "lucide-react";
import { AboutSection } from "@/components/AboutSection";
import { BlurSection } from "@/components/BlurSection";
import { ContactSection } from "@/components/ContactSection";
import { HeroSectionContent } from "@/components/HeroSectionContent";
import { PublicGalleryView } from "@/components/PublicGalleryView";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { SkillsSection } from "@/components/SkillsSection";
import { ThingsILoveSection } from "@/components/ThingsILoveSection";
import { WelcomeExperience } from "@/components/WelcomeExperience";
import {
  getAboutProfile,
  getBlurReels,
  getCategories,
  getCertificateMediaItems,
  getEducationEntries,
  getGalleryMediaItems,
  getLearningItems,
  getPersonalInterests,
  getProjects,
  getSiteProfile,
  getSkillCategories,
  getSkills,
  getSpotifyPlaylistSettings,
} from "@/lib/cms-data";
import { normalizeEnvValue } from "@/lib/env";
import { getInstagramConnectionSummary } from "@/lib/instagram-api";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [
    profile,
    categories,
    projects,
    galleryMedia,
    certificateMedia,
    about,
    education,
    skillCategories,
    skills,
    learningItems,
    spotifySettings,
    personalInterests,
    blurReels,
    igSummary,
  ] = await Promise.all([
    getSiteProfile(false),
    getCategories(false),
    getProjects({ includeUnpublished: false }),
    getGalleryMediaItems(),
    getCertificateMediaItems(),
    getAboutProfile({ includeUnpublished: false }),
    getEducationEntries({ includeUnpublished: false }),
    getSkillCategories({ includeUnpublished: false }),
    getSkills({ includeUnpublished: false }),
    getLearningItems({ includeUnpublished: false }),
    getSpotifyPlaylistSettings({ includeUnpublished: false }),
    getPersonalInterests({ includeUnpublished: false }),
    getBlurReels({ includeUnselected: false }),
    getInstagramConnectionSummary().catch(() => null),
  ]);

  const featuredProjects =
    projects.filter((p) => p.featured).length > 0
      ? projects.filter((p) => p.featured).slice(0, 4)
      : projects.slice(0, 4);

  const featuredGalleryMedia =
    galleryMedia.filter((m) => m.is_featured).length > 0
      ? galleryMedia.filter((m) => m.is_featured).slice(0, 12)
      : galleryMedia.slice(0, 12);

  const normalizedHeadline = profile.headline?.trim() ?? "";
  const heroHeadline =
    normalizedHeadline &&
    !["karibasu", "karibasu jadar"].includes(normalizedHeadline.toLowerCase())
      ? normalizedHeadline
      : "Building Software & Capturing the Journey";

  const firstName = profile.owner_name.trim().split(/\s+/)[0] || "Karibasu";

  const deliveryConfigured = Boolean(
    (normalizeEnvValue(process.env.RESEND_API_KEY) &&
      (profile.email?.trim() || normalizeEnvValue(process.env.ADMIN_EMAIL))) ||
      normalizeEnvValue(process.env.CONTACT_WEBHOOK_URL)
  );

  return (
    <WelcomeExperience firstName={firstName}>
      <div className="space-y-20 pb-20">
        {/* 1. Editorial Hero (positioned behind Welcome Curtain) */}
        <HeroSectionContent
          ownerName={profile.owner_name}
          headline={heroHeadline}
          subheadline={profile.subheadline}
          availabilityText={profile.availability_text}
          location={profile.location}
          avatarUrl={profile.avatar_media?.public_url ?? null}
          resumeUrl={profile.resume_media?.public_url ?? null}
        />

        {/* 2. Dedicated Dynamic About Me Section */}
        <AboutSection
          about={about}
          education={education}
          learningItems={learningItems}
          location={profile.location}
        />

        {/* 3. Dedicated Dynamic Skills Section */}
        <SkillsSection categories={skillCategories} skills={skills} />

        {/* 4. Featured Projects */}
        <section
          id="projects"
          className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6"
        >
          <RevealOnScroll className="space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="text-xs font-mono-meta uppercase tracking-wider text-emerald-700">
                  Engineering Showcase
                </span>
                <h2 className="font-display text-3xl sm:text-4xl text-neutral-900 mt-1">
                  Featured Projects
                </h2>
              </div>
              <Link
                href="/projects"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
              >
                All Projects <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {featuredProjects.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#dfd9cd] bg-white p-10 text-center">
                <FolderKanban className="w-9 h-9 text-emerald-600 mx-auto mb-3" />
                <p className="text-base font-semibold text-neutral-900">
                  No projects published yet
                </p>
                <p className="text-sm text-neutral-500 mt-1 max-w-md mx-auto">
                  Create your projects in the Admin Studio and attach screenshots, demo videos, and documentation.
                </p>
                <Link
                  href="/admin/projects"
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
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
                          <h3 className="text-xl font-semibold text-neutral-900 group-hover:text-emerald-700 transition">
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
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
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
          </RevealOnScroll>
        </section>

        {/* 5. Personal Interests — Things I Love */}
        <ThingsILoveSection spotify={spotifySettings} interests={personalInterests} />

        {/* 6. Blur — Curated Instagram Reels (max 15 selected & published) */}
        <BlurSection
          reels={blurReels}
          instagramHandle={igSummary?.ig_username || undefined}
        />

        {/* Optional section-scoped Gallery preview (ONLY published items assigned to Gallery) */}
        {featuredGalleryMedia.length > 0 && (
          <section
            id="gallery"
            className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6"
          >
            <RevealOnScroll className="space-y-6" delay={0.04}>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="text-xs font-mono-meta uppercase tracking-wider text-emerald-700">
                    Curated Archive
                  </span>
                  <h2 className="font-display text-3xl sm:text-4xl text-neutral-900 mt-1">
                    Gallery Highlights
                  </h2>
                </div>
                <Link
                  href="/gallery"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Full Gallery <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>

              <PublicGalleryView
                items={featuredGalleryMedia}
                categories={categories}
                hideAlbumFilter
              />
            </RevealOnScroll>
          </section>
        )}

        {/* 7. Certificates link card (only if published certificates exist or compact callout) */}
        <section
          id="certificates"
          className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
        >
          <RevealOnScroll>
            <Link
              href="/achievements"
              className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-[#e7e2d8] bg-white p-6 sm:p-7 shadow-2xs transition hover:border-emerald-300/80 hover:shadow-sm"
            >
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-700">
                  <Award className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl text-neutral-900">
                    Certificates &amp; Documentation
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                    {certificateMedia.length > 0
                      ? `${certificateMedia.length} published certificate${certificateMedia.length === 1 ? "" : "s"} & document${certificateMedia.length === 1 ? "" : "s"} ready to preview.`
                      : "Verified certificates, awards, and technical documents published from Admin Studio."}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 self-start sm:self-auto text-sm font-semibold text-emerald-700 group-hover:text-emerald-800">
                View Certificates
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </RevealOnScroll>
        </section>

        {/* 8. Contact Section */}
        <ContactSection profile={profile} deliveryConfigured={deliveryConfigured} />
      </div>
    </WelcomeExperience>
  );
}
