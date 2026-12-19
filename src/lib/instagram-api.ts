import crypto from "node:crypto";
import { getInstagramConfig, getSupabaseServiceRoleKey } from "@/lib/env";
import { isInstagramReelMedia } from "@/lib/blur-utils";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import type { InstagramConnectionSummary } from "@/types/cms";

interface InstagramMediaNode {
  id: string;
  caption?: string;
  media_type?: string;
  media_product_type?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp?: string;
}

interface StoredInstagramConnection {
  id: boolean;
  ig_user_id: string;
  ig_username: string;
  account_type: string;
  access_token_encrypted: string;
  token_expires_at: string | null;
  last_synced_at: string | null;
  last_sync_status: "never" | "success" | "error";
  last_sync_error: string;
  next_page_cursor: string;
  updated_at: string;
}

function getEncryptionKey(): Buffer {
  const ig = getInstagramConfig();
  const secretMaterial = ig.encryptionKey || getSupabaseServiceRoleKey();
  if (!secretMaterial) {
    throw new Error(
      "Missing INSTAGRAM_TOKEN_ENCRYPTION_KEY or SUPABASE_SERVICE_ROLE_KEY for server-side token encryption."
    );
  }
  return crypto.createHash("sha256").update(secretMaterial).digest();
}

export function encryptInstagramToken(plainToken: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plainToken, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptInstagramToken(payload: string): string {
  const parts = payload.split(".");
  if (parts.length !== 3) {
    throw new Error("Stored Instagram access token has an invalid encrypted format.");
  }
  const [ivB64, tagB64, dataB64] = parts;
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64url")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64url")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function buildInstagramOAuthUrl(state: string): string {
  const cfg = getInstagramConfig();
  if (!cfg.oauthConfigured) {
    throw new Error("INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET must be set on the server.");
  }
  const url = new URL("https://www.instagram.com/oauth/authorize");
  url.searchParams.set("client_id", cfg.appId);
  url.searchParams.set("redirect_uri", cfg.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "instagram_business_basic");
  url.searchParams.set("state", state);
  return url.toString();
}

export async function exchangeCodeForLongLivedToken(code: string): Promise<{
  accessToken: string;
  userId: string;
  expiresAt: string;
  username: string;
  accountType: string;
}> {
  const cfg = getInstagramConfig();
  if (!cfg.oauthConfigured) {
    throw new Error("INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET are not configured.");
  }

  // Step 1: Exchange authorization code for short-lived token (1 hour)
  const form = new URLSearchParams({
    client_id: cfg.appId,
    client_secret: cfg.appSecret,
    grant_type: "authorization_code",
    redirect_uri: cfg.redirectUri,
    code,
  });

  const shortRes = await fetch("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
    cache: "no-store",
  });

  const shortJson = (await shortRes.json().catch(() => ({}))) as {
    access_token?: string;
    user_id?: string | number;
    error_message?: string;
    error?: { message?: string };
  };

  if (!shortRes.ok || !shortJson.access_token) {
    throw new Error(
      shortJson.error_message ||
        shortJson.error?.message ||
        `Instagram authorization exchange failed (${shortRes.status}).`
    );
  }

  // Step 2: Exchange short-lived token for long-lived token (60 days)
  const longUrl = new URL("https://graph.instagram.com/access_token");
  longUrl.searchParams.set("grant_type", "ig_exchange_token");
  longUrl.searchParams.set("client_secret", cfg.appSecret);
  longUrl.searchParams.set("access_token", shortJson.access_token);

  const longRes = await fetch(longUrl.toString(), { cache: "no-store" });
  const longJson = (await longRes.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error?: { message?: string };
  };

  if (!longRes.ok || !longJson.access_token) {
    throw new Error(
      longJson.error?.message ||
        `Failed to obtain long-lived Instagram access token (${longRes.status}).`
    );
  }

  const expiresInSeconds = Number(longJson.expires_in) || 60 * 24 * 60 * 60;
  const expiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString();

  // Step 3: Fetch basic profile metadata (Business / Creator account)
  const meUrl = new URL(`https://graph.instagram.com/${cfg.apiVersion}/me`);
  meUrl.searchParams.set("fields", "id,username,account_type");
  meUrl.searchParams.set("access_token", longJson.access_token);

  const meRes = await fetch(meUrl.toString(), { cache: "no-store" });
  const meJson = (await meRes.json().catch(() => ({}))) as {
    id?: string;
    username?: string;
    account_type?: string;
  };

  return {
    accessToken: longJson.access_token,
    userId: String(meJson.id || shortJson.user_id || ""),
    expiresAt,
    username: meJson.username ?? "",
    accountType: meJson.account_type ?? "",
  };
}

