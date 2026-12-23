-- ============================================================================
-- Migration 005: Grind Coding Platforms CMS
-- Non-destructive & idempotent: preserves all existing tables, uploads, and data.
-- Zero fake usernames or invented statistics are seeded.
-- ============================================================================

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

DO $$
BEGIN
  IF to_regclass('public.admin_users') IS NULL
    OR to_regprocedure('private.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'Run supabase/setup.sql (or 001_initial_schema.sql) before running 005_grind_profiles.sql.';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.grind_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL CHECK (platform IN ('geeksforgeeks', 'leetcode', 'codeforces', 'other')),
  display_name text NOT NULL,
  username text NOT NULL DEFAULT '',
  profile_url text NOT NULL DEFAULT '',
  tagline text NOT NULL DEFAULT '',
  rating integer CHECK (rating IS NULL OR rating >= 0),
  max_rating integer CHECK (max_rating IS NULL OR max_rating >= 0),
  rank_label text NOT NULL DEFAULT '',
  problems_solved integer CHECK (problems_solved IS NULL OR problems_solved >= 0),
  contests_count integer CHECK (contests_count IS NULL OR contests_count >= 0),
  extra_stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_visible boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_grind_profiles_visible_order
  ON public.grind_profiles (is_visible, sort_order, created_at);

DROP TRIGGER IF EXISTS trg_grind_profiles_updated_at ON public.grind_profiles;
CREATE TRIGGER trg_grind_profiles_updated_at
  BEFORE UPDATE ON public.grind_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Explicit Data API grants (separate from RLS)
GRANT SELECT ON TABLE public.grind_profiles TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.grind_profiles TO authenticated;

ALTER TABLE public.grind_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anon can view visible grind_profiles" ON public.grind_profiles;
CREATE POLICY "Anon can view visible grind_profiles"
  ON public.grind_profiles FOR SELECT
  TO anon
  USING (is_visible = true);

DROP POLICY IF EXISTS "Authenticated can view visible or admin grind_profiles" ON public.grind_profiles;
CREATE POLICY "Authenticated can view visible or admin grind_profiles"
  ON public.grind_profiles FOR SELECT
  TO authenticated
  USING (is_visible = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert grind_profiles" ON public.grind_profiles;
CREATE POLICY "Admins can insert grind_profiles"
  ON public.grind_profiles FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update grind_profiles" ON public.grind_profiles;
CREATE POLICY "Admins can update grind_profiles"
  ON public.grind_profiles FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete grind_profiles" ON public.grind_profiles;
CREATE POLICY "Admins can delete grind_profiles"
  ON public.grind_profiles FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- Seed the 3 starter platform slots only when table is empty (NO fake usernames or stats)
INSERT INTO public.grind_profiles (platform, display_name, tagline, is_visible, sort_order)
SELECT v.platform, v.display_name, v.tagline, true, v.sort_order
FROM (
  VALUES
    ('geeksforgeeks', 'GeeksforGeeks', 'Consistent DSA drills, core fundamentals & problem solving.', 0),
    ('leetcode', 'LeetCode', 'Daily algorithmic patterns, contests & interview prep.', 1),
    ('codeforces', 'Codeforces', 'Timed contests, sharp heuristics & speed under pressure.', 2)
) AS v(platform, display_name, tagline, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.grind_profiles);

-- Refresh PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';
