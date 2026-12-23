import { getSupabasePublicConfig } from "@/lib/env";
import { createSupabasePublicClient, createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AboutProfile,
  Album,
  AlbumWithDetails,
  BlurReel,
  EducationEntry,
  GrindProfile,
  LearningItem,
  MediaCategory,
  MediaItem,
  MediaItemEnriched,
  MediaSectionAssignment,
  PersonalInterestItem,
  Project,
  ProjectMediaLink,
  ProjectMediaRole,
  ProjectWithDetails,
  SiteProfile,
  SkillCategory,
  SkillItem,
  SpotifyPlaylistSettings,
} from "@/types/cms";

const DEFAULT_OWNER_NAME = "Karibasu Jadar";

function resolveOwnerName(rawName: string | null | undefined): string {
  const trimmed = rawName?.trim() ?? "";
  if (
    !trimmed ||
    trimmed === "Portfolio Owner" ||
    trimmed.toLowerCase() === "karibasu"
  ) {
    return DEFAULT_OWNER_NAME;
  }
  return trimmed;
}

const DEFAULT_SITE_PROFILE: SiteProfile = {
  id: true,
  owner_name: DEFAULT_OWNER_NAME,
  headline: "Building Software & Capturing the Journey",
  subheadline:
    "Projects, hackathons, technical presentations, certificates, and visual memories — managed live from a personal Supabase CMS.",
  bio: "Every project showcase, event album, photograph, video demo, and certificate on this site is dynamically published through my private admin media library.",
  location: "",
  email: "",
  github_url: "",
  linkedin_url: "",
  website_url: "",
  availability_text: "Open to collaborations & engineering opportunities",
  avatar_media_id: null,
  resume_media_id: null,
  updated_at: new Date().toISOString(),
  avatar_media: null,
  resume_media: null,
};

async function getReadableClient(useAuthCookies = false) {
  const { configured } = getSupabasePublicConfig();
  if (!configured) return null;
  if (useAuthCookies) {
    return await createSupabaseServerClient();
  }
  return createSupabasePublicClient();
}

export async function getSiteProfile(useAuthCookies = false): Promise<SiteProfile> {
  const client = await getReadableClient(useAuthCookies);
  if (!client) return DEFAULT_SITE_PROFILE;

  const { data, error } = await client
    .from("site_profile")
    .select("*")
    .eq("id", true)
    .maybeSingle();

  if (error || !data) return DEFAULT_SITE_PROFILE;

  const mediaIds = [data.avatar_media_id, data.resume_media_id].filter(Boolean) as string[];
  let mediaMap = new Map<string, MediaItem>();
  if (mediaIds.length > 0) {
    const { data: mediaRows } = await client
      .from("media_items")
      .select("*")
      .in("id", mediaIds);
    mediaMap = new Map((mediaRows ?? []).map((m) => [m.id, m as MediaItem]));
  }

  return {
    ...(data as SiteProfile),
    owner_name: resolveOwnerName((data as SiteProfile).owner_name),
    avatar_media: data.avatar_media_id ? mediaMap.get(data.avatar_media_id) ?? null : null,
    resume_media: data.resume_media_id ? mediaMap.get(data.resume_media_id) ?? null : null,
  };
}

