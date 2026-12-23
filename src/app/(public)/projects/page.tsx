import { ProjectsGridSection } from "@/components/ProjectsGridSection";
import { getProjects } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await getProjects({ includeUnpublished: false });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-14 space-y-10">
      <div className="max-w-3xl">
        <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
          Engineering &amp; Product Builds
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-[#172342] mt-1">
          Projects
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#43557a]">
          Each project maintains its own live media collection — application screenshots, development photographs, stage presentations, demonstration videos, and documentation.
        </p>
      </div>

      <ProjectsGridSection
        projects={projects}
        showSectionHeader={false}
        isHomePage={false}
      />
    </div>
  );
}
