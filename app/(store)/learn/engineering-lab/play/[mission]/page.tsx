import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BuildSession } from "@/components/circuit-forge/progress-toolbar";
import { LearningBreadcrumb } from "@/components/learn/navigation";
import { getMission, missions } from "@/lib/circuit-forge/model";

type Props = { params: Promise<{ mission: string }> };
const path = "/learn/engineering-lab";

const badges: Record<string, string> = {
  "light-sensor": "Light Scout",
  "light-the-led": "First LED",
  "two-leds": "Parallel Paths",
  "button-control": "Input Engineer",
  "buzzer-alarm": "Sound Check",
  "potentiometer-dimmer": "Ohm’s Law",
};

export function generateStaticParams() {
  return [...missions.map(({ id }) => ({ mission: id })), { mission: "free-design" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { mission } = await params;
  const item = getMission(mission);
  const title = item?.title ?? "Free Design Lab";
  return {
    title: `${title} | CircuitForge`,
    description: item?.summary ?? "Build and save a low-voltage breadboard design in CircuitForge.",
    alternates: { canonical: `${path}/play/${mission}` },
  };
}

async function Mission({ params }: Props) {
  const { mission } = await params;
  const item = getMission(mission);
  const freeDesign = mission === "free-design";
  if (!item && !freeDesign) notFound();
  const title = item?.title ?? "Free Design Lab";
  const recommended = item?.difficulty === "Advanced" ? 30 : item?.difficulty === "Engineer" ? 15 : 8;
  return (
    <>
      <LearningBreadcrumb trail={[{ title: "CircuitForge", href: path }, { title }]} />
      <header className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-[26px] bg-tile-midnight p-5 text-white sm:p-7">
        <div className="min-w-0">
          <h1 className="mt-1 text-[clamp(1.85rem,5vw,3rem)] leading-tight font-black tracking-tight">{title}</h1>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">{item?.objective ?? "Pick parts, snap them to the breadboard and wire your own circuit."}</p>
        </div>
        <Link href={path} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/30 px-3.5 text-sm font-bold hover:bg-white/10">
          All missions
        </Link>
      </header>
      <BuildSession
        key={mission}
        missionId={mission}
        recommendedMinutes={recommended}
        badge={badges[mission] ?? "Circuit Builder"}
        relatedRecipe={{ path: "/learn/recipes", title: "Explore physical recipes" }}
        kit={{ path: "/products/arduino-starter-kit", title: "Shop the Arduino starter kit" }}
      />
      <Link href="/learn/recipes" className="mt-6 inline-flex min-h-11 items-center text-sm font-bold text-brand-strong hover:underline">Explore physical circuit recipes</Link>
    </>
  );
}

export default function MissionPage({ params }: Props) {
  return (
    <div className="container-x py-6 sm:py-8 lg:pb-16">
      <Suspense fallback={<p className="rounded-xl bg-soft p-5 text-base text-ink">Loading mission…</p>}>
        <Mission params={params} />
      </Suspense>
    </div>
  );
}
