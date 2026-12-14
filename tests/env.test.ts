import assert from "node:assert/strict";
import test from "node:test";
import {
  getAdminEmailRestriction,
  getSafeEnvDiagnostics,
  getSupabaseServiceRoleKey,
  normalizeEnvValue,
} from "../src/lib/env.ts";

test("normalizeEnvValue strips whitespace and surrounding quotes", () => {
  assert.equal(normalizeEnvValue('  "abc123"  '), "abc123");
  assert.equal(normalizeEnvValue("  'abc123' "), "abc123");
  assert.equal(normalizeEnvValue(undefined), "");
});

test("getSupabaseServiceRoleKey reads key, ignores placeholders, and supports aliases", () => {
  const origRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const origSecret = process.env.SUPABASE_SECRET_KEY;
  const origAdmin = process.env.ADMIN_EMAIL;

  try {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "your-service-role-key";
    delete process.env.SUPABASE_SECRET_KEY;
    assert.equal(getSupabaseServiceRoleKey(), null);

    process.env.SUPABASE_SERVICE_ROLE_KEY = "  dummy_secret_value_for_unit_test  ";
    assert.equal(getSupabaseServiceRoleKey(), "dummy_secret_value_for_unit_test");

    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.SUPABASE_SECRET_KEY = "dummy_alias_value_for_unit_test";
    assert.equal(getSupabaseServiceRoleKey(), "dummy_alias_value_for_unit_test");

    process.env.ADMIN_EMAIL = "You@Example.COM";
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
