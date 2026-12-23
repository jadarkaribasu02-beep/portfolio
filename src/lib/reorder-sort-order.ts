import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { revalidatePortfolioPaths } from "@/lib/revalidate";
import { formatSupabaseWriteError } from "@/lib/supabase-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type OrderableTable =
  | "skills"
  | "skill_categories"
  | "personal_interests"
  | "media_items"
  | "blur_reels"
  | "grind_profiles";

/** Persist contiguous 0-based sort indices for an ordered list of row IDs. */
export async function handleSortOrderRequest(
  request: Request,
  table: OrderableTable,
  orderColumn: "sort_order" | "display_order" = "sort_order"
): Promise<NextResponse> {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
  }

  try {
    const body = (await request.json()) as { orderedIds?: unknown };
    if (!Array.isArray(body.orderedIds)) {
      return NextResponse.json({ error: "orderedIds array is required." }, { status: 400 });
    }

    const cleanIds = Array.from(
      new Set(
        body.orderedIds.filter(
          (id): id is string => typeof id === "string" && id.trim().length > 0
        )
      )
    );

    if (cleanIds.length === 0) {
      return NextResponse.json({ error: "orderedIds must not be empty." }, { status: 400 });
    }

    const results = await Promise.all(
      cleanIds.map((id, index) =>
        supabase
          .from(table)
          .update(orderColumn === "display_order" ? { display_order: index } : { sort_order: index })
          .eq("id", id)
      )
    );

    const firstError = results.find((res) => res.error)?.error;
    if (firstError) {
      return NextResponse.json(
        { error: formatSupabaseWriteError(firstError, `Failed to reorder ${table}.`) },
        { status: 400 }
      );
    }

    revalidatePortfolioPaths();
    return NextResponse.json({ ok: true, orderedIds: cleanIds });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
