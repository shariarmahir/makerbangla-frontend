import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, GraduationCap, Mail, Trophy, UsersRound } from "lucide-react";
import { LearningHero } from "@/components/learn/learning-hero";
import { LearningNav } from "@/components/learn/navigation";
import { ProductVisual } from "@/components/product/product-visual";
import { ProductCard } from "@/components/product/product-card";
import { MagicLink } from "@/components/ui/magic-button";
import { getProduct } from "@/lib/catalog";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const title = "Makerbangla Learning Hub";
const description = "Play CircuitForge, follow circuit recipes, find lab equipment by department and discover engineering challenges and competitions.";

export const metadata: Metadata = {
  title: "Learning Hub",
  description,
  alternates: { canonical: "/learn" },
  openGraph: { title, description, url: "/learn" },
};

const paths = [
  { id: "recipes", title: "Circuit recipes", href: "/learn/recipes", Icon: BookOpen, product: "ne555-timer-ic", surface: "bg-tile-sky/65", description: "Find a project by topic or skill level. Each recipe tells you what to build, which parts to use, and how to get started.", action: "Find a recipe" },
  { id: "lab-guides", title: "Lab guides", href: "/learn/lab-guides", Icon: GraduationCap, product: "digital-multimeter", surface: "bg-tile-butter/75", description: "Look up experiments, measurement tools, and equipment lists for your department’s lab courses.", action: "Choose your department" },
  { id: "team-challenges", title: "Team challenges", href: "/learn/challenges", Icon: UsersRound, product: "arduino-starter-kit", surface: "bg-tile-sky/65", description: "Build against a brief set by Makerbangla. See the team size, judging criteria, and entry terms before you apply.", action: "Explore challenges" },
  { id: "competitions", title: "Competitions", href: "/learn/competitions", Icon: Trophy, product: "nema17-stepper-motor", surface: "bg-tile-butter/75", description: "Find events in Bangladesh and internationally. Filter by education level, entry fee, deadline, and recognition.", action: "Find an event" },
] as const;

const labProducts = ["breadboard-830", "jumper-wire-set", "resistor-kit", "digital-multimeter"]
  .map(getProduct)
  .filter((product) => product !== undefined);

export default function LearnPage() {
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8 sm:pb-20">
      <LearningNav active="overview" />
      <LearningHero
        title={<>Learn by <span className="text-tile-yellow">building</span></>}
        description="Practise on a virtual breadboard, then use a circuit recipe or lab guide to build with real components."
        image="/images/learning/circuit-forge.webp"
        primary={{ href: "/learn/engineering-lab", label: "Open CircuitForge" }}
        secondary={{ href: "#learning-paths", label: "Explore learning paths" }}
      />

      <section id="learning-paths" aria-labelledby="learning-paths-title" className="mt-10 scroll-mt-28 sm:mt-14">
        <h2 id="learning-paths-title" className="text-[clamp(1.95rem,4.5vw,3.15rem)] leading-tight font-black tracking-[-0.045em] text-ink">Find your next build</h2>
        <ul className="mt-5 grid gap-4 sm:mt-6 md:grid-cols-2">
          {paths.map(({ id, href, title: pathTitle, description: summary, Icon, product, surface, action }) => (
            <li key={id} id={id} className="scroll-mt-32">
              <Link href={href} className="group grid h-full min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,2fr)] overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_14px_38px_-30px_rgb(14_31_77/0.43)] transition hover:border-brand hover:shadow-[0_18px_40px_-28px_rgb(14_31_77/0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong">
                <div className={cn("relative isolate min-h-36", surface)}>
                  <span aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,white,transparent_66%)] opacity-80" />
                  <ProductVisual slug={product} alt="" sizes="(min-width:1280px) 220px, (min-width:768px) 16vw, 33vw" inset="p-[10%]" className="transition-transform duration-300 motion-safe:group-hover:scale-105" />
                </div>
                <div className="flex min-w-0 flex-col p-4 sm:p-6">
                  <h3 className="flex items-center gap-2 text-lg leading-tight font-black tracking-tight text-ink sm:text-xl"><Icon aria-hidden className="size-5 shrink-0 text-brand-strong" />{pathTitle}</h3>
                  <p className="mt-2 mb-4 text-sm leading-relaxed text-subtle">{summary}</p>
                  <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-bold text-brand-strong group-hover:underline">{action}<ArrowUpRight aria-hidden className="size-4 shrink-0" /></span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="workbench-picks" className="mt-10 rounded-[28px] border border-line bg-soft/70 px-4 pt-6 sm:mt-14 sm:px-7 sm:pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="workbench-picks" className="text-[clamp(1.75rem,4vw,2.7rem)] font-black tracking-tight text-ink">Stock your workbench</h2>
            <p className="mt-1 text-base text-ink-2">Start with a breadboard, jumpers, resistors, and a multimeter for your first experiments.</p>
          </div>
          <MagicLink href="/shop?category=prototyping" variant="accent">Shop circuit parts</MagicLink>
        </div>
        <div tabIndex={0} role="region" aria-label="Recommended learning products" className="-mx-1 mt-2 grid snap-x auto-cols-[minmax(14rem,72%)] grid-flow-col gap-3 overflow-x-auto px-1 pt-10 pb-6 sm:auto-cols-[minmax(15rem,44%)] sm:gap-4 lg:auto-cols-[minmax(0,1fr)]">
          {labProducts.map((product) => <ProductCard key={product.slug} product={product} className="min-w-0 snap-start" sizes="(min-width:1280px) 300px, (min-width:1024px) 25vw, (min-width:640px) 44vw, 72vw" />)}
        </div>
      </section>

      <section aria-labelledby="learning-help-title" className="mt-12 flex flex-wrap items-start justify-between gap-4 rounded-[22px] border border-line bg-soft px-5 py-5 sm:mt-14 sm:px-7">
        <div>
          <h2 id="learning-help-title" className="text-xl font-black tracking-tight text-ink">Need help choosing a project?</h2>
          <a href={`mailto:${site.email}?subject=Learning%20Hub%20help`} className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-strong hover:underline">
            <Mail aria-hidden className="size-4" /> Email Makerbangla
          </a>
        </div>
      </section>
    </div>
  );
}
