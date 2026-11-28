import { cacheTag } from "next/cache";
import { readDb } from "@/lib/admin/db";

export async function activePromos() {
  "use cache";
  cacheTag("promos");
  const { promos } = await readDb();
  return promos.filter((promo) => promo.active);
}
