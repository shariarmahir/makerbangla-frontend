import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Clock, Cpu, GraduationCap, ListChecks, Mail, Package, Trophy, UsersRound, Wrench } from "lucide-react";
import { ArticleCard } from "@/components/home/tech-insights";
import { heroTones } from "@/components/home/hero-tones";
import { OfferBadge } from "@/components/product/offer-badge";
import { ProductCard } from "@/components/product/product-card";
import { ProductVisual } from "@/components/product/product-visual";
import { MagicAnchor, MagicFace, MagicLink } from "@/components/ui/magic-button";
import { competitionPath, competitions, competitionStatus, teamChallengePath, type Competition, type TeamChallenge } from "@/lib/challenges/catalog";
import { listPublishedChallenges } from "@/lib/challenges/published";
import { productLookup } from "@/lib/backend";
import type { Product } from "@/lib/data/catalog";
import { missions } from "@/lib/circuit-forge/model";
import { articles } from "@/lib/data/articles";
import { labGuides, recipes, type Recipe } from "@/lib/data/learning";
import { listProjectCards } from "@/lib/maker-projects/data";
import { projectPath, projectsPath, type ProjectCard as ProjectCardData } from "@/lib/maker-projects/types";
import { site } from "@/lib/site";
import { bdt, cn } from "@/lib/utils";
import { deptTone, levelTone, tones } from "@/lib/tones";

/** Clock for "upcoming" competitions, refreshed hourly (server components may not read the clock outside a cache). */
async function hubNow() {
  "use cache";
  cacheLife("hours");
  return Date.now();
}

const fmtDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: "Asia/Dhaka" });
const fmtMonth = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "Asia/Dhaka" });
const fmtFull = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

/** Sum of the catalog prices of a recipe's parts (placeholder catalog prices until the backend). */
type Lookup = (slug: string) => Product | undefined;
const partsTotal = (r: Recipe, find: Lookup) => r.parts.reduce((sum, slug) => sum + (find(slug)?.price ?? 0), 0);

function SectionHead({ id, title, accent, link }: { id: string; title: string; accent: string; link?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <h2 id={id} className="text-[clamp(1.5rem,3vw,2.35rem)] leading-none font-black tracking-[-0.035em] text-ink">
        {title} <span className="text-brand">{accent}</span>
      </h2>
      {link && (
        <MagicLink href={link.href} variant="light" size="sm" className="shrink-0">
          {link.label} <ArrowRight className="size-4" />
        </MagicLink>
      )}
    </div>
  );
}

/* ── Hero ─────────────────────────────────────────────────────────────── */

