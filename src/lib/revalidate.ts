import { revalidatePath } from "next/cache";

export function revalidatePortfolioPaths() {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/gallery");
  revalidatePath("/albums");
  revalidatePath("/projects");
  revalidatePath("/achievements");
}
