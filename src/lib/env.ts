export interface SupabasePublicConfig {
  url: string;
  anonKey: string;
  configured: boolean;
}

export function normalizeEnvValue(raw: string | undefined): string {
  if (!raw) return "";
  let cleaned = raw.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

export function getSupabasePublicConfig(): SupabasePublicConfig {
  const url = normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = normalizeEnvValue(
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
  const looksPlaceholder =
    url.includes("your-project-id") ||
    anonKey.includes("your-anon-public-key") ||
    anonKey.includes("your_publishable_key");

  const configured = Boolean(url && anonKey && !looksPlaceholder && url.startsWith("http"));
  return { url, anonKey, configured };
}

export function getSupabaseServiceRoleKey(): string | null {
  const candidates = [
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_SECRET_KEY,
    process.env.SUPABASE_SERVICE_KEY,
  ];

  for (const candidate of candidates) {
    const key = normalizeEnvValue(candidate);
    if (!key) continue;
    if (
      key.includes("your-service-role-key") ||
      key.includes("your-secret-key") ||
      key.includes("your_secret_key_here")
    ) {
      continue;
    }
    return key;
  }

  return null;
}

export function getAdminEmailRestriction(): string | null {
  const email = normalizeEnvValue(process.env.ADMIN_EMAIL).toLowerCase();
  if (!email || email === "you@example.com" || email === "your_email@example.com") {
    return null;
  }
  return email;
}

export function getSafeEnvDiagnostics() {
  const pub = getSupabasePublicConfig();
  const serviceKey = getSupabaseServiceRoleKey();
  const adminEmail = getAdminEmailRestriction();

  return {
    nodeEnv: process.env.NODE_ENV ?? "development",
    hasPublicUrl: pub.configured,
    hasPublicAnonKey: Boolean(pub.anonKey),
    hasServiceRoleKey: Boolean(serviceKey),
    serviceRoleKeySource: normalizeEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY)
      ? "SUPABASE_SERVICE_ROLE_KEY"
      : normalizeEnvValue(process.env.SUPABASE_SECRET_KEY)
        ? "SUPABASE_SECRET_KEY"
        : normalizeEnvValue(process.env.SUPABASE_SERVICE_KEY)
          ? "SUPABASE_SERVICE_KEY"
          : "none",
    hasAdminEmailRestriction: Boolean(adminEmail),
  };
}

export const STORAGE_BUCKET = "portfolio-media";
