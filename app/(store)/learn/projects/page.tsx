import type { Metadata } from "next";
import { Suspense } from "react";
import { LearningHero } from "@/components/learn/learning-hero";
import { LearningNav } from "@/components/learn/navigation";
import { ProjectLibrary } from "@/components/learn/project-library";
import { listProjectCards } from "@/lib/maker-projects/data";

const title = "Maker projects";
const description = "Real electronics builds by MakerBangla: robots, IoT devices, wearables, clocks and lab tools, each with a supplies list and step-by-step photos.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/learn/projects" },
  openGraph: { title, description, url: "/learn/projects" },
};

async function Library() {
  return <ProjectLibrary projects={await listProjectCards()} />;
}

export default function ProjectsPage() {
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8">
      <LearningNav active="projects" />
      <LearningHero
        title={<>Maker <span className="text-tile-yellow">projects</span></>}
        description="Complete builds from the MakerBangla workbench, with supplies, wiring, code and photos for every step."
        image="/images/banners/breadboard.webp"
        primary={{ href: "#project-library", label: "Browse projects" }}
        secondary={{ href: "/learn/recipes", label: "Circuit recipes" }}
      />
      <div id="project-library" className="scroll-mt-36">
        <Suspense fallback={<div aria-hidden className="mt-8 h-96 rounded-2xl bg-soft" />}><Library /></Suspense>
      </div>
    </div>
  );
}
