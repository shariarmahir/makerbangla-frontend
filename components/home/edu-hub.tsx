import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, FlaskConical, Layers } from "lucide-react";
import { MagicLink } from "@/components/ui/magic-button";
import { products } from "@/lib/data/catalog";
import cutouts from "@/lib/data/cutouts.json";
import { labGuides, recipes } from "@/lib/data/learning";
import { deptTone, tones } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { AnimatedLink } from "./animated-link";
import { heroTones } from "./hero-tones";

const steps = ["Pick a project", "Get the exact parts", "Build it step by step"];

/** The first recipe's parts that have a transparent cut-out: big, small, small. */
const recipeParts = recipes[0].parts.filter((p) => cutouts.includes(p)).slice(0, 3);
const partSpots = [
  "right-[14%] top-[6%] w-[62%] rotate-[-8deg]",
  "right-0 bottom-[2%] w-[38%] rotate-[10deg] [animation-delay:-2s]",
  "left-[4%] bottom-0 w-[34%] rotate-[-4deg] [animation-delay:-4s]",
];

export function EduHub() {
  const stats = [
    { icon: FlaskConical, value: recipes.length, label: "Circuit recipes" },
    { icon: BookOpen, value: labGuides.length, label: "Department lab guides" },
    { icon: Layers, value: products.length, label: "Lab-ready parts" },
  ];
  return (
    <section data-ruler-label="Learn" aria-label="Education Hub" className="container-x reveal section-y grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      {/* Education Hub */}
      <div className="group/hub relative isolate flex flex-col overflow-hidden rounded-[26px] bg-tile-midnight p-6 text-white shadow-[0_24px_60px_-28px_rgb(10_20_60/0.55)] sm:p-9">
        <Image
          src="/images/banners/lab.webp"
          alt=""
          fill
          sizes="(min-width:1024px) 760px, 100vw"
          quality={75}
          className="-z-20 scale-[1.04] object-cover object-[78%_center] transition-transform duration-[1.4s] ease-out group-hover/hub:scale-100"
        />
        <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,var(--color-tile-midnight)_0%,color-mix(in_oklab,var(--color-tile-midnight)_90%,transparent)_42%,color-mix(in_oklab,var(--color-tile-midnight)_45%,transparent)_78%,color-mix(in_oklab,var(--color-tile-midnight)_25%,transparent)_100%)]" />
        <span aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-linear-to-t from-tile-midnight/85 to-transparent" />
        <h2 className="text-[clamp(1.9rem,3.6vw,2.9rem)] leading-none font-black tracking-tight text-accent-yellow">
          Education <span className="text-white">Hub</span>
        </h2>
        <p className="mt-3 max-w-md text-[14px] text-white/80">Solve circuit puzzles, find team challenges and get the parts for your next project.</p>

        <div className="mt-7 grid grid-cols-3 gap-3">
          {stats.map(({ icon: Icon, value, label }) => (
            <div key={label} className="rounded-2xl bg-white/[0.07] p-3.5 ring-1 ring-white/15 backdrop-blur-md sm:p-4">
              <Icon className="size-5 text-accent-yellow" />
              <p className="mt-2 text-[clamp(1.4rem,2.6vw,2rem)] leading-none font-black tabular-nums">{value}</p>
              <p className="mt-1 text-[11px] leading-tight text-white/70 sm:text-[12px]">{label}</p>
            </div>
          ))}
        </div>

        <ul className="mt-6 flex flex-wrap gap-2">
          {labGuides.map((g) => {
            const t = tones[deptTone[g.department] ?? "white"];
            return (
              <li key={g.department}>
                <Link href={`/learn/lab-guides/${g.department.toLowerCase()}`} className={cn("inline-block rounded-full px-3.5 py-1.5 text-[11.5px] font-black transition-transform hover:-translate-y-0.5", t.bg, t.text)}>
                  {g.department}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 flex flex-wrap gap-4 lg:mt-auto lg:pt-8">
          <AnimatedLink href="/learn" icon="sparkles" variant="accent" rainbow>Explore the Hub</AnimatedLink>
          <MagicLink href="/learn/lab-guides" variant="light">Lab Guides</MagicLink>
        </div>
      </div>

      {/* Make Your Recipe */}
      <div className={cn("relative isolate flex flex-col overflow-hidden rounded-[26px] p-6 text-tile-navy shadow-[0_24px_60px_-28px_rgb(120_80_0/0.45)] sm:p-9", heroTones.yellow.bg)}>
        <span aria-hidden className="absolute -right-20 -bottom-20 -z-10 size-64 rounded-full bg-white/30" />
        <div aria-hidden className="pointer-events-none absolute top-6 right-6 hidden aspect-[4/3] w-[46%] sm:block lg:top-8 lg:right-8">
          <span className="absolute inset-[12%] rounded-full bg-white/45 blur-2xl" />
          {recipeParts.map((slug, i) => (
            <div key={slug} className={cn("absolute aspect-square motion-safe:animate-[float_6s_ease-in-out_infinite]", partSpots[i])}>
              <Image src={`/images/cutouts/${slug}.webp`} alt="" fill sizes="(min-width:1024px) 240px, 30vw" quality={80} className="cutout-shadow object-contain" />
            </div>
          ))}
        </div>
        <h2 className="text-[clamp(1.9rem,3.6vw,2.9rem)] leading-none font-black tracking-tight">
          Make Your <span className="block text-white [paint-order:stroke_fill] [-webkit-text-stroke:0.09em_var(--color-tile-navy)]">Recipe</span>
        </h2>
        <ol className="mt-6 space-y-3">
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-3 text-[14px] font-bold">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-tile-navy text-[12px] text-accent-yellow">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        <ul className="mt-6 grid gap-x-5 gap-y-2 border-t border-ink/15 pt-5 sm:grid-cols-2">
          {recipes.slice(0, 4).map((r) => (
            <li key={r.slug}>
              <Link href={`/learn/${r.slug}`} className="group inline-flex items-center gap-1 text-[13px] font-bold">
                <span className="underline-offset-4 group-hover:underline">{r.title}</span>
                <ArrowUpRight className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 lg:mt-auto lg:pt-8">
          <AnimatedLink href={`/learn/${recipes[0].slug}`} icon="rocket" size="lg" rainbow>Start</AnimatedLink>
        </div>
      </div>
    </section>
  );
}