function Hero({ upcoming, projects }: { upcoming: number; projects: number }) {
  const stats = [
    { value: projects, label: "Maker projects" },
    { value: recipes.length, label: "Circuit recipes" },
    { value: missions.length, label: "CircuitForge missions" },
    { value: upcoming, label: "Open & upcoming events" },
  ];
  return (
    <header data-ruler-label="Learn" className={cn("relative isolate overflow-hidden rounded-[30px] text-white shadow-[0_34px_70px_-40px_rgb(14_31_77/0.9)] lg:rounded-[36px]", heroTones.navy.bg)}>
      <span aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] bg-size-[22px_22px] [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_75%)]" />
      <span aria-hidden className="absolute -top-32 right-[18%] -z-10 size-96 rounded-full bg-tile-blue/40 blur-3xl" />
      <p aria-hidden className="pointer-events-none absolute right-[-1%] bottom-[-0.14em] -z-10 text-[clamp(5rem,15vw,13rem)] leading-none font-black tracking-tight whitespace-nowrap text-white/[0.05] uppercase select-none">Learn</p>

      <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-10 lg:p-14">
        <div>
          <h1 className="max-w-[13ch] text-[clamp(2.4rem,5.4vw,4.6rem)] leading-[0.98] font-black tracking-[-0.05em] text-balance">
            Learn by <span className="text-tile-yellow">building.</span>
          </h1>
          <p className="mt-5 max-w-[46ch] text-[15.5px] leading-relaxed text-white/80 sm:text-[17px]">
            Practise on a virtual breadboard, follow a recipe with the exact parts, gear up for your department&apos;s labs and enter real competitions.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <MagicLink href="/learn/engineering-lab" variant="accent" size="lg" rainbow>
              Open CircuitForge <ArrowRight className="size-4" />
            </MagicLink>
            <MagicLink href="#maker-projects" variant="light" size="lg">
              Maker projects
            </MagicLink>
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/12 ring-1 ring-white/12 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="bg-tile-midnight/45 px-4 py-3.5 backdrop-blur-sm">
                <dd className="text-[clamp(1.5rem,2.4vw,2rem)] leading-none font-black text-tile-yellow tabular-nums">{s.value}</dd>
                <dt className="mt-1.5 text-[12px] leading-tight font-semibold text-white/70">{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>

        {/* A tilted CircuitForge "screen" with real parts floating around it */}
        <div aria-hidden className="relative mx-auto w-full max-w-xl [perspective:1400px]">
          <div className="relative aspect-[3/2] overflow-hidden rounded-[22px] shadow-[0_40px_70px_-30px_rgb(0_0_0/0.75)] ring-1 ring-white/20 lg:[transform:rotateY(-12deg)_rotateX(5deg)]">
            <Image src="/images/banners/lab.webp" alt="" fill preload sizes="(min-width:1024px) 560px, 92vw" className="object-cover" />
            <span className="absolute inset-0 bg-linear-to-tr from-tile-midnight/40 via-transparent to-white/10" />
          </div>
          {[
            { src: "/images/learning/circuit-led.webp", cls: "-top-6 left-[8%] w-[17%]" },
            { src: "/images/learning/circuit-battery.webp", cls: "-bottom-7 left-[-3%] w-[19%] [animation-delay:-2s]" },
            { src: "/images/learning/circuit-switch.webp", cls: "-right-4 top-[38%] w-[16%] [animation-delay:-4s]" },
          ].map((p) => (
            <div key={p.src} className={cn("absolute aspect-square motion-safe:animate-[float_6s_ease-in-out_infinite]", p.cls)}>
              <Image src={p.src} alt="" fill sizes="120px" className="object-contain drop-shadow-[0_14px_18px_rgb(0_0_0/0.45)]" />
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}

/* ── Everything in the hub (bento) ───────────────────────────────────── */

function Tile({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative isolate flex min-h-60 flex-col overflow-hidden rounded-[26px] p-6 transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_30px_55px_-32px_rgb(14_31_77/0.75)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-strong sm:p-7",
        className,
      )}
    >
      {children}
    </Link>
  );
}

function TileHead({ Icon, count, label, title, dark }: { Icon: typeof Cpu; count: number; label: string; title: string; dark?: boolean }) {
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className={cn("grid size-10 place-items-center rounded-full", dark ? "bg-white/12" : "bg-white/70")}>
          <Icon aria-hidden className="size-5" />
        </span>
        <span className={cn("grid size-10 place-items-center rounded-full transition-[rotate,background-color] duration-300 group-hover:rotate-45", dark ? "bg-white/12 group-hover:bg-tile-yellow group-hover:text-tile-navy" : "bg-white group-hover:bg-tile-navy group-hover:text-tile-yellow")}>
          <ArrowUpRight aria-hidden className="size-4" />
        </span>
      </div>
      <h3 className="mt-5 text-[clamp(1.3rem,1.9vw,1.6rem)] leading-tight font-black tracking-tight">{title}</h3>
      <p className="mt-1 text-[13px] font-bold opacity-75">
        <b className="tabular-nums">{count}</b> {label}
      </p>
    </>
  );
}

