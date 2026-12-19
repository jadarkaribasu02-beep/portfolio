-- ============================================================================
-- Migration 002: Dynamic About Me, Education, Skills & Current Learning CMS
-- Non-destructive & idempotent: preserves all existing tables and data.
-- Safe to run standalone even if public.set_updated_at() or private.is_admin()
-- were not refreshed yet.
-- ============================================================================

-- Ensure helper prerequisites exist if this migration is run standalone
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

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

-- Guard: fail loudly with a clear message if base schema (admin_users / private.is_admin) is missing
DO $$
BEGIN
  IF to_regclass('public.admin_users') IS NULL OR to_regprocedure('private.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'Run supabase/setup.sql (or 001_initial_schema.sql) first before running 002_portfolio_cms_extensions.sql — public.admin_users and private.is_admin() are required for admin RLS policies.';
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 1. About Me Singleton Profile (Personal Intro, Interests, Goals, Focus)
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 2. Education Entries
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 3. Skill Categories
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 4. Skills
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 5. Current Learning Items
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 6. Explicit Data API Grants & Row Level Security (RLS)
--    Explicit grants ensure tables are exposed to PostgREST even on projects
--    with default Data API table grants disabled.
-- ----------------------------------------------------------------------------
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

-- about_profile
DROP POLICY IF EXISTS "Anon can view published about_profile" ON public.about_profile;
CREATE POLICY "Anon can view published about_profile"
  ON public.about_profile FOR SELECT
  TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin about_profile" ON public.about_profile;
CREATE POLICY "Authenticated can view published or admin about_profile"
  ON public.about_profile FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert about_profile" ON public.about_profile;
CREATE POLICY "Admins can insert about_profile"
  ON public.about_profile FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update about_profile" ON public.about_profile;
CREATE POLICY "Admins can update about_profile"
  ON public.about_profile FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete about_profile" ON public.about_profile;
CREATE POLICY "Admins can delete about_profile"
  ON public.about_profile FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- education_entries
DROP POLICY IF EXISTS "Anon can view published education_entries" ON public.education_entries;
CREATE POLICY "Anon can view published education_entries"
  ON public.education_entries FOR SELECT
  TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin education_entries" ON public.education_entries;
CREATE POLICY "Authenticated can view published or admin education_entries"
  ON public.education_entries FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert education_entries" ON public.education_entries;
CREATE POLICY "Admins can insert education_entries"
  ON public.education_entries FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update education_entries" ON public.education_entries;
CREATE POLICY "Admins can update education_entries"
  ON public.education_entries FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete education_entries" ON public.education_entries;
CREATE POLICY "Admins can delete education_entries"
  ON public.education_entries FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- skill_categories
DROP POLICY IF EXISTS "Anon can view published skill_categories" ON public.skill_categories;
CREATE POLICY "Anon can view published skill_categories"
  ON public.skill_categories FOR SELECT
  TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin skill_categories" ON public.skill_categories;
CREATE POLICY "Authenticated can view published or admin skill_categories"
  ON public.skill_categories FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert skill_categories" ON public.skill_categories;
CREATE POLICY "Admins can insert skill_categories"
  ON public.skill_categories FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update skill_categories" ON public.skill_categories;
CREATE POLICY "Admins can update skill_categories"
  ON public.skill_categories FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete skill_categories" ON public.skill_categories;
CREATE POLICY "Admins can delete skill_categories"
  ON public.skill_categories FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- skills
DROP POLICY IF EXISTS "Anon can view published skills" ON public.skills;
CREATE POLICY "Anon can view published skills"
  ON public.skills FOR SELECT
  TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin skills" ON public.skills;
CREATE POLICY "Authenticated can view published or admin skills"
  ON public.skills FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert skills" ON public.skills;
CREATE POLICY "Admins can insert skills"
  ON public.skills FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update skills" ON public.skills;
CREATE POLICY "Admins can update skills"
  ON public.skills FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete skills" ON public.skills;
CREATE POLICY "Admins can delete skills"
  ON public.skills FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- learning_items
DROP POLICY IF EXISTS "Anon can view published learning_items" ON public.learning_items;
CREATE POLICY "Anon can view published learning_items"
  ON public.learning_items FOR SELECT
  TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin learning_items" ON public.learning_items;
CREATE POLICY "Authenticated can view published or admin learning_items"
  ON public.learning_items FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert learning_items" ON public.learning_items;
CREATE POLICY "Admins can insert learning_items"
  ON public.learning_items FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update learning_items" ON public.learning_items;
CREATE POLICY "Admins can update learning_items"
  ON public.learning_items FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete learning_items" ON public.learning_items;
CREATE POLICY "Admins can delete learning_items"
  ON public.learning_items FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- ----------------------------------------------------------------------------
-- 7. Safe Non-Destructive Initial Records (only inserted when absent)
-- ----------------------------------------------------------------------------
INSERT INTO public.about_profile (
  id,
  headline,
  personal_intro,
  interests,
  career_goals,
  current_focus,
  is_published
)
VALUES (
  true,
  'Computer Science & Engineering Student',
  'I am a Computer Science Engineering student at JIT Davanagere who enjoys coding, web development, solving Data Structures & Algorithms problems, and building practical software projects.',
  ARRAY[
    'Web Development',
    'Data Structures & Algorithms',
    'Full-Stack Engineering',
    'Building Real-World Projects'
  ],
  'Grow as a software engineer creating dependable, human-centered web applications and scalable backend architectures.',
  'Strengthening DSA problem-solving alongside full-stack Next.js, TypeScript, and PostgreSQL development.',
  true
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.education_entries (
  institution,
  degree,
  field_of_study,
  start_year,
  end_year,
  location,
  description,
  is_current,
  is_published,
  sort_order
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

INSERT INTO public.learning_items (
  title,
  category_label,
  status,
  description,
  started_label,
  is_published,
  sort_order
)
SELECT
  'Data Structures & Algorithms',
  'Problem Solving',
  'active',
  'Practicing trees, graphs, dynamic programming, and clean algorithmic problem-solving.',
  'Ongoing',
  true,
  1
WHERE NOT EXISTS (SELECT 1 FROM public.learning_items);

INSERT INTO public.learning_items (
  title,
  category_label,
  status,
  description,
  started_label,
  is_published,
  sort_order
)
SELECT
  'Full-Stack Next.js & Supabase',
  'Web Development',
  'building',
  'Designing database-backed applications with PostgreSQL, Row Level Security, and App Router.',
  'Ongoing',
  true,
  2
WHERE NOT EXISTS (
  SELECT 1 FROM public.learning_items WHERE title = 'Full-Stack Next.js & Supabase'
);

-- Refresh PostgREST schema cache immediately so API & Admin detect new tables
NOTIFY pgrst, 'reload schema';
