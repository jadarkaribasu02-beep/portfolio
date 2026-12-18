import assert from "node:assert/strict";
import test from "node:test";
import {
  getAdminEmailRestriction,
  getSafeEnvDiagnostics,
  getSupabasePublicConfig,
  getSupabaseServiceRoleKey,
  normalizeEnvValue,
} from "../src/lib/env.ts";

test("normalizeEnvValue strips whitespace and surrounding quotes", () => {
  assert.equal(normalizeEnvValue('  "abc123"  '), "abc123");
  assert.equal(normalizeEnvValue("  'abc123' "), "abc123");
  assert.equal(normalizeEnvValue(undefined), "");
});

test("getSupabasePublicConfig rejects placeholder values", () => {
  const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const origAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  try {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-id.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "your_publishable_key";
    assert.equal(getSupabasePublicConfig().configured, false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://exampleproj.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "sb_publishable_valid_dummy_key";
    assert.equal(getSupabasePublicConfig().configured, true);
  } finally {
    if (origUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    if (origAnon === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origAnon;
  }
});

test("getSupabaseServiceRoleKey reads key, ignores placeholders, and supports aliases", () => {
  const origRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const origSecret = process.env.SUPABASE_SECRET_KEY;
  const origAdmin = process.env.ADMIN_EMAIL;

  try {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "your-service-role-key";
    delete process.env.SUPABASE_SECRET_KEY;
    assert.equal(getSupabaseServiceRoleKey(), null);

    process.env.SUPABASE_SERVICE_ROLE_KEY = "your_secret_key_here";
    assert.equal(getSupabaseServiceRoleKey(), null);

    process.env.SUPABASE_SERVICE_ROLE_KEY = "  dummy_secret_value_for_unit_test  ";
    assert.equal(getSupabaseServiceRoleKey(), "dummy_secret_value_for_unit_test");

    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.SUPABASE_SECRET_KEY = "dummy_alias_value_for_unit_test";
    assert.equal(getSupabaseServiceRoleKey(), "dummy_alias_value_for_unit_test");

    process.env.ADMIN_EMAIL = "You@Example.COM";
    assert.equal(getAdminEmailRestriction(), null);

    process.env.ADMIN_EMAIL = "your_email@example.com";
    assert.equal(getAdminEmailRestriction(), null);

    process.env.ADMIN_EMAIL = "Admin@Domain.Test";
    assert.equal(getAdminEmailRestriction(), "admin@domain.test");

    const safeDiag = getSafeEnvDiagnostics();
    assert.equal(safeDiag.hasServiceRoleKey, true);
    assert.equal(safeDiag.serviceRoleKeySource, "SUPABASE_SECRET_KEY");
    // Ensure diagnostics never embed raw secret value
    assert.equal(JSON.stringify(safeDiag).includes("dummy_alias_value_for_unit_test"), false);
  } finally {
    if (origRole === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = origRole;
    if (origSecret === undefined) delete process.env.SUPABASE_SECRET_KEY;
    else process.env.SUPABASE_SECRET_KEY = origSecret;
    if (origAdmin === undefined) delete process.env.ADMIN_EMAIL;
    else process.env.ADMIN_EMAIL = origAdmin;
  }
});
