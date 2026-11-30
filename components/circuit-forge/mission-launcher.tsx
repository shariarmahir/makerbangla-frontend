import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Suspense } from "react";
import { ProductVisual } from "@/components/product/product-visual";
import { LearningHero } from "@/components/learn/learning-hero";
import { missions } from "@/lib/circuit-forge/model";
import { getMember } from "@/lib/account/service";
import { PlayerStats } from "./progress-toolbar";
import { LearningPath } from "./learning-path";

const images: Record<string, string> = {
  "light-the-led": "led-5mm-assorted",
  "two-leds": "resistor-kit",
  "button-control": "jumper-wire-set",
  "buzzer-alarm": "breadboard-830",
  "potentiometer-dimmer": "digital-multimeter",
};

const path = "/learn/engineering-lab";
const backgrounds = ["bg-tile-yellow", "bg-tile-sky", "bg-stage", "bg-tile-butter", "bg-tile-sky"];

async function LearningProgress() {
  const member = await getMember();
  return (
    <>
      {member && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 sm:px-5">
        <p className="text-sm font-semibold text-subtle">Progress saved on this device</p>
        <PlayerStats />
      </div>}
      <LearningPath showProgress={Boolean(member)} />
    </>
  );
}

export function MissionLauncher() {
  return (
    <>
      <LearningHero
        title="CircuitForge"
        description="Place components on an interactive breadboard, trace current and signals, and use wiring checks to debug your own designs."
        image="/images/learning/circuit-forge.webp"
        primary={{ href: path + "/create", label: "Create your own circuit" }}
        secondary={{ href: "#learning-levels", label: "Browse guided levels" }}
      />

      <Suspense fallback={<LearningPath />}><LearningProgress /></Suspense>

      <section id="missions" aria-labelledby="mission-title" className="mt-12 scroll-mt-40 sm:mt-16">
        <h2 id="mission-title" className="text-3xl font-black tracking-tight text-ink sm:text-4xl">Choose a mission</h2>
        <p className="mt-2 text-base text-subtle">Start with a single LED, then move on to parallel circuits, switches, and dimming.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {missions.map((mission, index) => (
            <Link key={mission.id} href={`${path}/play/${mission.id}`} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-white transition hover:border-brand-strong hover:shadow-lg">
              <div className={`relative isolate h-36 overflow-hidden sm:h-44 ${backgrounds[index % backgrounds.length]}`}>
                <span aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,white,transparent_68%)] opacity-65" />
                {mission.id === "light-sensor" ? (
                  <Image src="/images/learning/circuit-photoresistor.webp" alt="" width={400} height={400} className="mx-auto h-full w-auto object-contain p-5 drop-shadow-lg" />
                ) : (
                  <ProductVisual slug={images[mission.id] ?? "breadboard-830"} alt="" inset="p-4" sizes="(min-width: 1024px) 400px, (min-width: 640px) 320px, 90vw" className="motion-safe:transition-transform motion-safe:group-hover:scale-105" />
                )}
              </div>
              <div className="flex flex-1 flex-col gap-1.5 p-4 sm:p-5">
                <h3 className="flex items-center justify-between gap-3 text-xl font-black tracking-tight text-ink">{mission.title}<ArrowUpRight aria-hidden className="size-4 shrink-0 text-brand-strong" /></h3>
                <p className="mb-2 text-sm text-ink-2">{mission.summary}</p>
                <p className="mt-auto flex flex-wrap gap-x-3 gap-y-1 border-t border-line pt-3 text-xs font-bold text-subtle">
                  <span>{mission.difficulty}</span>
                  <span>{mission.difficulty === "Advanced" ? 30 : mission.difficulty === "Engineer" ? 15 : 8} min standard</span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="other-labs" className="mt-12 sm:mt-16">
        <h2 id="other-labs" className="text-3xl font-black tracking-tight text-ink">Other ways to play</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Link href={`${path}/circuit-cube`} className="flex min-h-40 flex-col justify-between gap-4 rounded-2xl bg-tile-midnight p-5 text-white shadow-sm transition hover:bg-ink sm:p-6">
            <div><h3 className="text-xl font-black text-tile-yellow">Circuit Cube</h3><p className="mt-1 text-sm">Rotate and rearrange modules to route a signal.</p></div>
          </Link>
          <Link href={`${path}/create`} className="flex min-h-40 flex-col justify-between gap-4 rounded-2xl border border-line bg-tile-sky/45 p-5 text-ink shadow-sm transition hover:border-brand sm:p-6">
            <div><h3 className="text-xl font-black">Your circuits</h3><p className="mt-1 text-sm">Create and revisit your own breadboard designs and recipes.</p></div>
          </Link>
        </div>
      </section>

      <Link href="/shop?category=prototyping" className="mt-7 inline-flex min-h-11 items-center text-sm font-bold text-brand-strong hover:underline">Shop breadboards and circuit components</Link>
    </>
  );
}
