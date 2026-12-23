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
                <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
                  Engineering Showcase
                </span>
                <h2 className="font-display text-3xl sm:text-4xl text-[#172342] mt-1">
                  Featured Projects
                </h2>
              </div>
              <Link
                href="/projects"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2b62cb] hover:text-[#1d4ca6] transition"
              >
                All Projects <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {featuredProjects.length === 0 ? (
              <div className="fantasy-glass rounded-3xl border-dashed border-white/90 p-10 text-center">
                <FolderKanban className="w-9 h-9 text-[#5c6be2] mx-auto mb-3" />
                <p className="text-base font-semibold text-[#172342]">
                  No projects published yet
                </p>
                <p className="text-sm text-[#4f6084] mt-1 max-w-md mx-auto">
                  Create your projects in the Admin Studio and attach screenshots, demo videos, and documentation.
                </p>
                <Link
                  href="/admin/projects"
                  className="fantasy-btn-primary mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition"
                >
                  <UploadCloud className="w-4 h-4" /> Add Projects in Admin
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {featuredProjects.map((project) => (
                  <article
                    key={project.id}
                    className="group fantasy-card rounded-3xl overflow-hidden hover:-translate-y-1 flex flex-col"
                  >
                    <Link
                      href={`/projects/${project.slug}`}
                      className="block aspect-[16/9] bg-gradient-to-br from-sky-100 via-purple-50 to-pink-100 overflow-hidden relative"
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
                        <div className="h-full w-full flex items-center justify-center text-[#7c5cc4]/50">
                          <FolderKanban className="w-10 h-10" />
                        </div>
                      )}
                      <span className="absolute top-3 left-3 rounded-full bg-white/86 border border-white/90 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-[#1e325c] shadow-2xs">
                        {project.category_label}
                      </span>
                    </Link>

                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <Link href={`/projects/${project.slug}`}>
                          <h3 className="text-xl font-semibold text-[#172342] group-hover:text-[#2b62cb] transition">
                            {project.title}
                          </h3>
                        </Link>
                        {project.tagline && (
                          <p className="mt-1.5 text-sm text-[#43557a] line-clamp-2">
                            {project.tagline}
                          </p>
                        )}

                        {project.tech_stack.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {project.tech_stack.slice(0, 6).map((tech) => (
                              <span
                                key={tech}
                                className="rounded-md bg-white/70 border border-white/90 px-2.5 py-0.5 text-[11px] font-mono-meta text-[#2b3f66]"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-white/75 flex items-center justify-between gap-3">
                        <Link
                          href={`/projects/${project.slug}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2b62cb] hover:text-[#1d4ca6] transition"
                        >
                          Explore Project Media ({project.media_links.length}){" "}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        <div className="flex items-center gap-3 text-[#43557a]">
                          {project.github_url && (
                            <a
                              href={project.github_url}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:text-[#172342] transition"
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
                              className="hover:text-[#172342] transition"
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
                  <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
                    Curated Archive
                  </span>
                  <h2 className="font-display text-3xl sm:text-4xl text-[#172342] mt-1">
                    Gallery Highlights
                  </h2>
                </div>
                <Link
                  href="/gallery"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2b62cb] hover:text-[#1d4ca6] transition"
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
              className="group fantasy-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl p-6 sm:p-7 hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100/90 via-pink-50 to-sky-100/90 border border-white/90 text-[#c47d10] shadow-2xs">
                  <Award className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl text-[#172342]">
                    Certificates &amp; Documentation
                  </h2>
                  <p className="text-xs sm:text-sm text-[#43557a] mt-0.5">
                    {certificateMedia.length > 0
                      ? `${certificateMedia.length} published certificate${certificateMedia.length === 1 ? "" : "s"} & document${certificateMedia.length === 1 ? "" : "s"} ready to preview.`
                      : "Verified certificates, awards, and technical documents published from Admin Studio."}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 self-start sm:self-auto text-sm font-semibold text-[#2b62cb] group-hover:text-[#1d4ca6] transition">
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
