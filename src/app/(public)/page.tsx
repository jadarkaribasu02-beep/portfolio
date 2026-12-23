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
      <div className="space-y-20 pb-20">
        {/* 1. Cinematic Fantasy Hero (positioned behind Welcome Curtain) */}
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

        {/* 6. Grind — GeeksforGeeks, LeetCode & Codeforces */}
        <GrindSection />

        {/* 7. Section-scoped Gallery (ONLY published items explicitly assigned to Gallery) */}
        <section
          id="gallery"
          className="scroll-mt-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6"
        >
          <RevealOnScroll className="space-y-6" delay={0.04}>
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
                  Curated Archive
                </span>
                <h2 className="font-display text-3xl sm:text-4xl text-[#172342] mt-1">
                  Gallery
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
              emptyTitle="No gallery media published yet"
              emptySubtitle="Upload photos or videos in Admin Studio, assign them to Gallery, and publish them to display them here."
            />
          </RevealOnScroll>
        </section>

        {/* 8. Certificates — direct thumbnails with full-size Lightbox preview */}
        <CertificatesSection certificates={certificateMedia} />

        {/* 9. Contact Section (preserved on page even though removed from navbar) */}
        <ContactSection profile={profile} deliveryConfigured={deliveryConfigured} />

        {/* 10. GitHub Contribution Activity Heatmap */}
        <ContributionActivitySection githubUrl={profile.github_url} />
      </div>
    </WelcomeExperience>
  );
}
