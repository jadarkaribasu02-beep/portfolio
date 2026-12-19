-- ============================================================================
-- Migration 004: Blur (Instagram Reels CMS) + Section-Scoped Media & Gallery
-- Non-destructive & idempotent: preserves all existing tables, uploads, and data.
-- Zero Instagram video files are stored in Supabase Storage (metadata only).
-- ============================================================================

-- Ensure helper prerequisites exist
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
    OR to_regclass('public.media_items') IS NULL
    OR to_regprocedure('private.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'Run supabase/setup.sql (or 001_initial_schema.sql) before running 004_blur_reels_and_media_sections.sql.';
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 1. Extend existing public.media_items for section assignment & explicit status
--    New uploads default to private draft ('none' / 'draft' / is_published=false).
-- ----------------------------------------------------------------------------
ALTER TABLE public.media_items
  ADD COLUMN IF NOT EXISTS visibility_status text,
  ADD COLUMN IF NOT EXISTS assigned_section text,
  ADD COLUMN IF NOT EXISTS assigned_entity_id uuid;

-- Backfill visibility_status cleanly for pre-existing rows
UPDATE public.media_items
SET visibility_status = CASE WHEN is_published THEN 'published' ELSE 'draft' END
WHERE visibility_status IS NULL;

-- Backfill assigned_section non-destructively based on existing relationships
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
    (to_regclass('public.personal_interests') IS NOT NULL
      AND EXISTS (SELECT 1 FROM public.personal_interests pi WHERE pi.cover_media_id = m.id))
    OR (to_regclass('public.spotify_playlist_settings') IS NOT NULL
      AND EXISTS (SELECT 1 FROM public.spotify_playlist_settings sp WHERE sp.artwork_media_id = m.id))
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

-- Preserve previously published general media inside Gallery so no live item disappears
UPDATE public.media_items m
SET assigned_section = 'gallery'
WHERE assigned_section IS NULL
  AND m.is_published = true;

UPDATE public.media_items
SET assigned_section = 'none'
WHERE assigned_section IS NULL;

-- Enforce constraints & safe private-by-default column defaults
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

-- Keep visibility_status and is_published synchronized automatically on every write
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

-- ----------------------------------------------------------------------------
-- 2. Blur Instagram Reels Metadata Table (NO video files in Supabase Storage)
-- ----------------------------------------------------------------------------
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

-- Enforce maximum of 15 selected Reels at the PostgreSQL level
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
  ON public.blur_reels FOR SELECT
  TO anon
  USING (is_selected = true AND is_published = true);

DROP POLICY IF EXISTS "Authenticated can view published or admin blur_reels" ON public.blur_reels;
CREATE POLICY "Authenticated can view published or admin blur_reels"
  ON public.blur_reels FOR SELECT
  TO authenticated
  USING ((is_selected = true AND is_published = true) OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert blur_reels" ON public.blur_reels;
CREATE POLICY "Admins can insert blur_reels"
  ON public.blur_reels FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update blur_reels" ON public.blur_reels;
CREATE POLICY "Admins can update blur_reels"
  ON public.blur_reels FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete blur_reels" ON public.blur_reels;
CREATE POLICY "Admins can delete blur_reels"
  ON public.blur_reels FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- ----------------------------------------------------------------------------
-- 3. Server-Only Instagram Connection & Token Storage
--    Locked down: ZERO access for anon/authenticated; service_role only.
-- ----------------------------------------------------------------------------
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

-- Refresh PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';
