import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AboutSection } from "@/components/AboutSection";
import { CertificatesSection } from "@/components/CertificatesSection";
import { ContactSection } from "@/components/ContactSection";
import { ContributionActivitySection } from "@/components/ContributionActivitySection";
import { GrindSection } from "@/components/GrindSection";
import { HeroSectionContent } from "@/components/HeroSectionContent";
import { ProjectsGridSection } from "@/components/ProjectsGridSection";
import { PublicGalleryView } from "@/components/PublicGalleryView";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { SkillsSection } from "@/components/SkillsSection";
import { ThingsILoveSection } from "@/components/ThingsILoveSection";
import { WelcomeExperience } from "@/components/WelcomeExperience";
import {
  getAboutProfile,
  getCategories,
  getCertificateMediaItems,
  getEducationEntries,
  getGalleryMediaItems,
  getGrindProfiles,
  getLearningItems,
  getPersonalInterests,
  getProjects,
  getSiteProfile,
  getSkillCategories,
  getSkills,
  getSpotifyPlaylistSettings,
} from "@/lib/cms-data";
import { normalizeEnvValue } from "@/lib/env";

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
    grindProfiles,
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
    getGrindProfiles({ includeHidden: false }),
  ]);

  const featuredProjects =
    projects.filter((p) => p.featured).length > 0
      ? projects.filter((p) => p.featured).slice(0, 8)
      : projects.slice(0, 8);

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
      <div className="space-y-24 pb-24">
        {/* 1. Dark Editorial Hero (positioned behind Welcome Curtain) */}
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

        {/* 4. Compact 4-Column Projects Grid */}
        <ProjectsGridSection
          projects={featuredProjects}
          totalCount={projects.length}
        />

        {/* 5. Personal Interests — Things I Love */}
        <ThingsILoveSection spotify={spotifySettings} interests={personalInterests} />

        {/* 6. Grind — Database-driven Coding Profiles CMS */}
        <GrindSection profiles={grindProfiles} />

        {/* 7. Section-scoped Gallery (ONLY published items explicitly assigned to Gallery) */}
        <section
          id="gallery"
          className="scroll-mt-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8"
        >
          <RevealOnScroll className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-mono-meta uppercase tracking-[0.2em] editorial-kicker">
                Curated Archive
              </span>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[var(--ed-ink)]">
                Gallery
              </h2>
              <p className="font-serif-editorial italic text-lg sm:text-xl text-[var(--ed-ink-2)]">
                Moments, events, and photographs curated for display.
              </p>
            </div>
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1.5 self-start sm:self-auto text-sm font-semibold text-[var(--ed-accent)] hover:text-[var(--ed-accent-bright)] transition"
            >
              Full Gallery <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </RevealOnScroll>

          <PublicGalleryView
            items={featuredGalleryMedia}
            categories={categories}
            hideAlbumFilter
            emptyTitle="No gallery media published yet"
            emptySubtitle="Upload photos or videos in Admin Studio, assign them to Gallery, and publish them to display them here."
          />
        </section>

        {/* 8. Certificates — direct 4-column thumbnails with full-size Lightbox preview */}
        <CertificatesSection certificates={certificateMedia} />

        {/* 9. Contact Section */}
        <ContactSection profile={profile} deliveryConfigured={deliveryConfigured} />

        {/* 10. GitHub Contribution Activity Heatmap */}
        <ContributionActivitySection githubUrl={profile.github_url} />
      </div>
    </WelcomeExperience>
  );
}
