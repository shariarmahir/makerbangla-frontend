import type { CSSProperties } from "react";
import { missions } from "@/lib/circuit-forge/model";
import { competitions } from "@/lib/challenges/catalog";
import { labGuides, recipes } from "@/lib/data/learning";
import { LearnPromos, type LearnPromo } from "./learn-promos";

/**
 * "Why we exist" — the brand story under the hero, in the large-statement style of visittheusa.com:
 * the title runs straight into the statement at the same size, every word rises into place as it scrolls in,
 * then the Learning Hub promo banners. Counts come from the Learning Hub data.
 */
const title: { text: string; tone?: string }[] = [
  { text: "Ideas deserve to" },
  { text: "work.", tone: "text-brand" },
];

const statement: { text: string; tone?: string }[] = [
  { text: "Every semester, good ideas in Bangladesh die quietly — a missing part, a booked lab, theory that never became a circuit. Makerbangla exists so" },
  { text: "the next one works.", tone: "text-brand-strong" },
];

/** Owner-supplied student portraits (cut-outs). */
const person = (name: string, w: number, h: number) => ({ src: `/images/reviews/preview/${name}.webp`, w, h });

/** Splits phrases into animated words; `start` continues the stagger index across blocks. */
function Words({ parts, start = 0 }: { parts: { text: string; tone?: string }[]; start?: number }) {
  let i = start;
  return parts.map((part, p) => (
    <span key={p} className={part.tone}>
      {part.text.split(" ").map((w, j) => (
        <span key={j}>
          <span className="story-word" style={{ "--i": i++ } as CSSProperties}>{w}</span>{" "}
        </span>
      ))}
    </span>
  ));
}

const titleWords = title.reduce((n, p) => n + p.text.split(" ").length, 0);

export function MakerStory() {
  const labCount = labGuides.reduce((n, d) => n + d.labs.length, 0);
  const promos: LearnPromo[] = [
    {
      id: "recipes",
      tone: "yellow",
      kicker: "Circuit Recipes",
      title: "Cook a circuit tonight.",
      text: "Step-by-step builds from first LED to robots — every recipe comes with its exact parts list.",
      stat: { value: recipes.length, label: "recipes ready to build" },
      cta: "Browse recipes",
      href: "/learn/recipes",
      watermark: "Recipes",
      people: [person("nuha", 651, 1000)],
    },
    {
      id: "lab-guides",
      tone: "navy",
      kicker: "Lab Guides",
      title: "Your lab sheet, ready before class.",
      text: "Experiments for your course lab and the kit to bring — by department, by course.",
      stat: { value: labCount, label: `guides across ${labGuides.length} departments` },
      cta: "Find your lab",
      href: "/learn/lab-guides",
      watermark: "Labs",
      people: [person("zayan", 457, 670), person("arisha", 472, 670)],
    },
    {
      id: "circuitforge",
      tone: "blue",
      kicker: "CircuitForge",
      title: "Test it live. Burn nothing.",
      text: "Wire a breadboard in your browser, read live measurements, then order exactly what worked.",
      stat: { value: missions.length, label: "missions plus free design" },
      cta: "Open CircuitForge",
      href: "/learn/engineering-lab",
      watermark: "Forge",
      people: [person("rayan", 524, 651)],
    },
    {
      id: "competitions",
      tone: "sky",
      kicker: "Competitions",
      title: "Build it. Then go win with it.",
      text: "Student competitions with entry, audience and dates — linked to the official organisers.",
      stat: { value: competitions.length, label: "competitions tracked" },
      cta: "See competitions",
      href: "/learn/competitions",
      watermark: "Compete",
      people: [person("inaaya", 510, 971), person("ayaan", 635, 974)],
    },
  ];

  return (
    <section data-ruler-label="Our story" aria-labelledby="story-title" className="bg-white">
      <div className="container-x py-16 sm:py-24">
        <div className="text-[clamp(1.75rem,3.3vw,2.85rem)] leading-[1.16] font-black tracking-[-0.03em] text-pretty text-ink lg:pr-[max(0px,calc(8.5rem-(100vw-100%)/2))]">
          <h2 id="story-title" className="inline">
            <Words parts={title} />
          </h2>
          <p className="inline text-ink/80">
            <Words parts={statement} start={titleWords} />
          </p>
        </div>

        <div className="mt-8 sm:mt-12">
          <LearnPromos slides={promos} />
        </div>
      </div>
    </section>
  );
}
