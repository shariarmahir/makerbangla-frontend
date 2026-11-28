import type { Metadata } from "next";
import { Suspense } from "react";
import { LearningBreadcrumb } from "@/components/learn/navigation";
import { PersonalStudio } from "@/components/learn/personal-studio";

export const metadata: Metadata = { title: "Create your own circuit | CircuitForge", robots: { index: false } };

export default function CreateCircuitPage() {
  return (
    <div className="container-x py-6 sm:py-8">
      <LearningBreadcrumb trail={[{ title: "CircuitForge", href: "/learn/engineering-lab" }, { title: "Your circuits" }]} />
      <Suspense fallback={<p>Loading your projects…</p>}><PersonalStudio editing={false} /></Suspense>
    </div>
  );
}
