import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Boxes } from "lucide-react";
import { CircuitCube } from "@/components/circuit-forge/circuit-cube";
import { PlayerStats } from "@/components/circuit-forge/progress-toolbar";
import { LearningBreadcrumb } from "@/components/learn/navigation";

const path = "/learn/engineering-lab";

export const metadata: Metadata = {
  title: "Circuit Cube | CircuitForge",
  description: "Rotate and connect circuit modules to route a signal from power through logic to an LED.",
  alternates: { canonical: `${path}/circuit-cube` },
};

export default function CircuitCubePage() {
  return (
    <div className="container-x py-6 sm:py-8 lg:pb-16">
      <LearningBreadcrumb trail={[{ title: "CircuitForge", href: path }, { title: "Circuit Cube" }]} />
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-[26px] border border-line bg-soft p-5 sm:p-7">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-black tracking-tight text-ink sm:text-4xl"><Boxes aria-hidden className="size-7 text-brand-strong" /> Circuit Cube</h1>
          <p className="mt-2 text-base text-ink-2">Move, rotate and connect the blocks to complete a signal route.</p>
        </div>
        <PlayerStats />
      </header>
      <CircuitCube />
      <Link href={path} className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-strong hover:underline"><ArrowLeft aria-hidden className="size-4" /> All CircuitForge missions</Link>
    </div>
  );
}
