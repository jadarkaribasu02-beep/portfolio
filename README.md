# Personal Portfolio & Dynamic Media Library CMS

A database-driven portfolio and content management system powered by **Next.js App Router**, **Tailwind CSS**, **Supabase PostgreSQL**, and **Supabase Storage**.

Upload personal photos, hackathon memories, presentation videos, project screenshots, demonstration clips, documentation, and certificates directly from `/admin` — updates go live on your public portfolio immediately with **zero code edits and zero redeployments**.

## Key Features

- **Admin Media Library (`/admin/media`)**:
  - Multi-file drag-and-drop uploader for photos (`JPG`, `PNG`, `WebP`, `GIF`, `AVIF`, `SVG`), videos (`MP4`, `WebM`, `MOV`, `M4V`), and documents (`PDF`, `MD`, `TXT`, `DOC`, `DOCX`) up to 250 MB per file.
  - Real-time upload progress bars directly to Supabase Storage, client-side previews, validation, automatic image dimensions, and automatic video poster thumbnail extraction.
  - Edit captions, descriptions, tags, categories, and album memberships; replace stored files cleanly; publish/unpublish drafts; bulk manage items.
- **Dynamic Album Manager (`/admin/albums`)**:
  - Create unlimited albums (e.g., *Hackathons 2026*, *College Events*, *RuralX Project*, *LifeLink Project*, *Technical Presentations*, *Certificates & Achievements*, *Personal Memories*).
  - Custom cover photographs, event dates, locations, categories, tags, and instant uploads into any album.
- **Project Media Collections (`/admin/projects`)**:
  - Every project manages its own categorized media (Cover Image, Demonstration Videos, Application Screenshots, Development Photographs, Presentation Photographs, Project Documentation, Certificates) alongside tech stack, GitHub, and live demo URLs.
- **Public Portfolio & Masonry Gallery (`/`, `/gallery`, `/albums`, `/projects`, `/achievements`)**:
  - Responsive masonry gallery, category & album filters, search, lazy loading, full-screen lightbox with zoom, video playback, and inline PDF viewer.
- **Secure RLS & Storage Policies (`supabase/setup.sql`)**:
  - Public visitors only see published records (`is_published = true`).
  - Only your authorized admin account in `public.admin_users` (`public.is_admin()`) can upload, edit, publish/unpublish, or delete media and content.

## Setup Instructions

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Supabase Database & Storage
1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard, paste the contents of `supabase/setup.sql`, and run it (for existing databases upgrading from `001_initial_schema.sql`, run `supabase/migrations/002_portfolio_cms_extensions.sql` instead).
   - This creates all tables (`admin_users`, `site_profile`, `media_categories`, `media_items`, `albums`, `album_media`, `projects`, `project_media`, `about_profile`, `education_entries`, `skill_categories`, `skills`, `learning_items`), indexes, Row Level Security policies, the `portfolio-media` Storage bucket, and Storage RLS policies.

### 3. Configure `.env.local`
Copy `.env.example` to `.env.local` and fill in your Supabase keys from **Project Settings -> API**:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ADMIN_EMAIL=you@example.com
```

### 4. Start the App & Create Your Admin Account
```bash
npm run dev
```
1. Open [http://localhost:3000/admin/login](http://localhost:3000/admin/login).
2. On first run, the login page detects that no admin exists yet and displays **Create Admin Account**.
3. Enter your email and password — your account is created, verified, and registered in `public.admin_users` automatically.
4. *(Optional)* Go to **Admin Studio -> Settings & Categories** and click **Create Starter Albums & Projects** to scaffold empty containers for `RuralX`, `LifeLink`, `Hackathons 2026`, `College Events`, `Technical Presentations`, `Certificates & Achievements`, and `Personal Memories`.
