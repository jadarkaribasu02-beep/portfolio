import { ProjectsGridSection } from "@/components/ProjectsGridSection";
import { getProjects } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await getProjects({ includeUnpublished: false });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-14 space-y-10">
      <div className="max-w-3xl space-y-1.5">
        <span className="text-[11px] font-mono-meta uppercase tracking-[0.2em] editorial-kicker">
          Engineering &amp; Product Builds
        </span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#f5f0e6]">
          Projects
        </h1>
        <p className="mt-2 font-serif-editorial italic text-lg text-[#b9b5ab]">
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
