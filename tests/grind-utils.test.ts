import assert from "node:assert/strict";
import test from "node:test";
import {
  cleanGrindUsername,
  normalizeGrindPlatform,
  parseNullableNonNegativeInt,
  resolveGrindProfileUrl,
  sanitizeExtraStats,
  sanitizeGrindUrl,
} from "../src/lib/grind-utils.ts";

test("grind-utils normalizes platforms, handles, URLs, stats, and rejects unsafe schemes", () => {
  assert.equal(normalizeGrindPlatform("leetcode"), "leetcode");
  assert.equal(normalizeGrindPlatform("unknown_site"), "other");
  assert.equal(cleanGrindUsername("  @@karibasu_dev "), "karibasu_dev");

  assert.equal(
    sanitizeGrindUrl("javascript:alert(1)"),
    ""
  );
  assert.equal(
    resolveGrindProfileUrl("leetcode", "", "karibasu"),
    "https://leetcode.com/u/karibasu/"
  );
  assert.equal(
    resolveGrindProfileUrl("geeksforgeeks", "", "karibasu"),
    "https://www.geeksforgeeks.org/user/karibasu/"
  );
  assert.equal(
    resolveGrindProfileUrl("codeforces", "", "karibasu"),
    "https://codeforces.com/profile/karibasu"
  );
  assert.equal(
    resolveGrindProfileUrl("other", "https://atcoder.jp/users/test", ""),
    "https://atcoder.jp/users/test"
  );
  assert.equal(resolveGrindProfileUrl("leetcode", "", ""), "");

  assert.equal(parseNullableNonNegativeInt(""), null);
  assert.equal(parseNullableNonNegativeInt(-5), null);
  assert.equal(parseNullableNonNegativeInt("1425.4"), 1425);
  assert.deepEqual(sanitizeExtraStats({ Streak: "45d", Easy: 120, Empty: "   " }), {
    Streak: "45d",
    Easy: 120,
  });
});