function Bento({ next, projects, challenges }: { next?: Competition; projects: readonly ProjectCardData[]; challenges: readonly TeamChallenge[] }) {
  const covers = projects.filter((p) => p.featured).slice(0, 4);
  const levels = [...new Set(missions.map((m) => m.difficulty))];
  return (
    <section data-ruler-label="Explore" aria-labelledby="hub-everything" className="mt-14 sm:mt-20">
      <SectionHead id="hub-everything" title="Everything in the" accent="hub" />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[auto_auto]">
        {/* CircuitForge: the big tile */}
        <li className="sm:col-span-2 lg:row-span-2">
          <Tile href="/learn/engineering-lab" className="h-full min-h-[26rem] justify-end bg-tile-midnight text-white">
            <Image src="/images/learning/circuit-forge.webp" alt="" fill sizes="(min-width:1024px) 640px, 100vw" className="-z-20 object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
            <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-tile-midnight via-tile-midnight/70 to-tile-midnight/5" />
            <div className="mt-auto">
              <div className="mb-4 flex flex-wrap gap-2">
                {levels.map((l) => (
                  <span key={l} className="rounded-full bg-white/12 px-3 py-1 text-[12px] font-bold ring-1 ring-white/15 backdrop-blur">{l}</span>
                ))}
              </div>
              <h3 className="max-w-[16ch] text-[clamp(1.8rem,3vw,2.6rem)] leading-[1.02] font-black tracking-tight">
                CircuitForge <span className="text-tile-yellow">virtual lab</span>
              </h3>
              <p className="mt-3 max-w-[44ch] text-[14.5px] leading-relaxed text-white/75">
                {missions.length} missions on a real breadboard model — place parts, wire the nets and read live DC measurements. Free design mode included.
              </p>
              <MagicFace variant="accent" size="md" className="mt-6">
                Start a mission <ArrowRight className="size-4" />
              </MagicFace>
            </div>
          </Tile>
        </li>

        <li>
          <Tile href="/learn/recipes" className="h-full bg-tile-yellow text-tile-navy">
            <TileHead Icon={BookOpen} count={recipes.length} label="step-by-step builds" title="Circuit recipes" />
            <div aria-hidden className="pointer-events-none absolute -right-6 -bottom-6 size-40 transition-transform duration-500 group-hover:-translate-y-1 group-hover:-rotate-6">
              <ProductVisual slug="ne555-timer-ic" alt="" sizes="160px" inset="p-0" />
            </div>
          </Tile>
        </li>

        <li>
          <Tile href="/learn/lab-guides" className="h-full bg-tile-sky text-tile-navy">
            <TileHead Icon={GraduationCap} count={labGuides.length} label="departments covered" title="Lab guides" />
            <ul className="mt-auto flex flex-wrap gap-1.5 pt-5">
              {labGuides.map((g) => {
                const t = tones[deptTone[g.department] ?? "white"];
                return <li key={g.department} className={cn("rounded-full px-2.5 py-1 text-[12px] font-black", t.bg, t.text)}>{g.department}</li>;
              })}
            </ul>
          </Tile>
        </li>

        <li>
          <Tile href="/learn/challenges" className="h-full bg-tile-blue text-white">
            <TileHead Icon={UsersRound} count={challenges.length} label="team briefs" title="Team challenges" dark />
            {challenges[0] && <p className="mt-auto max-w-[24ch] pt-5 text-[13px] leading-snug font-semibold text-white/85">{challenges[0].title} · {challenges[0].teamSize}</p>}
          </Tile>
        </li>

        <li>
          <Tile href="/learn/competitions" className="h-full bg-white text-tile-navy ring-1 ring-line">
            <TileHead Icon={Trophy} count={competitions.length} label="events listed" title="Competitions" />
            {next && (
              <p className="mt-auto flex items-center gap-2 pt-5 text-[13px] font-semibold text-tile-navy/75">
                <CalendarDays aria-hidden className="size-4 shrink-0 text-brand-strong" />
                <span className="line-clamp-2">Next: {next.title}</span>
              </p>
            )}
          </Tile>
        </li>

        {/* Maker projects: full-width tile with a strip of featured build photos */}
        {projects.length > 0 && (
          <li className="sm:col-span-2 lg:col-span-4">
            <Tile href={projectsPath} className="grid min-h-0 gap-6 bg-tile-navy text-white md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.6fr)] md:items-center">
              <div>
                <TileHead Icon={Wrench} count={projects.length} label="complete builds with photos" title="Maker projects" dark />
                <p className="mt-3 max-w-[40ch] text-[14px] leading-relaxed text-white/75">Robots, IoT devices, wearables, clocks and lab tools from the MakerBangla workbench — supplies, wiring, code and every step.</p>
              </div>
              <div aria-hidden className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {covers.map((p, i) => (
                  <span key={p.slug} className={cn("relative aspect-[4/3] overflow-hidden rounded-2xl ring-1 ring-white/15 transition-transform duration-500 ease-out", i % 2 ? "group-hover:translate-y-1" : "group-hover:-translate-y-1")}>
                    <Image src={p.cover} alt="" fill sizes="(min-width:1024px) 200px, 45vw" className="object-cover" />
                  </span>
                ))}
              </div>
            </Tile>
          </li>
        )}
      </ul>
    </section>
  );
}

