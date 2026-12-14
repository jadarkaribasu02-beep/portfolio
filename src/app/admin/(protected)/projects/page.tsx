import { ProjectsManager } from "@/components/admin/ProjectsManager";
import { getAlbums, getCategories, getMediaItems, getProjects } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const [projects, categories, albums, allMedia] = await Promise.all([
    getProjects({ includeUnpublished: true }),
    getCategories(true),
    getAlbums({ includeUnpublished: true }),
    getMediaItems({ includeUnpublished: true }),
  ]);

  return (
    <ProjectsManager
      initialProjects={projects}
      categories={categories}
      albums={albums}
      allMedia={allMedia}
    />
  );
}
