export function formatSupabaseWriteError(
  error: { code?: string; message: string } | null | undefined,
  fallbackMessage: string
): string {
  if (!error) return fallbackMessage;
  const code = error.code ?? "";
  const msg = error.message ?? fallbackMessage;
  const migrationFile = msg.includes("grind_profiles")
    ? "supabase/migrations/005_grind_profiles.sql"
    : msg.includes("blur_reels") ||
        msg.includes("instagram_connections") ||
        msg.includes("assigned_section") ||
        msg.includes("visibility_status")
      ? "supabase/migrations/004_blur_reels_and_media_sections.sql"
      : msg.includes("personal_interests") || msg.includes("spotify_playlist_settings")
        ? "supabase/migrations/003_things_i_love.sql"
        : "supabase/migrations/002_portfolio_cms_extensions.sql";

  if (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("Could not find the table") ||
    msg.includes("does not exist")
  ) {
    return `Database extension tables are not created or not exposed to the Data API yet. Run ${migrationFile} in your Supabase SQL Editor.`;
  }

  if (code === "42501" || msg.toLowerCase().includes("permission denied")) {
    return `Permission denied by Supabase PostgreSQL grants or RLS policies. Re-run ${migrationFile} (which includes GRANT SELECT/INSERT/UPDATE/DELETE and admin RLS policies) and verify your user is in public.admin_users.`;
  }

  if (code === "PGRST204" || msg.includes("schema cache")) {
    return "Supabase PostgREST schema cache is out of date. Run NOTIFY pgrst, 'reload schema'; in the Supabase SQL Editor.";
  }

  return msg;
}