async function refreshLongLivedToken(accessToken: string): Promise<{
  accessToken: string;
  expiresAt: string;
} | null> {
  const url = new URL("https://graph.instagram.com/refresh_access_token");
  url.searchParams.set("grant_type", "ig_refresh_token");
  url.searchParams.set("access_token", accessToken);

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) return null;

  const json = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!json.access_token) return null;

  const expiresInSeconds = Number(json.expires_in) || 60 * 24 * 60 * 60;
  return {
    accessToken: json.access_token,
    expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
  };
}

export async function getInstagramConnectionSummary(): Promise<InstagramConnectionSummary> {
  const cfg = getInstagramConfig();
  const serviceClient = createSupabaseServiceClient();

  const base: InstagramConnectionSummary = {
    connected: false,
    ig_username: "",
    account_type: "",
    token_expires_at: null,
    last_synced_at: null,
    last_sync_status: "never",
    last_sync_error: "",
    has_more_pages: false,
    oauth_configured: cfg.oauthConfigured,
    direct_token_configured: cfg.directTokenConfigured,
    cron_configured: cfg.cronConfigured,
    service_role_configured: Boolean(serviceClient),
    redirect_uri: cfg.redirectUri,
  };

  if (!serviceClient) {
    return {
      ...base,
      connected: cfg.directTokenConfigured,
    };
  }

  const { data, error } = await serviceClient
    .from("instagram_connections")
    .select(
      "ig_username, account_type, access_token_encrypted, token_expires_at, last_synced_at, last_sync_status, last_sync_error, next_page_cursor"
    )
    .eq("id", true)
    .maybeSingle();

  if (error || !data) {
    return {
      ...base,
      connected: cfg.directTokenConfigured,
    };
  }

  const row = data as Omit<StoredInstagramConnection, "id" | "ig_user_id" | "updated_at">;
  return {
    ...base,
    connected: Boolean(row.access_token_encrypted) || cfg.directTokenConfigured,
    ig_username: row.ig_username ?? "",
    account_type: row.account_type ?? "",
    token_expires_at: row.token_expires_at,
    last_synced_at: row.last_synced_at,
    last_sync_status: row.last_sync_status ?? "never",
    last_sync_error: row.last_sync_error ?? "",
    has_more_pages: Boolean(row.next_page_cursor),
  };
}

export async function saveInstagramConnection(params: {
  userId: string;
  username: string;
  accountType: string;
  accessToken: string;
  expiresAt: string;
}): Promise<void> {
  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to store encrypted Instagram tokens.");
  }

  const encrypted = encryptInstagramToken(params.accessToken);
  const { error } = await serviceClient.from("instagram_connections").upsert(
    {
      id: true,
      ig_user_id: params.userId,
      ig_username: params.username,
      account_type: params.accountType,
      access_token_encrypted: encrypted,
      token_expires_at: params.expiresAt,
      last_sync_error: "",
      next_page_cursor: "",
    },
    { onConflict: "id" }
  );

  if (error) {
    throw new Error(error.message);
  }
}

export async function disconnectInstagramAccount(): Promise<void> {
  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to manage Instagram connections.");
  }

  await serviceClient.from("instagram_connections").delete().eq("id", true);
}

