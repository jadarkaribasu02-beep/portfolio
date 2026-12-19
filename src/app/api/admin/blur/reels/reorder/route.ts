import { handleSortOrderRequest } from "@/lib/reorder-sort-order";

export async function POST(request: Request) {
  return handleSortOrderRequest(request, "blur_reels", "display_order");
}
