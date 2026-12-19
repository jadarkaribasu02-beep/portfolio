import { handleSortOrderRequest } from "@/lib/reorder-sort-order";

export async function POST(request: Request) {
  return handleSortOrderRequest(request, "personal_interests");
}
