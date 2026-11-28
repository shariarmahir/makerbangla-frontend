import { ChallengesManager } from "@/components/dashboard/challenges-manager";
import { PageHeader } from "@/components/dashboard/ui";
import { requireUser } from "@/lib/admin/auth";
import { readDb } from "@/lib/admin/db";
import { products } from "@/lib/data/catalog";

export const metadata = { title: "Learning Hub" };

export default async function DashboardLearningPage() {
  await requireUser("learning");
  const db = await readDb();
  return (
    <>
      <PageHeader title="Learning Hub" />
      <ChallengesManager key={db.challenges.length} challenges={db.challenges} products={products.map(({ slug, name }) => ({ slug, name }))} />
    </>
  );
}