export async function getCategories(useAuthCookies = false): Promise<MediaCategory[]> {
  const client = await getReadableClient(useAuthCookies);
  if (!client) return [];

  const { data, error } = await client
    .from("media_categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error || !data) return [];
  return data as MediaCategory[];
}

export async function getMediaItems(options?: {
  includeUnpublished?: boolean;
  section?: MediaSectionAssignment;
}): Promise<MediaItemEnriched[]> {
  const includeUnpublished = Boolean(options?.includeUnpublished);
  const client = await getReadableClient(includeUnpublished);
  if (!client) return [];

  let query = client
    .from("media_items")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (options?.section) {
    query = query.eq("assigned_section", options.section);
  }

  if (!includeUnpublished) {
    query = query.eq("is_published", true);
    if (options?.section) {
      query = query.eq("visibility_status", "published");
    }
  }

  const [mediaRes, categoriesRes, albumLinksRes, albumsRes, projectLinksRes, projectsRes] =
    await Promise.all([
      query,
      client.from("media_categories").select("*"),
      client.from("album_media").select("album_id, media_id"),
      includeUnpublished
        ? client.from("albums").select("id, title, slug")
        : client.from("albums").select("id, title, slug").eq("is_published", true),
      client.from("project_media").select("project_id, media_id, role"),
      includeUnpublished
        ? client.from("projects").select("id, title, slug")
        : client.from("projects").select("id, title, slug").eq("is_published", true),
    ]);

  if (mediaRes.error || !mediaRes.data) return [];

  const categoryMap = new Map(
    ((categoriesRes.data ?? []) as MediaCategory[]).map((c) => [c.id, c])
  );
  const albumMap = new Map(
    ((albumsRes.data ?? []) as Array<{ id: string; title: string; slug: string }>).map((a) => [
      a.id,
      a,
    ])
  );
  const projectMap = new Map(
    ((projectsRes.data ?? []) as Array<{ id: string; title: string; slug: string }>).map((p) => [
      p.id,
      p,
    ])
  );

  const albumsByMedia = new Map<string, Array<{ id: string; title: string; slug: string }>>();
  for (const link of (albumLinksRes.data ?? []) as Array<{ album_id: string; media_id: string }>) {
    const album = albumMap.get(link.album_id);
    if (!album) continue;
    const arr = albumsByMedia.get(link.media_id) ?? [];
    arr.push(album);
    albumsByMedia.set(link.media_id, arr);
  }

  const projectsByMedia = new Map<
    string,
    Array<{ id: string; title: string; slug: string; role: ProjectMediaRole }>
  >();
  for (const link of (projectLinksRes.data ?? []) as Array<{
    project_id: string;
    media_id: string;
    role: ProjectMediaRole;
  }>) {
    const project = projectMap.get(link.project_id);
    if (!project) continue;
    const arr = projectsByMedia.get(link.media_id) ?? [];
    arr.push({ ...project, role: link.role });
    projectsByMedia.set(link.media_id, arr);
  }

  return (mediaRes.data as MediaItem[]).map((item) => ({
    ...item,
    visibility_status:
      item.visibility_status ?? (item.is_published ? "published" : "draft"),
    assigned_section: item.assigned_section ?? "none",
    category: item.category_id ? categoryMap.get(item.category_id) ?? null : null,
    albums: albumsByMedia.get(item.id) ?? [],
    projects: projectsByMedia.get(item.id) ?? [],
  }));
}

/** Public Gallery query: returns ONLY published media explicitly assigned to Gallery. */
export async function getGalleryMediaItems(): Promise<MediaItemEnriched[]> {
  return getMediaItems({ includeUnpublished: false, section: "gallery" });
}

/** Public Certificates query: returns ONLY published media explicitly assigned to Certificates. */
export async function getCertificateMediaItems(): Promise<MediaItemEnriched[]> {
  return getMediaItems({ includeUnpublished: false, section: "certificates" });
}

export async function getAlbums(options?: {
  includeUnpublished?: boolean;
}): Promise<AlbumWithDetails[]> {
  const includeUnpublished = Boolean(options?.includeUnpublished);
  const client = await getReadableClient(includeUnpublished);
  if (!client) return [];

  let query = client
    .from("albums")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("event_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (!includeUnpublished) {
    query = query.eq("is_published", true);
  }

  const [albumsRes, categoriesRes, albumMediaRes, mediaRes] = await Promise.all([
    query,
    client.from("media_categories").select("*"),
    client.from("album_media").select("album_id, media_id, sort_order"),
    includeUnpublished
      ? client.from("media_items").select("*")
      : client.from("media_items").select("*").eq("is_published", true),
  ]);

  if (albumsRes.error || !albumsRes.data) return [];

  const categoryMap = new Map(
    ((categoriesRes.data ?? []) as MediaCategory[]).map((c) => [c.id, c])
  );
  const mediaMap = new Map(((mediaRes.data ?? []) as MediaItem[]).map((m) => [m.id, m]));

  const mediaLinksByAlbum = new Map<string, Array<{ media: MediaItem; sort_order: number }>>();
  for (const link of (albumMediaRes.data ?? []) as Array<{
    album_id: string;
    media_id: string;
    sort_order: number;
  }>) {
    const media = mediaMap.get(link.media_id);
    if (!media) continue;
    const list = mediaLinksByAlbum.get(link.album_id) ?? [];
    list.push({ media, sort_order: link.sort_order });
    mediaLinksByAlbum.set(link.album_id, list);
  }

  return (albumsRes.data as Album[]).map((album) => {
    const linked = (mediaLinksByAlbum.get(album.id) ?? []).sort(
      (a, b) => a.sort_order - b.sort_order
    );
    const explicitCover = album.cover_media_id ? mediaMap.get(album.cover_media_id) ?? null : null;
    const fallbackCover =
      linked.find((entry) => entry.media.media_type === "image")?.media ??
      linked[0]?.media ??
      null;

    return {
      ...album,
      category: album.category_id ? categoryMap.get(album.category_id) ?? null : null,
      cover_media: explicitCover ?? fallbackCover,
      media_count: linked.length,
      photo_count: linked.filter((entry) => entry.media.media_type === "image").length,
      video_count: linked.filter((entry) => entry.media.media_type === "video").length,
    };
  });
}

export async function getAlbumBySlug(
  slug: string,
  options?: { includeUnpublished?: boolean }
): Promise<AlbumWithDetails | null> {
  const includeUnpublished = Boolean(options?.includeUnpublished);
  const client = await getReadableClient(includeUnpublished);
  if (!client) return null;

  let query = client.from("albums").select("*").eq("slug", slug);
  if (!includeUnpublished) {
    query = query.eq("is_published", true);
  }

  const { data: album, error } = await query.maybeSingle();
  if (error || !album) return null;

  const [allItems, albumLinksRes, categories] = await Promise.all([
    getMediaItems({ includeUnpublished }),
    client
      .from("album_media")
      .select("media_id, sort_order")
      .eq("album_id", album.id)
      .order("sort_order", { ascending: true }),
    getCategories(includeUnpublished),
  ]);

  const itemMap = new Map(allItems.map((m) => [m.id, m]));
  const items: MediaItemEnriched[] = [];
  for (const link of (albumLinksRes.data ?? []) as Array<{ media_id: string }>) {
    const item = itemMap.get(link.media_id);
    if (item) items.push(item);
  }

  const explicitCover = album.cover_media_id ? itemMap.get(album.cover_media_id) ?? null : null;
  const fallbackCover =
    items.find((i) => i.media_type === "image") ?? items[0] ?? null;

  return {
    ...(album as Album),
    category: album.category_id
      ? categories.find((c) => c.id === album.category_id) ?? null
      : null,
    cover_media: explicitCover ?? fallbackCover,
    media_count: items.length,
    photo_count: items.filter((i) => i.media_type === "image").length,
    video_count: items.filter((i) => i.media_type === "video").length,
    items,
  };
}

export async function getProjects(options?: {
  includeUnpublished?: boolean;
}): Promise<ProjectWithDetails[]> {
  const includeUnpublished = Boolean(options?.includeUnpublished);
  const client = await getReadableClient(includeUnpublished);
  if (!client) return [];

  let query = client
    .from("projects")
    .select("*")
    .order("featured", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (!includeUnpublished) {
    query = query.eq("is_published", true);
  }

  const [projectsRes, linksRes, mediaRes] = await Promise.all([
    query,
    client
      .from("project_media")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
    includeUnpublished
      ? client.from("media_items").select("*")
      : client.from("media_items").select("*").eq("is_published", true),
  ]);

  if (projectsRes.error || !projectsRes.data) return [];

  const mediaMap = new Map(((mediaRes.data ?? []) as MediaItem[]).map((m) => [m.id, m]));
  const linksByProject = new Map<string, ProjectMediaLink[]>();

  for (const row of (linksRes.data ?? []) as Array<Omit<ProjectMediaLink, "media">>) {
    const media = mediaMap.get(row.media_id) ?? null;
    if (!media && !includeUnpublished) continue;
    const arr = linksByProject.get(row.project_id) ?? [];
    arr.push({ ...row, media });
    linksByProject.set(row.project_id, arr);
  }

  return (projectsRes.data as Project[]).map((project) => {
    const mediaLinks = linksByProject.get(project.id) ?? [];
    const explicitCover = project.cover_media_id
      ? mediaMap.get(project.cover_media_id) ?? null
      : null;
    const roleCover = mediaLinks.find((l) => l.role === "cover" && l.media)?.media ?? null;
    const fallbackCover =
      mediaLinks.find((l) => l.media?.media_type === "image")?.media ?? null;

    return {
      ...project,
      cover_media: explicitCover ?? roleCover ?? fallbackCover,
      media_links: mediaLinks,
    };
  });
}

export async function getProjectBySlug(
  slug: string,
  options?: { includeUnpublished?: boolean }
): Promise<ProjectWithDetails | null> {
  const projects = await getProjects(options);
  return projects.find((p) => p.slug === slug) ?? null;
}

export async function getAboutProfile(options?: {
  includeUnpublished?: boolean;
}): Promise<AboutProfile | null> {
  const includeUnpublished = Boolean(options?.includeUnpublished);
  const client = await getReadableClient(includeUnpublished);
  if (!client) return null;

  let query = client.from("about_profile").select("*").eq("id", true);
  if (!includeUnpublished) {
    query = query.eq("is_published", true);
  }

  const { data, error } = await query.maybeSingle();
  if (error || !data) return null;
  return data as AboutProfile;
}

export async function getEducationEntries(options?: {
  includeUnpublished?: boolean;
}): Promise<EducationEntry[]> {
  const includeUnpublished = Boolean(options?.includeUnpublished);
  const client = await getReadableClient(includeUnpublished);
  if (!client) return [];

  let query = client
    .from("education_entries")
    .select("*")
    .order("is_current", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (!includeUnpublished) {
    query = query.eq("is_published", true);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data as EducationEntry[];
}

export async function getSkillCategories(options?: {
  includeUnpublished?: boolean;
}): Promise<SkillCategory[]> {
  const includeUnpublished = Boolean(options?.includeUnpublished);
  const client = await getReadableClient(includeUnpublished);
  if (!client) return [];

  let query = client
    .from("skill_categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (!includeUnpublished) {
    query = query.eq("is_published", true);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data as SkillCategory[];
}

export async function getSkills(options?: {
  includeUnpublished?: boolean;
}): Promise<SkillItem[]> {
  const includeUnpublished = Boolean(options?.includeUnpublished);
  const client = await getReadableClient(includeUnpublished);
  if (!client) return [];

  let skillsQuery = client
    .from("skills")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  let catsQuery = client
    .from("skill_categories")
    .select("*")
    .order("sort_order", { ascending: true });

  if (!includeUnpublished) {
    skillsQuery = skillsQuery.eq("is_published", true);
    catsQuery = catsQuery.eq("is_published", true);
  }

  const [skillsRes, catsRes] = await Promise.all([skillsQuery, catsQuery]);
  if (skillsRes.error || !skillsRes.data) return [];

  const catMap = new Map(
    ((catsRes.data ?? []) as SkillCategory[]).map((cat) => [cat.id, cat])
  );

  return (skillsRes.data as SkillItem[]).map((skill) => ({
    ...skill,
    category: skill.category_id ? catMap.get(skill.category_id) ?? null : null,
  }));
}

export async function getLearningItems(options?: {
  includeUnpublished?: boolean;
}): Promise<LearningItem[]> {
  const includeUnpublished = Boolean(options?.includeUnpublished);
  const client = await getReadableClient(includeUnpublished);
  if (!client) return [];

  let query = client
    .from("learning_items")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (!includeUnpublished) {
    query = query.eq("is_published", true);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data as LearningItem[];
}

export async function checkExtensionTablesReady(): Promise<{
  ready: boolean;
  missingTables: string[];
  reason: "env_missing" | "tables_missing" | null;
}> {
  const { configured } = getSupabasePublicConfig();
  const tables = [
    "about_profile",
    "education_entries",
    "skill_categories",
    "skills",
    "learning_items",
  ] as const;

  if (!configured) {
    return { ready: false, missingTables: [...tables], reason: "env_missing" };
  }

  const client = await getReadableClient(true);
  if (!client) {
    return { ready: false, missingTables: [...tables], reason: "env_missing" };
  }

  const missing: string[] = [];
  await Promise.all(
    tables.map(async (table) => {
      const { error } = await client.from(table).select("*", { count: "exact", head: true });
      if (error) missing.push(table);
    })
  );

  return {
    ready: missing.length === 0,
    missingTables: missing,
    reason: missing.length === 0 ? null : "tables_missing",
  };
}

const DEFAULT_SPOTIFY_SETTINGS: SpotifyPlaylistSettings = {
  id: true,
  title: "Blur",
  subtitle: "A collection of my favourite sounds.",
  playlist_url: "",
  artwork_media_id: null,
  artwork_url: "",
  is_published: true,
  updated_at: new Date().toISOString(),
  artwork_media: null,
};

export async function getSpotifyPlaylistSettings(options?: {
  includeUnpublished?: boolean;
}): Promise<SpotifyPlaylistSettings | null> {
  const includeUnpublished = Boolean(options?.includeUnpublished);
  const client = await getReadableClient(includeUnpublished);
  if (!client) {
    return includeUnpublished ? DEFAULT_SPOTIFY_SETTINGS : DEFAULT_SPOTIFY_SETTINGS;
  }

  let query = client.from("spotify_playlist_settings").select("*").eq("id", true);
  if (!includeUnpublished) {
    query = query.eq("is_published", true);
  }

  const { data, error } = await query.maybeSingle();
  if (error) {
    return includeUnpublished ? DEFAULT_SPOTIFY_SETTINGS : null;
  }
  if (!data) {
    return includeUnpublished ? DEFAULT_SPOTIFY_SETTINGS : null;
  }

  let artworkMedia: MediaItem | null = null;
  if (data.artwork_media_id) {
    const { data: mediaRow } = await client
      .from("media_items")
      .select("*")
      .eq("id", data.artwork_media_id)
      .maybeSingle();
    artworkMedia = (mediaRow as MediaItem | null) ?? null;
  }

  return {
    ...(data as SpotifyPlaylistSettings),
    artwork_media: artworkMedia,
  };
}

export async function getPersonalInterests(options?: {
  includeUnpublished?: boolean;
}): Promise<PersonalInterestItem[]> {
  const includeUnpublished = Boolean(options?.includeUnpublished);
  const client = await getReadableClient(includeUnpublished);
  if (!client) return [];

  let query = client
    .from("personal_interests")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (!includeUnpublished) {
    query = query.eq("is_published", true);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  const rows = data as PersonalInterestItem[];
  const mediaIds = Array.from(
    new Set(rows.map((item) => item.cover_media_id).filter(Boolean) as string[])
  );

  let mediaMap = new Map<string, MediaItem>();
  if (mediaIds.length > 0) {
    const { data: mediaRows } = await client
      .from("media_items")
      .select("*")
      .in("id", mediaIds);
    mediaMap = new Map(((mediaRows ?? []) as MediaItem[]).map((m) => [m.id, m]));
  }

  return rows.map((item) => ({
    ...item,
    rating: item.rating !== null && item.rating !== undefined ? Number(item.rating) : null,
    cover_media: item.cover_media_id ? mediaMap.get(item.cover_media_id) ?? null : null,
  }));
}

export async function checkInterestsTablesReady(): Promise<{
  ready: boolean;
  missingTables: string[];
  reason: "env_missing" | "tables_missing" | null;
}> {
  const { configured } = getSupabasePublicConfig();
  const tables = ["spotify_playlist_settings", "personal_interests"] as const;

  if (!configured) {
    return { ready: false, missingTables: [...tables], reason: "env_missing" };
  }

  const client = await getReadableClient(true);
  if (!client) {
    return { ready: false, missingTables: [...tables], reason: "env_missing" };
  }

  const missing: string[] = [];
  await Promise.all(
    tables.map(async (table) => {
      const { error } = await client.from(table).select("*", { count: "exact", head: true });
      if (error) missing.push(table);
    })
  );

  return {
    ready: missing.length === 0,
    missingTables: missing,
    reason: missing.length === 0 ? null : "tables_missing",
  };
}

export async function getBlurReels(options?: {
  includeUnselected?: boolean;
}): Promise<BlurReel[]> {
  const includeUnselected = Boolean(options?.includeUnselected);
  const client = await getReadableClient(includeUnselected);
  if (!client) return [];

  let query = client
    .from("blur_reels")
    .select("*")
    .order("display_order", { ascending: true })
    .order("posted_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (!includeUnselected) {
    query = query.eq("is_selected", true).eq("is_published", true).limit(15);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data as BlurReel[];
}

export async function checkBlurTablesReady(): Promise<{
  ready: boolean;
  missingTables: string[];
  reason: "env_missing" | "tables_missing" | null;
}> {
  const { configured } = getSupabasePublicConfig();
  const tables = ["blur_reels"] as const;

  if (!configured) {
    return { ready: false, missingTables: [...tables], reason: "env_missing" };
  }

  const client = await getReadableClient(true);
  if (!client) {
    return { ready: false, missingTables: [...tables], reason: "env_missing" };
  }

  const { error } = await client.from("blur_reels").select("*", { count: "exact", head: true });
  if (error) {
    return { ready: false, missingTables: [...tables], reason: "tables_missing" };
  }

  return { ready: true, missingTables: [], reason: null };
}

export async function checkMediaSectionMigrationReady(): Promise<{
  ready: boolean;
  reason: "env_missing" | "migration_missing" | null;
}> {
  const { configured } = getSupabasePublicConfig();
  if (!configured) return { ready: false, reason: "env_missing" };

  const client = await getReadableClient(true);
  if (!client) return { ready: false, reason: "env_missing" };

  const { error } = await client
    .from("media_items")
    .select("assigned_section, visibility_status")
    .limit(1);

  if (error) return { ready: false, reason: "migration_missing" };
  return { ready: true, reason: null };
}

export async function getGrindProfiles(options?: {
  includeHidden?: boolean;
}): Promise<GrindProfile[]> {
  const includeHidden = Boolean(options?.includeHidden);
  const client = await getReadableClient(includeHidden);
  if (!client) return [];

  let query = client
    .from("grind_profiles")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (!includeHidden) {
    query = query.eq("is_visible", true);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return (data as GrindProfile[]).map((row) => ({
    ...row,
    extra_stats:
      row.extra_stats && typeof row.extra_stats === "object" && !Array.isArray(row.extra_stats)
        ? row.extra_stats
        : {},
  }));
}

export async function checkGrindTableReady(): Promise<{
  ready: boolean;
  reason: "env_missing" | "table_missing" | null;
}> {
  const { configured } = getSupabasePublicConfig();
  if (!configured) return { ready: false, reason: "env_missing" };

  const client = await getReadableClient(true);
  if (!client) return { ready: false, reason: "env_missing" };

  const { error } = await client
    .from("grind_profiles")
    .select("*", { count: "exact", head: true });

  if (error) return { ready: false, reason: "table_missing" };
  return { ready: true, reason: null };
}
