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
    return "Database extension tables are not created yet. Run supabase/migrations/002_portfolio_cms_extensions.sql in your Supabase SQL Editor.";
  }

  return msg;
}
