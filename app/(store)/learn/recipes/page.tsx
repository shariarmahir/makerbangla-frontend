import type { Metadata } from "next";
import Link from "next/link";
import { CircuitBoard } from "lucide-react";
import { LearningHero } from "@/components/learn/learning-hero";
import { LearningNav } from "@/components/learn/navigation";
import { RecipeLibrary } from "@/components/learn/recipe-library";
import { productVisual } from "@/lib/catalog";
import { recipes } from "@/lib/data/learning";
import { recipeTopic } from "@/lib/learning-hub/content";

const title = "Circuit recipes";
const description = "Find a circuit or engineering project by topic and skill level. Each Makerbangla recipe includes build steps and a parts list.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/learn/recipes" },
  openGraph: { title, description, url: "/learn/recipes" },
};

export default function RecipesPage() {
  const library = recipes.map(({ slug, title, level, hours, tone, outcome, product }) => ({
    slug, title, level, hours, tone, outcome, topic: recipeTopic(slug), image: productVisual(product).src,
  }));
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8">
      <LearningNav active="recipes" />
      <LearningHero
        title={<>Circuit <span className="text-tile-yellow">recipes</span></>}
        description="Pick a project with a parts list and build steps, or write your own recipe to test in CircuitForge."
        image="/images/banners/breadboard.webp"
        primary={{ href: "/learn/recipes/create", label: "Create a recipe" }}
        secondary={{ href: "#recipe-library", label: "Browse recipes" }}
      />
      <div id="recipe-library" className="scroll-mt-36"><RecipeLibrary recipes={library} /></div>
      <section aria-label="Practise circuit basics" className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-soft p-5 sm:p-6">
        <p className="font-semibold text-ink-2">New to a breadboard? Try an interactive LED circuit before you build your first project.</p>
        <Link href="/learn/engineering-lab/play/light-the-led" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-tile-midnight px-4 text-sm font-bold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong">
          <CircuitBoard aria-hidden className="size-4" /> Play CircuitForge
        </Link>
      </section>
    </div>
  );
}
