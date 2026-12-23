export type MediaType = "image" | "video" | "document";

export type MediaVisibilityStatus = "draft" | "published" | "unpublished";

export type MediaSectionAssignment =
  | "none"
  | "gallery"
  | "projects"
  | "things_i_love"
  | "certificates"
  | "albums"
  | "profile";

export type ProjectMediaRole =
  | "cover"
  | "screenshot"
  | "development"
  | "presentation"
  | "demo_video"
  | "documentation"
  | "certificate"
  | "other";

export interface MediaCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  icon: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface MediaItem {
  id: string;
  title: string;
  caption: string;
  description: string;
  media_type: MediaType;
  mime_type: string;
  file_name: string;
  file_size: number;
  storage_bucket: string;
  storage_path: string;
  public_url: string;
  thumbnail_path: string | null;
  thumbnail_url: string | null;
  width: number | null;
  height: number | null;
  duration_seconds: number | null;
  category_id: string | null;
  tags: string[];
  captured_at: string | null;
  is_published: boolean;
  visibility_status?: MediaVisibilityStatus;
  assigned_section?: MediaSectionAssignment;
  assigned_entity_id?: string | null;
  is_featured: boolean;
  sort_order: number;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MediaItemEnriched extends MediaItem {
  category: MediaCategory | null;
  albums: Array<{ id: string; title: string; slug: string }>;
  projects: Array<{ id: string; title: string; slug: string; role: ProjectMediaRole }>;
}

export interface Album {
  id: string;
  title: string;
  slug: string;
  description: string;
  cover_media_id: string | null;
  category_id: string | null;
  tags: string[];
  event_date: string | null;
  location: string;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface AlbumWithDetails extends Album {
  category: MediaCategory | null;
  cover_media: MediaItem | null;
  media_count: number;
  photo_count: number;
  video_count: number;
  items?: MediaItemEnriched[];
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  tagline: string;
  description: string;
  tech_stack: string[];
  github_url: string;
  live_demo_url: string;
  cover_media_id: string | null;
  category_label: string;
  event_date: string | null;
  featured: boolean;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectMediaLink {
  id: string;
  project_id: string;
  media_id: string;
  role: ProjectMediaRole;
  caption_override: string;
  sort_order: number;
  created_at: string;
  media: MediaItem | null;
}

export interface ProjectWithDetails extends Project {
  cover_media: MediaItem | null;
  media_links: ProjectMediaLink[];
}

export interface SiteProfile {
  id: boolean;
  owner_name: string;
  headline: string;
  subheadline: string;
  bio: string;
  location: string;
  email: string;
  github_url: string;
  linkedin_url: string;
  website_url: string;
  availability_text: string;
  avatar_media_id: string | null;
  resume_media_id: string | null;
  updated_at: string;
  avatar_media?: MediaItem | null;
  resume_media?: MediaItem | null;
}

export interface SetupDiagnostics {
  envConfigured: boolean;
  serviceRoleConfigured: boolean;
  databaseReady: boolean;
  storageReady: boolean;
  hasAdmin: boolean;
  adminEmailRestriction: string | null;
  missingTables: string[];
  errorMessage: string | null;
}

export interface AboutProfile {
  id: boolean;
  headline: string;
  personal_intro: string;
  interests: string[];
  career_goals: string;
  current_focus: string;
  is_published: boolean;
  updated_at: string;
}

export interface EducationEntry {
  id: string;
  institution: string;
  degree: string;
  field_of_study: string;
  start_year: string;
  end_year: string;
  grade: string;
  location: string;
  description: string;
  is_current: boolean;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface SkillCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category_id: string | null;
  proficiency_level: string | null;
  icon: string;
  description: string;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  category?: SkillCategory | null;
}

export type LearningStatus = "exploring" | "active" | "building" | "completed";

export interface LearningItem {
  id: string;
  title: string;
  category_label: string;
  status: LearningStatus;
  description: string;
  resource_url: string;
  started_label: string;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type InterestCategory =
  | "anime"
  | "music"
  | "movies_series"
  | "games"
  | "books"
  | "other";

export interface SpotifyPlaylistSettings {
  id: boolean;
  title: string;
  subtitle: string;
  playlist_url: string;
  artwork_media_id: string | null;
  artwork_url: string;
  is_published: boolean;
  updated_at: string;
  artwork_media?: MediaItem | null;
}

export interface PersonalInterestItem {
  id: string;
  title: string;
  category: InterestCategory;
  description: string;
  cover_media_id: string | null;
  cover_image_url: string;
  external_url: string;
  rating: number | null;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  cover_media?: MediaItem | null;
}

export type BlurReelSource = "instagram_api" | "manual";

export interface BlurReel {
  id: string;
  instagram_media_id: string | null;
  reel_url: string;
  thumbnail_url: string;
  caption: string;
  media_type: string;
  source: BlurReelSource;
  posted_at: string | null;
  fetched_at: string;
  is_selected: boolean;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface InstagramConnectionSummary {
  connected: boolean;
  ig_username: string;
  account_type: string;
  token_expires_at: string | null;
  last_synced_at: string | null;
  last_sync_status: "never" | "success" | "error";
  last_sync_error: string;
  has_more_pages: boolean;
  oauth_configured: boolean;
  direct_token_configured: boolean;
  cron_configured: boolean;
  service_role_configured: boolean;
  redirect_uri: string;
}

export type GrindPlatformKey =
  | "geeksforgeeks"
  | "leetcode"
  | "codeforces"
  | "other";

export interface GrindProfile {
  id: string;
  platform: GrindPlatformKey;
  display_name: string;
  username: string;
  profile_url: string;
  tagline: string;
  rating: number | null;
  max_rating: number | null;
  rank_label: string;
  problems_solved: number | null;
  contests_count: number | null;
  extra_stats: Record<string, string | number>;
  is_visible: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}
