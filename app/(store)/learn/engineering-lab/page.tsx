import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { MissionLauncher } from "@/components/circuit-forge/mission-launcher";
import { LearningNav } from "@/components/learn/navigation";
import { site } from "@/lib/site";

const title = "CircuitForge: Engineering Lab";
const path = "/learn/engineering-lab";
const description = "Build circuits on an interactive breadboard, follow live signal and current paths, and solve engineering missions.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path, images: ["/images/learning/circuit-forge.webp"] },
};

export default function EngineeringLabPage() {
  return (
    <div className="container-x py-6 sm:py-9 lg:pb-20">
      <LearningNav active="circuit-forge" />
      <MissionLauncher />
      <section aria-label="CircuitForge help" className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-soft p-4 sm:p-5">
        <a href={`mailto:${site.email}?subject=CircuitForge%20help`} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-strong hover:underline">
          <Mail aria-hidden className="size-4" /> Email MakerBangla for help
        </a>
      </section>
    </div>
  );
}
