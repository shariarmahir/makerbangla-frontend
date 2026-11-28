import type { Metadata } from "next";
import { Suspense } from "react";
import { LearningBreadcrumb } from "@/components/learn/navigation";
import { PersonalStudio } from "@/components/learn/personal-studio";

export const metadata: Metadata = { title: "Create a circuit recipe", robots: { index: false } };

export default function CreateRecipePage() {
  return (
    <div className="container-x py-6 sm:py-8">
      <LearningBreadcrumb trail={[{ title: "Circuit recipes", href: "/learn/recipes" }, { title: "Your recipes" }]} />
      <Suspense fallback={<p>Loading your recipes…</p>}><PersonalStudio editing /></Suspense>
    </div>
  );
}
