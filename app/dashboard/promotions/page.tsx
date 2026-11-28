import { PromosManager } from "@/components/dashboard/promos-manager";
import { PageHeader } from "@/components/dashboard/ui";
import { requireUser } from "@/lib/admin/auth";
import { readDb } from "@/lib/admin/db";
import { hasBackend, storeProducts } from "@/lib/backend";
import { teamData } from "@/lib/admin/action";
import type { Promo } from "@/lib/admin/types";
import { productVisual } from "@/lib/catalog";

export const metadata = { title: "Promotions" };

export default async function PromotionsPage() {
  await requireUser("promotions");
  const db = hasBackend()
    ? { promos: await teamData<Promo[]>("/promos"), products: (await storeProducts()).map((p) => ({ ...p, active: true, image: productVisual(p.slug, p.image).src })) }
    : await readDb();
  return (
    <>
      <PageHeader title="Promotions" />
      <PromosManager promos={db.promos} products={db.products.filter((p) => p.active)} />
    </>
  );
}
