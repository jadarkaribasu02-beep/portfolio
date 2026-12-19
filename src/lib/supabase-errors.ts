export function formatSupabaseWriteError(
  error: { code?: string; message: string } | null | undefined,
  fallbackMessage: string
): string {
  if (!error) return fallbackMessage;
  const code = error.code ?? "";
  const msg = error.message ?? fallbackMessage;

  if (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("Could not find the table") ||
    msg.includes("does not exist")
  ) {
    return "Database extension tables are not created or not exposed to the Data API yet. Run supabase/migrations/002_portfolio_cms_extensions.sql in your Supabase SQL Editor.";
  }

  if (code === "42501" || msg.toLowerCase().includes("permission denied")) {
    return "Permission denied by Supabase PostgreSQL grants or RLS policies. Re-run supabase/migrations/002_portfolio_cms_extensions.sql (which includes GRANT SELECT/INSERT/UPDATE/DELETE and admin RLS policies) and verify your user is in public.admin_users.";
  }

  if (code === "PGRST204" || msg.includes("schema cache")) {
    return "Supabase PostgREST schema cache is out of date. Run NOTIFY pgrst, 'reload schema'; in the Supabase SQL Editor.";
  }

  return msg;
}