export async function syncInstagramReels(options?: {
  mode?: "latest" | "load_more" | "full";
  maxPages?: number;
}): Promise<{
  fetched: number;
  upserted: number;
  pagesFetched: number;
  hasMore: boolean;
  refreshedToken: boolean;
}> {
  const mode = options?.mode ?? "latest";
  const maxPages = options?.maxPages ?? (mode === "full" ? 6 : 1);
  const cfg = getInstagramConfig();
  const serviceClient = createSupabaseServiceClient();

  if (!serviceClient) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required on the server to sync Instagram Reels.");
  }

  const { data: connData } = await serviceClient
    .from("instagram_connections")
    .select("*")
    .eq("id", true)
    .maybeSingle();

  const conn = connData as StoredInstagramConnection | null;

  let accessToken = "";
  let refreshedToken = false;
  let expiresAt = conn?.token_expires_at ?? null;

  if (conn?.access_token_encrypted) {
    accessToken = decryptInstagramToken(conn.access_token_encrypted);

    // Refresh long-lived token if expiring within 20 days and older than 24h
    if (conn.token_expires_at) {
      const expiresMs = new Date(conn.token_expires_at).getTime();
      const updatedMs = new Date(conn.updated_at).getTime();
      const twentyDaysMs = 20 * 24 * 60 * 60 * 1000;
      const oneDayMs = 24 * 60 * 60 * 1000;
      if (
        Number.isFinite(expiresMs) &&
        expiresMs > Date.now() &&
        expiresMs - Date.now() < twentyDaysMs &&
        Date.now() - updatedMs > oneDayMs
      ) {
        const refreshed = await refreshLongLivedToken(accessToken);
        if (refreshed) {
          accessToken = refreshed.accessToken;
          expiresAt = refreshed.expiresAt;
          refreshedToken = true;
          await serviceClient
            .from("instagram_connections")
            .update({
              access_token_encrypted: encryptInstagramToken(accessToken),
              token_expires_at: expiresAt,
            })
            .eq("id", true);
        }
      }
    }
  } else if (cfg.directAccessToken) {
    accessToken = cfg.directAccessToken;
  } else {
    throw new Error(
      "Instagram account is not connected. Connect via OAuth or add INSTAGRAM_ACCESS_TOKEN on the server."
    );
  }

  let cursor = mode === "load_more" ? conn?.next_page_cursor || "" : "";
  let pagesFetched = 0;
  let fetched = 0;
  let upserted = 0;
  let nextCursor = "";

  try {
    while (pagesFetched < maxPages) {
      const apiUrl = new URL(`https://graph.instagram.com/${cfg.apiVersion}/me/media`);
      apiUrl.searchParams.set(
        "fields",
        "id,caption,media_type,media_product_type,thumbnail_url,permalink,timestamp"
      );
      apiUrl.searchParams.set("limit", "25");
      apiUrl.searchParams.set("access_token", accessToken);
      if (cursor) {
        apiUrl.searchParams.set("after", cursor);
      }

      const res = await fetch(apiUrl.toString(), { cache: "no-store" });
      const json = (await res.json().catch(() => ({}))) as {
        data?: InstagramMediaNode[];
        paging?: { cursors?: { after?: string }; next?: string };
        error?: { message?: string };
      };

      if (!res.ok) {
        throw new Error(
          json.error?.message || `Instagram API returned HTTP ${res.status}.`
        );
      }

      const rows = json.data ?? [];
      pagesFetched += 1;

      const reelNodes = rows.filter((node) => node.id && node.permalink && isInstagramReelMedia(node));
      fetched += reelNodes.length;

      if (reelNodes.length > 0) {
        const nowIso = new Date().toISOString();
        const payload = reelNodes.map((node) => ({
          instagram_media_id: String(node.id),
          reel_url: node.permalink!,
          thumbnail_url: node.thumbnail_url ?? "",
          caption: node.caption ?? "",
          media_type: node.media_product_type || node.media_type || "REELS",
          source: "instagram_api" as const,
          posted_at: node.timestamp ?? null,
          fetched_at: nowIso,
        }));

        // Upsert metadata ONLY: existing is_selected, is_published & display_order stay untouched.
        const { error: upsertErr } = await serviceClient
          .from("blur_reels")
          .upsert(payload, {
            onConflict: "instagram_media_id",
            ignoreDuplicates: false,
          });

        if (upsertErr) {
          throw new Error(upsertErr.message);
        }
        upserted += payload.length;
      }

      nextCursor = json.paging?.next ? json.paging?.cursors?.after ?? "" : "";
      if (!nextCursor) break;
      cursor = nextCursor;
    }

    if (conn) {
      await serviceClient
        .from("instagram_connections")
        .update({
          last_synced_at: new Date().toISOString(),
          last_sync_status: "success",
          last_sync_error: "",
          next_page_cursor: nextCursor,
          token_expires_at: expiresAt,
        })
        .eq("id", true);
    }

    return {
      fetched,
      upserted,
      pagesFetched,
      hasMore: Boolean(nextCursor),
      refreshedToken,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Instagram sync failed.";
    if (conn) {
      await serviceClient
        .from("instagram_connections")
        .update({
          last_sync_status: "error",
          last_sync_error: message.slice(0, 500),
        })
        .eq("id", true);
    }
    throw err;
  }
}
