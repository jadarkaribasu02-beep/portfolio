import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import {
  getAdminEmailRestriction,
  getSafeEnvDiagnostics,
  getSupabasePublicConfig,
  getSupabaseServiceRoleKey,
  STORAGE_BUCKET,
} from "@/lib/env";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase/server";
import type { SetupDiagnostics } from "@/types/cms";

const REQUIRED_TABLES = [
  "admin_users",
  "site_profile",
  "media_categories",
  "media_items",
  "albums",
  "album_media",
  "projects",
  "project_media",
] as const;

export async function getSetupDiagnostics(): Promise<SetupDiagnostics> {
  const pub = getSupabasePublicConfig();
  const serviceKey = getSupabaseServiceRoleKey();
  const adminEmailRestriction = getAdminEmailRestriction();

  // Safe server-only diagnostics: logs booleans and cwd only, never secret values.
  if (process.env.NODE_ENV !== "test") {
    console.info("[cms:env-diagnostics]", {
      cwd: process.cwd(),
      ...getSafeEnvDiagnostics(),
    });
  }

  if (!pub.configured) {
    return {
      envConfigured: false,
      serviceRoleConfigured: Boolean(serviceKey),
      databaseReady: false,
      storageReady: false,
      hasAdmin: false,
      adminEmailRestriction,
      missingTables: [...REQUIRED_TABLES],
      errorMessage: "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  const serviceClient = createSupabaseServiceClient();
  const client = serviceClient ?? (await createSupabaseServerClient());

  if (!client) {
    return {
      envConfigured: true,
      serviceRoleConfigured: Boolean(serviceKey),
      databaseReady: false,
      storageReady: false,
      hasAdmin: false,
      adminEmailRestriction,
      missingTables: [...REQUIRED_TABLES],
      errorMessage: "Unable to initialize Supabase client.",
    };
  }

  const missingTables: string[] = [];
  for (const table of REQUIRED_TABLES) {
    const { error } = await client.from(table).select("*", { count: "exact", head: true });
    if (error) {
      missingTables.push(table);
    }
  }

  const databaseReady = missingTables.length === 0;

  let storageReady = false;
  if (serviceClient) {
    const { data: bucket } = await serviceClient.storage.getBucket(STORAGE_BUCKET);
    storageReady = Boolean(bucket);
  } else {
    const { error: listErr } = await client.storage.from(STORAGE_BUCKET).list("", { limit: 1 });
    storageReady = !listErr;
  }

  let hasAdmin = false;
  if (databaseReady && serviceClient) {
    const { count } = await serviceClient
      .from("admin_users")
      .select("id", { count: "exact", head: true });
    hasAdmin = (count ?? 0) > 0;
  }

  return {
    envConfigured: true,
    serviceRoleConfigured: Boolean(serviceKey),
    databaseReady,
    storageReady,
    hasAdmin,
    adminEmailRestriction,
    missingTables,
    errorMessage: null,
  };
}

export async function getCurrentAdminUser() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  // Check if user is authorized in admin_users
  const { data: adminRow } = await supabase
    .from("admin_users")
    .select("id, user_id, email")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminRow) {
    return { user, isAdmin: true as const };
  }

  // If no admin exists yet and ADMIN_EMAIL matches (or no restriction), service role can auto-claim
  const serviceClient = createSupabaseServiceClient();
  if (serviceClient) {
    const { count } = await serviceClient
      .from("admin_users")
      .select("id", { count: "exact", head: true });

    const restrictedEmail = getAdminEmailRestriction();
    const userEmail = user.email?.toLowerCase() ?? "";

    if ((count ?? 0) === 0 && (!restrictedEmail || restrictedEmail === userEmail)) {
      const { error: insertErr } = await serviceClient
        .from("admin_users")
        .insert({ user_id: user.id, email: user.email ?? "" });

      if (!insertErr) {
        return { user, isAdmin: true as const };
      }
    }
  }

  return { user, isAdmin: false as const };
}

export async function requireAdminPage() {
  const pub = getSupabasePublicConfig();
  if (!pub.configured) {
    redirect("/admin/login");
  }
  const session = await getCurrentAdminUser();
  if (!session || !session.isAdmin) {
    redirect("/admin/login");
  }
  return session.user;
}

export async function requireAdminApi() {
  const session = await getCurrentAdminUser();
  if (!session) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }
  if (!session.isAdmin) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Forbidden: authorized admin account required." },
        { status: 403 }
      ),
    };
  }
  return { ok: true as const, user: session.user };
}