/* ── Top projects ─────────────────────────────────────────────────────── */

function ProjectCard({ r, i, find }: { r: Recipe; i: number; find: Lookup }) {
  const t = tones[r.tone];
  const total = partsTotal(r, find);
  return (
    <article className={cn("group relative flex h-full flex-col rounded-[24px] px-5 pb-5 transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_28px_50px_-30px_rgb(14_31_77/0.7)]", t.bg, t.text)}>
      <span aria-hidden className={cn("absolute top-4 left-5 text-[13px] font-black tabular-nums opacity-60")}>{String(i + 1).padStart(2, "0")}</span>
      <div className="relative -mt-8 aspect-[1/0.8]">
        <ProductVisual slug={r.product} alt="" sizes="(min-width:1024px) 260px, 70vw" inset="p-[6%]" className="transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.04]" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("rounded-full px-2.5 py-1 text-[11.5px] font-black", levelTone[r.level])}>{r.level}</span>
        <span className={cn("inline-flex items-center gap-1 text-[12px] font-bold", t.muted)}><Clock aria-hidden className="size-3.5" /> {r.hours} h</span>
        <span className={cn("inline-flex items-center gap-1 text-[12px] font-bold", t.muted)}><Package aria-hidden className="size-3.5" /> {r.parts.length} parts</span>
      </div>
      <h3 className="mt-3 line-clamp-2 text-[17px] leading-snug font-black tracking-tight">
        <Link href={`/learn/${r.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-[24px] focus-visible:after:ring-4 focus-visible:after:ring-brand/60">{r.title}</Link>
      </h3>
      <p className={cn("mt-1.5 line-clamp-2 text-[13px] leading-relaxed", t.muted)}>{r.outcome}</p>
      <p className="mt-auto flex items-end justify-between gap-3 pt-5">
        {total > 0 ? (
          <span className="grid">
            <span className={cn("text-[12px] font-semibold", t.muted)}>Parts from</span>
            <b className="text-[16px] font-black tabular-nums">{bdt(total)}</b>
          </span>
        ) : <span />}
        <MagicFace variant={t.button} size="sm">Build it <ArrowRight className="size-4" /></MagicFace>
      </p>
    </article>
  );
}

/* ── Maker projects ───────────────────────────────────────────────────── */

function MakerProjects({ projects }: { projects: readonly ProjectCardData[] }) {
  const featured = projects.filter((p) => p.featured);
  const picks = (featured.length >= 4 ? featured : projects).slice(0, 8);
  if (!picks.length) return null;
  return (
    <section data-ruler-label="Projects" id="maker-projects" aria-labelledby="maker-projects-title" className="mt-14 scroll-mt-36 sm:mt-20">
      <SectionHead id="maker-projects-title" title="Maker" accent="projects" link={{ href: projectsPath, label: `All projects · ${projects.length}` }} />
      <ul tabIndex={0} aria-label="Featured maker projects" className="rail -mx-1 grid auto-cols-[minmax(15rem,78%)] grid-flow-col gap-4 px-1 pb-4 sm:auto-cols-[minmax(16rem,44%)] lg:auto-cols-[calc((100%-3rem)/4)]">
        {picks.map((p) => (
          <li key={p.slug} className="snap-start">
            <article className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-line bg-white transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_28px_50px_-30px_rgb(14_31_77/0.7)]">
              <div className="relative aspect-[4/3] overflow-hidden bg-soft">
                <Image src={p.cover} alt="" fill sizes="(min-width:1024px) 300px, 70vw" className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]" />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="flex flex-wrap items-center gap-2 text-[12px] font-bold text-subtle">
                  <span className="rounded-full bg-tile-sky/60 px-2.5 py-1 text-brand-strong">{p.category}</span>
                  <span className="inline-flex items-center gap-1"><ListChecks aria-hidden className="size-3.5" /> {p.steps} steps</span>
                </p>
                <h3 className="mt-3 line-clamp-2 text-[17px] leading-snug font-black tracking-tight text-ink">
                  <Link href={projectPath(p.slug)} className="outline-none after:absolute after:inset-0 after:rounded-[24px] focus-visible:after:ring-4 focus-visible:after:ring-brand/60">{p.title}</Link>
                </h3>
                <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-subtle">{p.summary}</p>
                <p className="mt-auto flex justify-end pt-5"><MagicFace variant="default" size="sm">Open project <ArrowRight className="size-4" /></MagicFace></p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Top recipes ──────────────────────────────────────────────────────── */

function TopProjects({ find }: { find: Lookup }) {
  return (
    <section data-ruler-label="Recipes" id="top-projects" aria-labelledby="top-projects-title" className="mt-14 scroll-mt-36 sm:mt-20">
      <SectionHead id="top-projects-title" title="Top" accent="recipes" link={{ href: "/learn/recipes", label: `All recipes · ${recipes.length}` }} />
      <ul tabIndex={0} aria-label="Top recipes" className="rail -mx-1 grid auto-cols-[minmax(15rem,78%)] grid-flow-col gap-4 px-1 pt-10 pb-4 sm:auto-cols-[minmax(16rem,44%)] lg:auto-cols-[calc((100%-3rem)/4)]">
        {recipes.map((r, i) => (
          <li key={r.slug} className="snap-start">
            <ProjectCard r={r} i={i} find={find} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Promotions ───────────────────────────────────────────────────────── */

function Promotions({ challenge, find }: { challenge?: TeamChallenge; find: Lookup }) {
  const kit = find("arduino-starter-kit");
  const off = kit?.oldPrice ? Math.round((1 - kit.price / kit.oldPrice) * 100) : 0;
  return (
    <section data-ruler-label="Offers" aria-label="Learning Hub offers" className="mt-14 grid gap-4 sm:mt-20 lg:grid-cols-2">
      {kit && (
        <Link
          href={`/products/${kit.slug}`}
          className={cn("group relative isolate grid min-h-80 overflow-hidden rounded-[30px] p-7 text-tile-navy sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] sm:p-10 lg:col-span-2 lg:min-h-96 lg:p-14", heroTones.yellow.bg)}
        >
          <p aria-hidden className={cn("pointer-events-none absolute right-0 bottom-[-0.14em] -z-10 text-[clamp(4.5rem,13vw,11rem)] leading-none font-black tracking-tight whitespace-nowrap uppercase select-none", heroTones.yellow.watermark)}>Starter</p>
          <div className="relative z-10 flex flex-col">
            <p className="text-[15px] font-bold opacity-80">{kit.name}</p>
            <h2 className="mt-1 max-w-[14ch] text-[clamp(2rem,4vw,3.4rem)] leading-[0.98] font-black tracking-tight">Your first lab, in one box.</h2>
            <p className="mt-3 max-w-[40ch] text-[14.5px] leading-relaxed opacity-85">{kit.summary}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4 sm:mt-auto sm:pt-8">
              <MagicFace variant="default" size="lg" rainbow>Shop the kit <ArrowRight className="size-4" /></MagicFace>
              <p className="flex items-baseline gap-2">
                <b className="text-[clamp(1.5rem,2.4vw,2rem)] font-black tabular-nums">{bdt(kit.price)}</b>
                {kit.oldPrice && <s className="text-[14px] font-bold text-tile-navy/50 tabular-nums">{bdt(kit.oldPrice)}</s>}
              </p>
            </div>
          </div>
          <div aria-hidden className="relative mt-6 min-h-56 sm:mt-0">
            {off > 0 && <OfferBadge off={off} size="lg" className="absolute top-0 left-[6%] z-10" />}
            <ProductVisual slug={kit.slug} alt="" sizes="(min-width:1024px) 520px, 90vw" inset="p-[4%]" className="transition-transform duration-700 ease-out group-hover:scale-[1.04] group-hover:-rotate-2" />
          </div>
        </Link>
      )}

      <Link href="/learn/engineering-lab" className="group relative isolate flex min-h-72 flex-col overflow-hidden rounded-[30px] bg-tile-midnight p-7 text-white sm:p-10">
        <Image src="/images/banners/breadboard.webp" alt="" fill sizes="(min-width:1024px) 640px, 100vw" className="-z-20 object-cover opacity-60 transition-transform duration-700 ease-out group-hover:scale-[1.05]" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(105deg,var(--color-tile-midnight)_10%,color-mix(in_oklab,var(--color-tile-midnight)_70%,transparent)_55%,transparent)]" />
        <p className="text-[14px] font-bold text-white/70">CircuitForge</p>
        <h2 className="mt-1 max-w-[13ch] text-[clamp(1.7rem,3vw,2.5rem)] leading-[1.02] font-black tracking-tight">Free in your <span className="text-tile-yellow">browser.</span></h2>
        <p className="mt-3 max-w-[34ch] text-[14px] leading-relaxed text-white/75">No sign-up. Your designs and progress stay on your device.</p>
        <span className="mt-auto self-start pt-7"><MagicFace variant="accent" size="md">Play now <ArrowRight className="size-4" /></MagicFace></span>
      </Link>

      {challenge && (
        <Link href={teamChallengePath(challenge.slug)} className={cn("group relative isolate grid min-h-72 overflow-hidden rounded-[30px] p-7 text-white sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] sm:p-10", heroTones.blue.bg)}>
          <div className="relative z-10 flex flex-col">
            <p className="text-[14px] font-bold text-white/80">Team challenge · {challenge.track}</p>
            <h2 className="mt-1 max-w-[14ch] text-[clamp(1.7rem,3vw,2.5rem)] leading-[1.02] font-black tracking-tight">{challenge.title}</h2>
            <p className="mt-3 text-[13.5px] font-semibold text-white/85">{challenge.teamSize} · {challenge.duration}</p>
            <span className="mt-auto self-start pt-7"><MagicFace variant="default" size="md">See the brief <ArrowRight className="size-4" /></MagicFace></span>
          </div>
          <div aria-hidden className="relative mt-4 min-h-40 sm:mt-0">
            <ProductVisual slug={challenge.product} alt="" sizes="(min-width:1024px) 260px, 60vw" inset="p-[6%]" className="transition-transform duration-700 ease-out group-hover:scale-[1.06] group-hover:rotate-3" />
          </div>
        </Link>
      )}
    </section>
  );
}

/* ── Upcoming competitions ───────────────────────────────────────────── */

function Upcoming({ list, now }: { list: Competition[]; now: number }) {
  if (!list.length) return null;
  return (
    <section data-ruler-label="Events" aria-labelledby="hub-events" className="mt-14 sm:mt-20">
      <SectionHead id="hub-events" title="Upcoming" accent="competitions" link={{ href: "/learn/competitions", label: `All events · ${competitions.length}` }} />
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[repeat(2,minmax(0,1fr))]">
        {list.map((c) => {
          const at = c.entryClosesAt ?? c.scheduleEnd;
          const date = at ? new Date(at) : null;
          const status = competitionStatus(c, now);
          return (
            <li key={c.slug}>
              <Link href={competitionPath(c.slug)} className="group flex h-full items-center gap-4 rounded-[22px] bg-white/90 p-3 pr-5 ring-1 ring-line transition-[translate,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_40px_-28px_rgb(14_31_77/0.6)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong">
                <span className="grid w-18 shrink-0 place-items-center rounded-[16px] bg-tile-navy py-3 text-tile-yellow">
                  {date ? (
                    <>
                      <b className="text-[26px] leading-none font-black tabular-nums">{fmtDay.format(date)}</b>
                      <span className="mt-1 text-[12px] font-bold uppercase">{fmtMonth.format(date)}</span>
                    </>
                  ) : <CalendarDays aria-hidden className="size-6" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 text-[12px] font-bold">
                    <span className={cn("rounded-full px-2 py-0.5", status === "Entry window" ? "bg-tile-yellow text-tile-navy" : "bg-tile-sky text-tile-navy")}>{status}</span>
                    <span className="text-subtle">{c.scope} · {c.fee}</span>
                  </span>
                  <span className="mt-1.5 line-clamp-2 block text-[15px] leading-snug font-black text-ink group-hover:text-brand-strong">{c.title}</span>
                  <span className="mt-0.5 block truncate text-[12.5px] text-subtle">{c.organizer}{date && c.entryClosesAt ? ` · entries close ${fmtFull.format(date)}` : ""}</span>
                </span>
                <ArrowUpRight aria-hidden className="size-5 shrink-0 text-brand-strong transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ── Tech Insights ───────────────────────────────────────────────────── */

function Insights() {
  const latest = [...articles].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  if (!latest.length) return null;
  return (
    <section data-ruler-label="Insights" aria-labelledby="hub-insights" className="mt-14 sm:mt-20">
      <SectionHead id="hub-insights" title="Tech" accent="insights" link={{ href: "/blog", label: `All articles · ${articles.length}` }} />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {latest.map((a, i) => (
          <li key={a.slug} className={cn(i === 2 && "sm:col-span-2 lg:col-span-1")}>
            <ArticleCard a={a} className="h-full" sizes="(min-width:1024px) 420px, (min-width:640px) 50vw, 92vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Workbench + help ────────────────────────────────────────────────── */

function Workbench({ find }: { find: Lookup }) {
  const picks = ["breadboard-830", "jumper-wire-set", "resistor-kit", "digital-multimeter"].map(find).filter((p) => p !== undefined);
  return (
    <section data-ruler-label="Workbench" aria-labelledby="workbench-picks" className="mt-14 sm:mt-20">
      <SectionHead id="workbench-picks" title="Stock your" accent="workbench" link={{ href: "/shop?category=prototyping", label: "Shop circuit parts" }} />
      <ul tabIndex={0} aria-label="Recommended learning products" className="rail -mx-1 grid auto-cols-[minmax(14rem,72%)] grid-flow-col gap-4 px-1 pt-10 pb-4 sm:auto-cols-[minmax(15rem,44%)] lg:auto-cols-[minmax(0,1fr)]">
        {picks.map((p) => (
          <li key={p.slug} className="min-w-0 snap-start">
            <ProductCard product={p} className="h-full" sizes="(min-width:1280px) 300px, (min-width:1024px) 25vw, (min-width:640px) 44vw, 72vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Help() {
  return (
    <section data-ruler-label="Help" aria-labelledby="learning-help-title" className="relative isolate mt-14 flex flex-wrap items-center justify-between gap-6 overflow-hidden rounded-[28px] bg-tile-navy px-6 py-8 text-white sm:mt-20 sm:px-10">
      <span aria-hidden className="absolute -top-24 -right-16 -z-10 size-72 rounded-full bg-tile-blue/45 blur-3xl" />
      <div>
        <h2 id="learning-help-title" className="text-[clamp(1.4rem,2.4vw,1.9rem)] leading-tight font-black tracking-tight">
          Need help choosing a <span className="text-tile-yellow">project?</span>
        </h2>
        <p className="mt-1.5 max-w-[50ch] text-[14.5px] text-white/75">Tell us your course and level — we&apos;ll point you to a recipe and the parts for it.</p>
      </div>
      <MagicAnchor href={`mailto:${site.email}?subject=Learning%20Hub%20help`} variant="accent" size="lg">
        <Mail className="size-5" /> Email MakerBangla <ArrowUpRight className="size-4" />
      </MagicAnchor>
    </section>
  );
}

export async function HubOverview() {
  const now = await hubNow();
  const upcoming = competitions
    .filter((c) => ["Entry window", "Upcoming"].includes(competitionStatus(c, now)))
    .sort((a, b) => Date.parse(a.entryClosesAt ?? a.scheduleEnd ?? "9999") - Date.parse(b.entryClosesAt ?? b.scheduleEnd ?? "9999"));
  const [projects, challenges, find] = await Promise.all([listProjectCards(), listPublishedChallenges(), productLookup()]);
  return (
    <>
      <Hero upcoming={upcoming.length} projects={projects.length} />
      <Bento next={upcoming[0]} projects={projects} challenges={challenges} />
      <MakerProjects projects={projects} />
      <TopProjects find={find} />
      <Promotions challenge={challenges[0]} find={find} />
      <Upcoming list={upcoming.slice(0, 4)} now={now} />
      <Insights />
      <Workbench find={find} />
      <Help />
    </>
  );
}
