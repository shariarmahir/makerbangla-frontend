import { ChallengesManager } from "@/components/dashboard/challenges-manager";
import { ProjectsManager } from "@/components/dashboard/projects-manager";
import { PageHeader } from "@/components/dashboard/ui";
import { requireUser } from "@/lib/admin/auth";
import { adminLearning } from "@/lib/learning-store";
import { mergeChallenges } from "@/lib/challenges/published";
import { storeProducts } from "@/lib/backend";
import { products as builtInProducts } from "@/lib/data/catalog";
import { isSeedProject, mergeProjects } from "@/lib/maker-projects/data";

export const metadata = { title: "Learning Hub" };

export default async function DashboardLearningPage() {
  await requireUser("learning");
  const db = await adminLearning();
  const products = await storeProducts().catch(() => builtInProducts);
  const productOptions = products.map(({ slug, name }) => ({ slug, name }));
  const projects = mergeProjects(db).map(({ slug, title, category, cover, steps, published, featured }) => ({
    slug, title, category, cover, steps: steps.length, published, featured, imported: isSeedProject(slug),
  }));
  const challenges = mergeChallenges(db);
  return (
    <>
      <PageHeader title="Learning Hub" />
      <div className="space-y-5">
        <ProjectsManager projects={projects} products={productOptions} removed={db.removedProjects.length} />
        <ChallengesManager key={challenges.map(({ slug }) => slug).join()} challenges={challenges} products={productOptions} />
      </div>
    </>
  );
}
