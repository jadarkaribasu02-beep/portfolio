-- ============================================================================
-- Personal Portfolio & Dynamic Media Library CMS — Complete Supabase Setup
-- Hardened per Supabase Postgres Best Practices (RLS initPlan, private helper
-- schema, single permissive policy per role/action, full FK indexing).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Private non-exposed schema for internal security helpers
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

-- ----------------------------------------------------------------------------
-- 1. Admin authorization registry
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = (SELECT auth.uid())
  );
$$;

REVOKE EXECUTE ON FUNCTION private.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

-- Clean up legacy public.is_admin() if previously installed
DROP FUNCTION IF EXISTS public.is_admin() CASCADE;

-- Updated-at trigger helper with immutable search_path
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Media Categories (Personal, Hackathons, College Events, Projects, etc.)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.media_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  color text NOT NULL DEFAULT '#6366F1',
  icon text NOT NULL DEFAULT 'sparkles',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_media_categories_updated_at ON public.media_categories;
CREATE TRIGGER trg_media_categories_updated_at
  BEFORE UPDATE ON public.media_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Media Items (Photos, Videos, Certificates, Documentation)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.media_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  caption text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  media_type text NOT NULL CHECK (media_type IN ('image', 'video', 'document')),
  mime_type text NOT NULL,
  file_name text NOT NULL,
  file_size bigint NOT NULL DEFAULT 0,
  storage_bucket text NOT NULL DEFAULT 'portfolio-media',
  storage_path text NOT NULL UNIQUE,
  public_url text NOT NULL,
  thumbnail_path text,
  thumbnail_url text,
  width integer,
  height integer,
  duration_seconds real,
  category_id uuid REFERENCES public.media_categories(id) ON DELETE SET NULL,
  tags text[] NOT NULL DEFAULT '{}',
  captured_at timestamptz,
  is_published boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_media_items_published_created
  ON public.media_items (is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_items_category
  ON public.media_items (category_id);
CREATE INDEX IF NOT EXISTS idx_media_items_type
  ON public.media_items (media_type);
CREATE INDEX IF NOT EXISTS idx_media_items_uploaded_by
  ON public.media_items (uploaded_by);
CREATE INDEX IF NOT EXISTS idx_media_items_tags
  ON public.media_items USING GIN (tags);

DROP TRIGGER IF EXISTS trg_media_items_updated_at ON public.media_items;
CREATE TRIGGER trg_media_items_updated_at
  BEFORE UPDATE ON public.media_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Albums (Unlimited dynamic albums with cover photo, event date, tags)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  cover_media_id uuid REFERENCES public.media_items(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.media_categories(id) ON DELETE SET NULL,
  tags text[] NOT NULL DEFAULT '{}',
  event_date date,
  location text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_albums_published_date
  ON public.albums (is_published, event_date DESC NULLS LAST, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_albums_category
  ON public.albums (category_id);
CREATE INDEX IF NOT EXISTS idx_albums_cover_media
  ON public.albums (cover_media_id);
CREATE INDEX IF NOT EXISTS idx_albums_tags
  ON public.albums USING GIN (tags);

DROP TRIGGER IF EXISTS trg_albums_updated_at ON public.albums;
CREATE TRIGGER trg_albums_updated_at
  BEFORE UPDATE ON public.albums
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Album <-> Media Many-to-Many Join Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.album_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id uuid NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES public.media_items(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (album_id, media_id)
);

CREATE INDEX IF NOT EXISTS idx_album_media_album
  ON public.album_media (album_id, sort_order, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_album_media_media
  ON public.album_media (media_id);

-- ----------------------------------------------------------------------------
-- 6. Projects (Each project owns its own structured media collection)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  tagline text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  tech_stack text[] NOT NULL DEFAULT '{}',
  github_url text NOT NULL DEFAULT '',
  live_demo_url text NOT NULL DEFAULT '',
  cover_media_id uuid REFERENCES public.media_items(id) ON DELETE SET NULL,
  category_label text NOT NULL DEFAULT 'Engineering Project',
  event_date date,
  featured boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_published_sort
  ON public.projects (is_published, featured DESC, sort_order, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_cover_media
  ON public.projects (cover_media_id);

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Project <-> Media Join Table with Role Classification
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES public.media_items(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'screenshot' CHECK (
    role IN (
      'cover',
      'screenshot',
      'development',
      'presentation',
      'demo_video',
      'documentation',
      'certificate',
      'other'
    )
  ),
  caption_override text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, media_id, role)
);

CREATE INDEX IF NOT EXISTS idx_project_media_project
  ON public.project_media (project_id, role, sort_order, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_media_media
  ON public.project_media (media_id);

-- ----------------------------------------------------------------------------
-- 8. Dynamic Site Profile (Owner bio, links, resume, avatar managed in CMS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_profile (
  id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
  owner_name text NOT NULL DEFAULT 'Portfolio Owner',
  headline text NOT NULL DEFAULT 'Builder, Developer & Visual Storyteller',
  subheadline text NOT NULL DEFAULT 'Crafting impactful software systems while documenting hackathons, engineering journeys, and creative memories.',
  bio text NOT NULL DEFAULT 'Welcome to my living portfolio. Every project showcase, event album, photograph, video demo, and certificate here is dynamically published from my personal media CMS.',
  location text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  github_url text NOT NULL DEFAULT '',
  linkedin_url text NOT NULL DEFAULT '',
  website_url text NOT NULL DEFAULT '',
  availability_text text NOT NULL DEFAULT 'Open to collaborations & engineering opportunities',
  avatar_media_id uuid REFERENCES public.media_items(id) ON DELETE SET NULL,
  resume_media_id uuid REFERENCES public.media_items(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_site_profile_avatar_media
  ON public.site_profile (avatar_media_id);
CREATE INDEX IF NOT EXISTS idx_site_profile_resume_media
  ON public.site_profile (resume_media_id);

DROP TRIGGER IF EXISTS trg_site_profile_updated_at ON public.site_profile;
CREATE TRIGGER trg_site_profile_updated_at
  BEFORE UPDATE ON public.site_profile
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.album_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_media ENABLE ROW LEVEL SECURITY;

-- admin_users
DROP POLICY IF EXISTS "Admins can read admin_users" ON public.admin_users;
CREATE POLICY "Admins can read admin_users"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT private.is_admin()));

-- site_profile
DROP POLICY IF EXISTS "Public can read site_profile" ON public.site_profile;
CREATE POLICY "Public can read site_profile"
  ON public.site_profile FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can insert site_profile" ON public.site_profile;
CREATE POLICY "Admins can insert site_profile"
  ON public.site_profile FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update site_profile" ON public.site_profile;
CREATE POLICY "Admins can update site_profile"
  ON public.site_profile FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- media_categories
DROP POLICY IF EXISTS "Public can read media_categories" ON public.media_categories;
CREATE POLICY "Public can read media_categories"
  ON public.media_categories FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can manage media_categories" ON public.media_categories;
DROP POLICY IF EXISTS "Admins can insert media_categories" ON public.media_categories;
CREATE POLICY "Admins can insert media_categories"
  ON public.media_categories FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update media_categories" ON public.media_categories;
CREATE POLICY "Admins can update media_categories"
  ON public.media_categories FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete media_categories" ON public.media_categories;
CREATE POLICY "Admins can delete media_categories"
  ON public.media_categories FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- media_items
DROP POLICY IF EXISTS "Public can view published media_items" ON public.media_items;
DROP POLICY IF EXISTS "Anon can view published media_items" ON public.media_items;
CREATE POLICY "Anon can view published media_items"
  ON public.media_items FOR SELECT
  TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin media_items" ON public.media_items;
CREATE POLICY "Authenticated can view published or admin media_items"
  ON public.media_items FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert media_items" ON public.media_items;
CREATE POLICY "Admins can insert media_items"
  ON public.media_items FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update media_items" ON public.media_items;
CREATE POLICY "Admins can update media_items"
  ON public.media_items FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete media_items" ON public.media_items;
CREATE POLICY "Admins can delete media_items"
  ON public.media_items FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- albums
DROP POLICY IF EXISTS "Public can view published albums" ON public.albums;
DROP POLICY IF EXISTS "Anon can view published albums" ON public.albums;
CREATE POLICY "Anon can view published albums"
  ON public.albums FOR SELECT
  TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin albums" ON public.albums;
CREATE POLICY "Authenticated can view published or admin albums"
  ON public.albums FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert albums" ON public.albums;
CREATE POLICY "Admins can insert albums"
  ON public.albums FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update albums" ON public.albums;
CREATE POLICY "Admins can update albums"
  ON public.albums FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete albums" ON public.albums;
CREATE POLICY "Admins can delete albums"
  ON public.albums FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- album_media
DROP POLICY IF EXISTS "Public can view published album_media" ON public.album_media;
DROP POLICY IF EXISTS "Anon can view published album_media" ON public.album_media;
CREATE POLICY "Anon can view published album_media"
  ON public.album_media FOR SELECT
  TO anon
  USING (
    EXISTS (SELECT 1 FROM public.albums a WHERE a.id = album_id AND a.is_published = true)
    AND EXISTS (SELECT 1 FROM public.media_items m WHERE m.id = media_id AND m.is_published = true)
  );

DROP POLICY IF EXISTS "Authenticated can view published or admin album_media" ON public.album_media;
CREATE POLICY "Authenticated can view published or admin album_media"
  ON public.album_media FOR SELECT
  TO authenticated
  USING (
    (SELECT private.is_admin())
    OR (
      EXISTS (SELECT 1 FROM public.albums a WHERE a.id = album_id AND a.is_published = true)
      AND EXISTS (SELECT 1 FROM public.media_items m WHERE m.id = media_id AND m.is_published = true)
    )
  );

DROP POLICY IF EXISTS "Admins can manage album_media" ON public.album_media;
DROP POLICY IF EXISTS "Admins can insert album_media" ON public.album_media;
CREATE POLICY "Admins can insert album_media"
  ON public.album_media FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update album_media" ON public.album_media;
CREATE POLICY "Admins can update album_media"
  ON public.album_media FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete album_media" ON public.album_media;
CREATE POLICY "Admins can delete album_media"
  ON public.album_media FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- projects
DROP POLICY IF EXISTS "Public can view published projects" ON public.projects;
DROP POLICY IF EXISTS "Anon can view published projects" ON public.projects;
CREATE POLICY "Anon can view published projects"
  ON public.projects FOR SELECT
  TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin projects" ON public.projects;
CREATE POLICY "Authenticated can view published or admin projects"
  ON public.projects FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert projects" ON public.projects;
CREATE POLICY "Admins can insert projects"
  ON public.projects FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update projects" ON public.projects;
CREATE POLICY "Admins can update projects"
  ON public.projects FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete projects" ON public.projects;
CREATE POLICY "Admins can delete projects"
  ON public.projects FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- project_media
DROP POLICY IF EXISTS "Public can view published project_media" ON public.project_media;
DROP POLICY IF EXISTS "Anon can view published project_media" ON public.project_media;
CREATE POLICY "Anon can view published project_media"
  ON public.project_media FOR SELECT
  TO anon
  USING (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.is_published = true)
    AND EXISTS (SELECT 1 FROM public.media_items m WHERE m.id = media_id AND m.is_published = true)
  );

DROP POLICY IF EXISTS "Authenticated can view published or admin project_media" ON public.project_media;
CREATE POLICY "Authenticated can view published or admin project_media"
  ON public.project_media FOR SELECT
  TO authenticated
  USING (
    (SELECT private.is_admin())
    OR (
      EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.is_published = true)
      AND EXISTS (SELECT 1 FROM public.media_items m WHERE m.id = media_id AND m.is_published = true)
    )
  );

DROP POLICY IF EXISTS "Admins can manage project_media" ON public.project_media;
DROP POLICY IF EXISTS "Admins can insert project_media" ON public.project_media;
CREATE POLICY "Admins can insert project_media"
  ON public.project_media FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update project_media" ON public.project_media;
CREATE POLICY "Admins can update project_media"
  ON public.project_media FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete project_media" ON public.project_media;
CREATE POLICY "Admins can delete project_media"
  ON public.project_media FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- ----------------------------------------------------------------------------
-- 10. Storage Bucket & Storage Policies
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio-media',
  'portfolio-media',
  true,
  262144000,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'image/svg+xml',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/x-m4v',
    'application/pdf',
    'text/markdown',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can read published portfolio media" ON storage.objects;
DROP POLICY IF EXISTS "Anon can read published portfolio media" ON storage.objects;
CREATE POLICY "Anon can read published portfolio media"
  ON storage.objects FOR SELECT
  TO anon
  USING (
    bucket_id = 'portfolio-media'
    AND EXISTS (
      SELECT 1
      FROM public.media_items m
      WHERE (m.storage_path = name OR m.thumbnail_path = name)
        AND m.is_published = true
    )
  );

DROP POLICY IF EXISTS "Authenticated can read published or admin portfolio media" ON storage.objects;
CREATE POLICY "Authenticated can read published or admin portfolio media"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'portfolio-media'
    AND (
      (SELECT private.is_admin())
      OR EXISTS (
        SELECT 1
        FROM public.media_items m
        WHERE (m.storage_path = name OR m.thumbnail_path = name)
          AND m.is_published = true
      )
    )
  );

DROP POLICY IF EXISTS "Admins can upload portfolio media" ON storage.objects;
CREATE POLICY "Admins can upload portfolio media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'portfolio-media' AND (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update portfolio media" ON storage.objects;
CREATE POLICY "Admins can update portfolio media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'portfolio-media' AND (SELECT private.is_admin()))
  WITH CHECK (bucket_id = 'portfolio-media' AND (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete portfolio media" ON storage.objects;
CREATE POLICY "Admins can delete portfolio media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'portfolio-media' AND (SELECT private.is_admin()));

-- ----------------------------------------------------------------------------
-- 11. Default Structural Taxonomy (Categories & Initial Profile Row Only)
--     Note: Zero fake sample photos or placeholder media items are seeded.
-- ----------------------------------------------------------------------------
INSERT INTO public.site_profile (id)
VALUES (true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.media_categories (name, slug, description, color, icon, sort_order)
VALUES
  ('Personal', 'personal', 'Personal photographs and everyday creative memories', '#6366F1', 'camera', 1),
  ('Hackathons', 'hackathons', 'Hackathon sprints, demos, pitches, and team moments', '#EC4899', 'trophy', 2),
  ('College Events', 'college-events', 'Campus fests, tech clubs, and student community highlights', '#8B5CF6', 'calendar', 3),
  ('Projects', 'projects', 'Application screenshots, architecture diagrams, and demo videos', '#0EA5E9', 'code', 4),
  ('Presentations', 'presentations', 'Technical talks, slide decks, and stage presentations', '#F59E0B', 'presentation', 5),
  ('Certificates & Achievements', 'certificates', 'Verified certificates, awards, and competition honors', '#10B981', 'award', 6),
  ('Internships', 'internships', 'Industry experience, team collaborations, and milestones', '#3B82F6', 'briefcase', 7),
  ('Workshops & Seminars', 'workshops', 'Hands-on workshops, bootcamps, and seminar memories', '#14B8A6', 'sparkles', 8)
ON CONFLICT (slug) DO NOTHING;


-- ============================================================================
-- 12. Dynamic About Me, Education, Skills & Current Learning CMS (002)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.about_profile (
  id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
  headline text NOT NULL DEFAULT '',
  personal_intro text NOT NULL DEFAULT '',
  interests text[] NOT NULL DEFAULT '{}',
  career_goals text NOT NULL DEFAULT '',
  current_focus text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_about_profile_updated_at ON public.about_profile;
CREATE TRIGGER trg_about_profile_updated_at
  BEFORE UPDATE ON public.about_profile
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.education_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution text NOT NULL,
  degree text NOT NULL,
  field_of_study text NOT NULL DEFAULT '',
  start_year text NOT NULL DEFAULT '',
  end_year text NOT NULL DEFAULT '',
  grade text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  is_current boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_education_entries_published_sort
  ON public.education_entries (is_published, sort_order, created_at DESC);

DROP TRIGGER IF EXISTS trg_education_entries_updated_at ON public.education_entries;
CREATE TRIGGER trg_education_entries_updated_at
  BEFORE UPDATE ON public.education_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.skill_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'code',
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_skill_categories_published_sort
  ON public.skill_categories (is_published, sort_order, name);

DROP TRIGGER IF EXISTS trg_skill_categories_updated_at ON public.skill_categories;
CREATE TRIGGER trg_skill_categories_updated_at
  BEFORE UPDATE ON public.skill_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category_id uuid REFERENCES public.skill_categories(id) ON DELETE SET NULL,
  proficiency_level text,
  icon text NOT NULL DEFAULT 'sparkles',
  description text NOT NULL DEFAULT '',
  is_featured boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_skills_category
  ON public.skills (category_id);
CREATE INDEX IF NOT EXISTS idx_skills_published_sort
  ON public.skills (is_published, sort_order, name);

DROP TRIGGER IF EXISTS trg_skills_updated_at ON public.skills;
CREATE TRIGGER trg_skills_updated_at
  BEFORE UPDATE ON public.skills
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.learning_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category_label text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (
    status IN ('exploring', 'active', 'building', 'completed')
  ),
  description text NOT NULL DEFAULT '',
  resource_url text NOT NULL DEFAULT '',
  started_label text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_learning_items_published_sort
  ON public.learning_items (is_published, sort_order, created_at DESC);

DROP TRIGGER IF EXISTS trg_learning_items_updated_at ON public.learning_items;
CREATE TRIGGER trg_learning_items_updated_at
  BEFORE UPDATE ON public.learning_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT ON TABLE
  public.about_profile,
  public.education_entries,
  public.skill_categories,
  public.skills,
  public.learning_items
TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON TABLE
  public.about_profile,
  public.education_entries,
  public.skill_categories,
  public.skills,
  public.learning_items
TO authenticated;

ALTER TABLE public.about_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anon can view published about_profile" ON public.about_profile;
CREATE POLICY "Anon can view published about_profile"
  ON public.about_profile FOR SELECT TO anon USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin about_profile" ON public.about_profile;
CREATE POLICY "Authenticated can view published or admin about_profile"
  ON public.about_profile FOR SELECT TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert about_profile" ON public.about_profile;
CREATE POLICY "Admins can insert about_profile"
  ON public.about_profile FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update about_profile" ON public.about_profile;
CREATE POLICY "Admins can update about_profile"
  ON public.about_profile FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete about_profile" ON public.about_profile;
CREATE POLICY "Admins can delete about_profile"
  ON public.about_profile FOR DELETE TO authenticated
  USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Anon can view published education_entries" ON public.education_entries;
CREATE POLICY "Anon can view published education_entries"
  ON public.education_entries FOR SELECT TO anon USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin education_entries" ON public.education_entries;
CREATE POLICY "Authenticated can view published or admin education_entries"
  ON public.education_entries FOR SELECT TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert education_entries" ON public.education_entries;
CREATE POLICY "Admins can insert education_entries"
  ON public.education_entries FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update education_entries" ON public.education_entries;
CREATE POLICY "Admins can update education_entries"
  ON public.education_entries FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete education_entries" ON public.education_entries;
CREATE POLICY "Admins can delete education_entries"
  ON public.education_entries FOR DELETE TO authenticated
  USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Anon can view published skill_categories" ON public.skill_categories;
CREATE POLICY "Anon can view published skill_categories"
  ON public.skill_categories FOR SELECT TO anon USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin skill_categories" ON public.skill_categories;
CREATE POLICY "Authenticated can view published or admin skill_categories"
  ON public.skill_categories FOR SELECT TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert skill_categories" ON public.skill_categories;
CREATE POLICY "Admins can insert skill_categories"
  ON public.skill_categories FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update skill_categories" ON public.skill_categories;
CREATE POLICY "Admins can update skill_categories"
  ON public.skill_categories FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete skill_categories" ON public.skill_categories;
CREATE POLICY "Admins can delete skill_categories"
  ON public.skill_categories FOR DELETE TO authenticated
  USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Anon can view published skills" ON public.skills;
CREATE POLICY "Anon can view published skills"
  ON public.skills FOR SELECT TO anon USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin skills" ON public.skills;
CREATE POLICY "Authenticated can view published or admin skills"
  ON public.skills FOR SELECT TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert skills" ON public.skills;
CREATE POLICY "Admins can insert skills"
  ON public.skills FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update skills" ON public.skills;
CREATE POLICY "Admins can update skills"
  ON public.skills FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete skills" ON public.skills;
CREATE POLICY "Admins can delete skills"
  ON public.skills FOR DELETE TO authenticated
  USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Anon can view published learning_items" ON public.learning_items;
CREATE POLICY "Anon can view published learning_items"
  ON public.learning_items FOR SELECT TO anon USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin learning_items" ON public.learning_items;
CREATE POLICY "Authenticated can view published or admin learning_items"
  ON public.learning_items FOR SELECT TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert learning_items" ON public.learning_items;
CREATE POLICY "Admins can insert learning_items"
  ON public.learning_items FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update learning_items" ON public.learning_items;
CREATE POLICY "Admins can update learning_items"
  ON public.learning_items FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete learning_items" ON public.learning_items;
CREATE POLICY "Admins can delete learning_items"
  ON public.learning_items FOR DELETE TO authenticated
  USING ((SELECT private.is_admin()));

INSERT INTO public.about_profile (
  id, headline, personal_intro, interests, career_goals, current_focus, is_published
)
VALUES (
  true,
  'Computer Science & Engineering Student',
  'I am a Computer Science Engineering student at JIT Davanagere who enjoys coding, web development, solving Data Structures & Algorithms problems, and building practical software projects.',
  ARRAY['Web Development', 'Data Structures & Algorithms', 'Full-Stack Engineering', 'Building Real-World Projects'],
  'Grow as a software engineer creating dependable, human-centered web applications and scalable backend architectures.',
  'Strengthening DSA problem-solving alongside full-stack Next.js, TypeScript, and PostgreSQL development.',
  true
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.education_entries (
  institution, degree, field_of_study, start_year, end_year, location, description, is_current, is_published, sort_order
)
SELECT
  'JIT Davanagere',
  'Bachelor of Engineering (B.E.)',
  'Computer Science & Engineering',
  '2023',
  '2027',
  'Davanagere, Karnataka',
  'Studying core computer science foundations, data structures, algorithms, database systems, and full-stack software development.',
  true,
  true,
  1
WHERE NOT EXISTS (SELECT 1 FROM public.education_entries);

INSERT INTO public.skill_categories (name, slug, description, icon, sort_order, is_published)
VALUES
  ('Programming Languages', 'programming-languages', 'Core languages for algorithms and application logic', 'terminal', 1, true),
  ('Frontend Development', 'frontend-development', 'Interfaces, component architecture, and responsive styling', 'layout', 2, true),
  ('Backend Development', 'backend-development', 'APIs, authentication, and server-side architecture', 'server', 3, true),
  ('Databases', 'databases', 'Relational data modeling, SQL, and cloud storage', 'database', 4, true),
  ('Tools & Technologies', 'tools-technologies', 'Developer workflow, version control, and deployment tools', 'wrench', 5, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.learning_items (title, category_label, status, description, started_label, is_published, sort_order)
SELECT
  'Data Structures & Algorithms',
  'Problem Solving',
  'active',
  'Practicing trees, graphs, dynamic programming, and clean algorithmic problem-solving.',
  'Ongoing',
  true,
  1
WHERE NOT EXISTS (SELECT 1 FROM public.learning_items);

INSERT INTO public.learning_items (title, category_label, status, description, started_label, is_published, sort_order)
SELECT
  'Full-Stack Next.js & Supabase',
  'Web Development',
  'building',
  'Designing database-backed applications with PostgreSQL, Row Level Security, and App Router.',
  'Ongoing',
  true,
  2
WHERE NOT EXISTS (SELECT 1 FROM public.learning_items WHERE title = 'Full-Stack Next.js & Supabase');

-- ============================================================================
-- 13. Things I Love CMS — Spotify Playlist & Personal Interests (003)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.spotify_playlist_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
  title text NOT NULL DEFAULT 'Blur',
  subtitle text NOT NULL DEFAULT 'A collection of my favourite sounds.',
  playlist_url text NOT NULL DEFAULT '',
  artwork_media_id uuid REFERENCES public.media_items(id) ON DELETE SET NULL,
  artwork_url text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_spotify_playlist_artwork_media
  ON public.spotify_playlist_settings (artwork_media_id);

DROP TRIGGER IF EXISTS trg_spotify_playlist_settings_updated_at ON public.spotify_playlist_settings;
CREATE TRIGGER trg_spotify_playlist_settings_updated_at
  BEFORE UPDATE ON public.spotify_playlist_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.personal_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT 'other' CHECK (
    category IN ('anime', 'music', 'movies_series', 'games', 'books', 'other')
  ),
  description text NOT NULL DEFAULT '',
  cover_media_id uuid REFERENCES public.media_items(id) ON DELETE SET NULL,
  cover_image_url text NOT NULL DEFAULT '',
  external_url text NOT NULL DEFAULT '',
  rating numeric(3,1) CHECK (rating IS NULL OR (rating >= 0 AND rating <= 10)),
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_personal_interests_published_sort
  ON public.personal_interests (is_published, sort_order, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_personal_interests_category
  ON public.personal_interests (category);
CREATE INDEX IF NOT EXISTS idx_personal_interests_cover_media
  ON public.personal_interests (cover_media_id);

DROP TRIGGER IF EXISTS trg_personal_interests_updated_at ON public.personal_interests;
CREATE TRIGGER trg_personal_interests_updated_at
  BEFORE UPDATE ON public.personal_interests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT ON TABLE
  public.spotify_playlist_settings,
  public.personal_interests
TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON TABLE
  public.spotify_playlist_settings,
  public.personal_interests
TO authenticated;

ALTER TABLE public.spotify_playlist_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal_interests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anon can view published spotify_playlist_settings" ON public.spotify_playlist_settings;
CREATE POLICY "Anon can view published spotify_playlist_settings"
  ON public.spotify_playlist_settings FOR SELECT TO anon USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin spotify_playlist_settings" ON public.spotify_playlist_settings;
CREATE POLICY "Authenticated can view published or admin spotify_playlist_settings"
  ON public.spotify_playlist_settings FOR SELECT TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert spotify_playlist_settings" ON public.spotify_playlist_settings;
CREATE POLICY "Admins can insert spotify_playlist_settings"
  ON public.spotify_playlist_settings FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update spotify_playlist_settings" ON public.spotify_playlist_settings;
CREATE POLICY "Admins can update spotify_playlist_settings"
  ON public.spotify_playlist_settings FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete spotify_playlist_settings" ON public.spotify_playlist_settings;
CREATE POLICY "Admins can delete spotify_playlist_settings"
  ON public.spotify_playlist_settings FOR DELETE TO authenticated
  USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Anon can view published personal_interests" ON public.personal_interests;
CREATE POLICY "Anon can view published personal_interests"
  ON public.personal_interests FOR SELECT TO anon USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin personal_interests" ON public.personal_interests;
CREATE POLICY "Authenticated can view published or admin personal_interests"
  ON public.personal_interests FOR SELECT TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert personal_interests" ON public.personal_interests;
CREATE POLICY "Admins can insert personal_interests"
  ON public.personal_interests FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update personal_interests" ON public.personal_interests;
CREATE POLICY "Admins can update personal_interests"
  ON public.personal_interests FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete personal_interests" ON public.personal_interests;
CREATE POLICY "Admins can delete personal_interests"
  ON public.personal_interests FOR DELETE TO authenticated
  USING ((SELECT private.is_admin()));

INSERT INTO public.spotify_playlist_settings (id, title, subtitle, playlist_url, is_published)
VALUES (true, 'Blur', 'A collection of my favourite sounds.', '', true)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 14. Blur (Instagram Reels CMS) + Section-Scoped Media & Gallery (004)
-- ============================================================================

ALTER TABLE public.media_items
  ADD COLUMN IF NOT EXISTS visibility_status text,
  ADD COLUMN IF NOT EXISTS assigned_section text,
  ADD COLUMN IF NOT EXISTS assigned_entity_id uuid;

UPDATE public.media_items
SET visibility_status = CASE WHEN is_published THEN 'published' ELSE 'draft' END
WHERE visibility_status IS NULL;

UPDATE public.media_items m
SET assigned_section = 'projects'
WHERE assigned_section IS NULL
  AND (
    EXISTS (SELECT 1 FROM public.project_media pm WHERE pm.media_id = m.id)
    OR EXISTS (SELECT 1 FROM public.projects p WHERE p.cover_media_id = m.id)
  );

UPDATE public.media_items m
SET assigned_section = 'things_i_love'
WHERE assigned_section IS NULL
  AND (
    EXISTS (SELECT 1 FROM public.personal_interests pi WHERE pi.cover_media_id = m.id)
    OR EXISTS (SELECT 1 FROM public.spotify_playlist_settings sp WHERE sp.artwork_media_id = m.id)
  );

UPDATE public.media_items m
SET assigned_section = 'profile'
WHERE assigned_section IS NULL
  AND EXISTS (
    SELECT 1 FROM public.site_profile s
    WHERE s.avatar_media_id = m.id OR s.resume_media_id = m.id
  );

UPDATE public.media_items m
SET assigned_section = 'certificates'
WHERE assigned_section IS NULL
  AND (
    m.media_type = 'document'
    OR EXISTS (
      SELECT 1 FROM public.media_categories c
      WHERE c.id = m.category_id AND c.slug IN ('certificates', 'presentations')
    )
  );

UPDATE public.media_items m
SET assigned_section = 'gallery'
WHERE assigned_section IS NULL
  AND m.is_published = true;

UPDATE public.media_items
SET assigned_section = 'none'
WHERE assigned_section IS NULL;

ALTER TABLE public.media_items
  ALTER COLUMN visibility_status SET DEFAULT 'draft',
  ALTER COLUMN visibility_status SET NOT NULL,
  ALTER COLUMN assigned_section SET DEFAULT 'none',
  ALTER COLUMN assigned_section SET NOT NULL,
  ALTER COLUMN is_published SET DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'media_items_visibility_status_check'
      AND conrelid = 'public.media_items'::regclass
  ) THEN
    ALTER TABLE public.media_items
      ADD CONSTRAINT media_items_visibility_status_check
      CHECK (visibility_status IN ('draft', 'published', 'unpublished'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'media_items_assigned_section_check'
      AND conrelid = 'public.media_items'::regclass
  ) THEN
    ALTER TABLE public.media_items
      ADD CONSTRAINT media_items_assigned_section_check
      CHECK (assigned_section IN ('none', 'gallery', 'projects', 'things_i_love', 'certificates', 'albums', 'profile'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_media_items_section_visibility_sort
  ON public.media_items (assigned_section, visibility_status, sort_order, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_media_items_assigned_entity
  ON public.media_items (assigned_entity_id)
  WHERE assigned_entity_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.sync_media_visibility()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.visibility_status IS NULL THEN
      NEW.visibility_status := CASE WHEN COALESCE(NEW.is_published, false) THEN 'published' ELSE 'draft' END;
    END IF;
    NEW.is_published := (NEW.visibility_status = 'published');
    RETURN NEW;
  END IF;

  IF NEW.visibility_status IS DISTINCT FROM OLD.visibility_status THEN
    NEW.is_published := (NEW.visibility_status = 'published');
  ELSIF NEW.is_published IS DISTINCT FROM OLD.is_published THEN
    NEW.visibility_status := CASE WHEN NEW.is_published THEN 'published' ELSE 'unpublished' END;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_media_items_sync_visibility ON public.media_items;
CREATE TRIGGER trg_media_items_sync_visibility
  BEFORE INSERT OR UPDATE ON public.media_items
  FOR EACH ROW EXECUTE FUNCTION public.sync_media_visibility();

CREATE TABLE IF NOT EXISTS public.blur_reels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instagram_media_id text UNIQUE,
  reel_url text NOT NULL,
  thumbnail_url text NOT NULL DEFAULT '',
  caption text NOT NULL DEFAULT '',
  media_type text NOT NULL DEFAULT 'REELS',
  source text NOT NULL DEFAULT 'instagram_api' CHECK (source IN ('instagram_api', 'manual')),
  posted_at timestamptz,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  is_selected boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_blur_reels_public_order
  ON public.blur_reels (is_selected, is_published, display_order, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_blur_reels_fetched
  ON public.blur_reels (source, fetched_at DESC);

DROP TRIGGER IF EXISTS trg_blur_reels_updated_at ON public.blur_reels;
CREATE TRIGGER trg_blur_reels_updated_at
  BEFORE UPDATE ON public.blur_reels
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.enforce_max_blur_reels()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  selected_count integer;
BEGIN
  IF NEW.is_selected = true AND (TG_OP = 'INSERT' OR COALESCE(OLD.is_selected, false) = false) THEN
    SELECT count(*) INTO selected_count
    FROM public.blur_reels
    WHERE is_selected = true AND id <> NEW.id;

    IF selected_count >= 15 THEN
      RAISE EXCEPTION 'Maximum of 15 selected Reels reached for Blur. Deselect a Reel before selecting another.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_blur_reels_enforce_max ON public.blur_reels;
CREATE TRIGGER trg_blur_reels_enforce_max
  BEFORE INSERT OR UPDATE ON public.blur_reels
  FOR EACH ROW EXECUTE FUNCTION public.enforce_max_blur_reels();

GRANT SELECT ON TABLE public.blur_reels TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.blur_reels TO authenticated;

ALTER TABLE public.blur_reels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anon can view published selected blur_reels" ON public.blur_reels;
CREATE POLICY "Anon can view published selected blur_reels"
  ON public.blur_reels FOR SELECT TO anon
  USING (is_selected = true AND is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin blur_reels" ON public.blur_reels;
CREATE POLICY "Authenticated can view published or admin blur_reels"
  ON public.blur_reels FOR SELECT TO authenticated
  USING ((is_selected = true AND is_published = true) OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert blur_reels" ON public.blur_reels;
CREATE POLICY "Admins can insert blur_reels"
  ON public.blur_reels FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update blur_reels" ON public.blur_reels;
CREATE POLICY "Admins can update blur_reels"
  ON public.blur_reels FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete blur_reels" ON public.blur_reels;
CREATE POLICY "Admins can delete blur_reels"
  ON public.blur_reels FOR DELETE TO authenticated
  USING ((SELECT private.is_admin()));

CREATE TABLE IF NOT EXISTS public.instagram_connections (
  id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
  ig_user_id text NOT NULL DEFAULT '',
  ig_username text NOT NULL DEFAULT '',
  account_type text NOT NULL DEFAULT '',
  access_token_encrypted text NOT NULL DEFAULT '',
  token_expires_at timestamptz,
  last_synced_at timestamptz,
  last_sync_status text NOT NULL DEFAULT 'never' CHECK (last_sync_status IN ('never', 'success', 'error')),
  last_sync_error text NOT NULL DEFAULT '',
  next_page_cursor text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_instagram_connections_updated_at ON public.instagram_connections;
CREATE TRIGGER trg_instagram_connections_updated_at
  BEFORE UPDATE ON public.instagram_connections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.instagram_connections ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.instagram_connections FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.instagram_connections TO service_role;

NOTIFY pgrst, 'reload schema';
