import assert from "node:assert/strict";
import test from "node:test";
import { formatSupabaseWriteError } from "../src/lib/supabase-errors.ts";

test("formatSupabaseWriteError returns migration guidance for missing PostgreSQL or PostgREST tables", () => {
  assert.match(
    formatSupabaseWriteError(
      { code: "42P01", message: 'relation "public.skills" does not exist' },
      "Fallback error"
    ),
    /002_portfolio_cms_extensions\.sql/
  );

  assert.match(
    formatSupabaseWriteError(
      { code: "PGRST205", message: "Could not find the table 'public.about_profile'" },
      "Fallback error"
    ),
    /002_portfolio_cms_extensions\.sql/
  );
});

test("formatSupabaseWriteError preserves regular database error messages and fallback", () => {
  assert.equal(
    formatSupabaseWriteError({ code: "23505", message: "duplicate key value" }, "Fallback error"),
    "duplicate key value"
  );
  assert.equal(formatSupabaseWriteError(null, "Fallback error"), "Fallback error");
});

test("formatSupabaseWriteError translates permission and schema-cache errors clearly", () => {
  assert.match(
    formatSupabaseWriteError(
      { code: "42501", message: "permission denied for table skills" },
      "Fallback error"
    ),
    /GRANT SELECT/
  );
  assert.match(
    formatSupabaseWriteError(
      { code: "PGRST204", message: "Could not find column in schema cache" },
      "Fallback error"
    ),
    /NOTIFY pgrst/
  );
});
