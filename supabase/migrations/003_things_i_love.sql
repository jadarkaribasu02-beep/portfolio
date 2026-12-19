-- ============================================================================
-- Migration 003: Things I Love CMS (Spotify Playlist Settings & Personal Interests)
-- Non-destructive & idempotent: preserves all existing tables and data.
-- Zero fake anime, games, movies, books, or invented Spotify URLs are seeded.
-- ============================================================================

-- Ensure helper prerequisites exist if run standalone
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

-- Guard: fail clearly if base schema (admin_users, media_items, private.is_admin) is absent
DO $$
BEGIN
  IF to_regclass('public.admin_users') IS NULL
    OR to_regclass('public.media_items') IS NULL
    OR to_regprocedure('private.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'Run supabase/setup.sql (or 001_initial_schema.sql) before running 003_things_i_love.sql.';
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 1. Spotify Playlist Singleton Settings ("Blur" widget)
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 2. Personal Interests Collection (Anime, Music, Movies/Series, Games, Books, Other)
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 3. Explicit Data API Grants & Row Level Security (RLS)
-- ----------------------------------------------------------------------------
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

-- spotify_playlist_settings
DROP POLICY IF EXISTS "Anon can view published spotify_playlist_settings" ON public.spotify_playlist_settings;
CREATE POLICY "Anon can view published spotify_playlist_settings"
  ON public.spotify_playlist_settings FOR SELECT
  TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin spotify_playlist_settings" ON public.spotify_playlist_settings;
CREATE POLICY "Authenticated can view published or admin spotify_playlist_settings"
  ON public.spotify_playlist_settings FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert spotify_playlist_settings" ON public.spotify_playlist_settings;
CREATE POLICY "Admins can insert spotify_playlist_settings"
  ON public.spotify_playlist_settings FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update spotify_playlist_settings" ON public.spotify_playlist_settings;
CREATE POLICY "Admins can update spotify_playlist_settings"
  ON public.spotify_playlist_settings FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete spotify_playlist_settings" ON public.spotify_playlist_settings;
CREATE POLICY "Admins can delete spotify_playlist_settings"
  ON public.spotify_playlist_settings FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- personal_interests
DROP POLICY IF EXISTS "Anon can view published personal_interests" ON public.personal_interests;
CREATE POLICY "Anon can view published personal_interests"
  ON public.personal_interests FOR SELECT
  TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin personal_interests" ON public.personal_interests;
CREATE POLICY "Authenticated can view published or admin personal_interests"
  ON public.personal_interests FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert personal_interests" ON public.personal_interests;
CREATE POLICY "Admins can insert personal_interests"
  ON public.personal_interests FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update personal_interests" ON public.personal_interests;
CREATE POLICY "Admins can update personal_interests"
  ON public.personal_interests FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete personal_interests" ON public.personal_interests;
CREATE POLICY "Admins can delete personal_interests"
  ON public.personal_interests FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- ----------------------------------------------------------------------------
-- 4. Minimal Default Playlist Configuration (empty URL — configure in Admin)
-- ----------------------------------------------------------------------------
INSERT INTO public.spotify_playlist_settings (id, title, subtitle, playlist_url, is_published)
VALUES (true, 'Blur', 'A collection of my favourite sounds.', '', true)
ON CONFLICT (id) DO NOTHING;

-- Refresh PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';
