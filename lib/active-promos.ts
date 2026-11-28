import { cacheTag } from "next/cache";
import { readDb } from "@/lib/admin/db";
import { backendRequest, hasBackend } from "@/lib/backend";
import type { Promo } from "@/lib/admin/types";

export async function activePromos() {
  "use cache";
  cacheTag("promos");
  if (hasBackend()) {
    const result = await backendRequest<Promo[]>("/promos");
    return result.ok ? result.data : [];
  }
  const { promos } = await readDb();
  return promos.filter((promo) => promo.active);
}
