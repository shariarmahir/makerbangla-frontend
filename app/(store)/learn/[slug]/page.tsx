import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookOpen, CircuitBoard, Clock, Package, ShieldAlert, Target } from "lucide-react";
import { LearningBreadcrumb, LearningNav } from "@/components/learn/navigation";
import { learningFeaturePath } from "@/lib/account/profile";
import { requireLearningMember } from "@/lib/account/service";
import { AddAllToCart } from "@/components/product/product-actions";
import { Price } from "@/components/product/product-card";
import { ProductVisual } from "@/components/product/product-visual";
import { toRef } from "@/lib/catalog";
import { productLookup } from "@/lib/backend";
import { getRecipe, recipes } from "@/lib/data/learning";
import { recipeTopic } from "@/lib/learning-hub/content";
import { categoryTone, levelTone, tones } from "@/lib/tones";
import { bdt, cn } from "@/lib/utils";

export function generateStaticParams() {
  return recipes.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[slug]">): Promise<Metadata> {
  const r = getRecipe((await params).slug);
  if (!r) return {};
  return {
    title: `${r.title} — Circuit Recipe`,
    description: `${r.outcome} ${r.level}, about ${r.hours} hours. Preview the parts list and sign in to open the build guide.`,
    alternates: { canonical: `/learn/${r.slug}` },
    openGraph: { title: r.title, description: r.outcome, url: `/learn/${r.slug}` },
  };
}

async function Recipe({ params, searchParams }: PageProps<"/learn/[slug]">) {
  const r = getRecipe((await params).slug);
  if (!r) notFound();
  const buildPath = learningFeaturePath(`/learn/${r.slug}`, "build");
  const building = (await searchParams).feature === "build";
  if (building) await requireLearningMember(buildPath);
  const getProduct = await productLookup();
  const parts = r.parts.map(getProduct).filter((p) => p !== undefined);
  const cost = parts.reduce((n, p) => n + p.price, 0);
  const next = recipes[(recipes.indexOf(r) + 1) % recipes.length];

  return (
    <>
      <LearningBreadcrumb trail={[{ title: "Circuit recipes", href: "/learn/recipes" }, { title: r.title }]} />

      <header className="grid overflow-hidden rounded-[26px] border border-line bg-soft md:grid-cols-[1.35fr_1fr]">
        <div className="self-center p-5 sm:p-8 lg:p-10">
          <p className="flex flex-wrap items-center gap-3 text-sm font-bold text-subtle">
            <span className={cn("rounded-full px-3 py-1", levelTone[r.level])}>{r.level}</span>
            <span>{recipeTopic(r.slug)}</span>
          </p>
          <h1 className="mt-4 text-[clamp(2.1rem,4.6vw,4.2rem)] leading-[1.06] font-black tracking-[-0.055em] text-ink text-balance">{r.title}</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg">{r.outcome}</p>
          <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-subtle">
            <li className="flex items-center gap-1.5"><Clock aria-hidden className="size-4 text-brand-strong" /> About {r.hours} {r.hours === 1 ? "hour" : "hours"}</li>
            <li className="flex items-center gap-1.5"><Package aria-hidden className="size-4 text-brand-strong" /> {parts.length} parts</li>
            <li className="flex items-center gap-1.5"><Target aria-hidden className="size-4 text-brand-strong" /> {r.steps.length} steps</li>
          </ul>
          <div className="mt-5 flex flex-wrap items-start gap-2.5">
            <a href={building ? "#steps" : `${buildPath}#steps`} className="inline-flex min-h-11 items-center rounded-xl bg-tile-midnight px-4 text-sm font-bold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong">Start building</a>
            <a href="#parts" className="inline-flex min-h-11 items-center rounded-xl border border-line bg-white px-4 text-sm font-bold text-brand-strong hover:border-brand focus-visible:outline-2 focus-visible:outline-brand-strong">See parts</a>
          </div>
        </div>
        <div className={cn("relative isolate min-h-44 md:min-h-full", tones[r.tone].bg)}>
          <span aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgb(255_255_255/0.48),transparent_69%)]" />
          <ProductVisual slug={r.product} alt="" sizes="(min-width:768px) 45vw, 100vw" preload inset="p-[9%]" />
        </div>
      </header>

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start xl:gap-8">
        <section id="steps" aria-labelledby="steps-title" className="scroll-mt-5 rounded-[22px] border border-line p-5 sm:p-7">
          <h2 id="steps-title" className="text-[clamp(1.5rem,2.8vw,2.1rem)] leading-tight font-black tracking-tight text-ink">Build it step by step</h2>
          {r.safety && (
            <p className="mt-4 flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-relaxed font-medium text-rose-900">
              <ShieldAlert aria-hidden className="mt-0.5 size-5 shrink-0" /> {r.safety}
            </p>
          )}
          {building ? <ol className="mt-4 divide-y divide-line text-base text-ink-2">
            {r.steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3 py-4">
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-tile-sky/60 text-sm font-black text-brand-strong">{index + 1}</span>
                <span className="pt-0.5 leading-relaxed">{step}</span>
              </li>
            ))}
          </ol> : <p className="mt-4 text-ink-2">A MakerBangla account gives you access to all {r.steps.length} build steps.</p>}
        </section>

        <aside id="parts" aria-labelledby="parts-title" className="scroll-mt-5 min-w-0 rounded-[22px] border border-line bg-soft/55 p-5 sm:p-6 lg:sticky lg:top-40">
          <h2 id="parts-title" className="text-[20px] font-black tracking-tight text-ink">Parts list</h2>
          <ul className="mt-3 divide-y divide-line">
            {parts.map((p) => (
              <li key={p.slug}>
                <Link href={`/products/${p.slug}`} className="group flex items-center gap-3 py-3">
                  <span className={cn("relative size-14 shrink-0 overflow-hidden rounded-2xl", categoryTone(p.category).bg)}>
                    <ProductVisual slug={p.slug} alt="" sizes="56px" inset="p-1" />
                  </span>
                  <span className="flex-1 text-sm leading-snug font-semibold group-hover:text-brand-strong">{p.name}</span>
                  <Price price={p.price} className="text-[13px]" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-baseline justify-between border-t border-line pt-4 text-[13px]">
            <span className="font-bold">Parts total</span>
            <span className="text-[20px] font-black tabular-nums">{bdt(cost)}</span>
          </p>
          {building && <AddAllToCart products={parts.map(toRef)} className="mt-5 w-full" />}
        </aside>
      </div>

      <section aria-label="Continue learning" className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link href={`/learn/${next.slug}`} className="flex min-h-20 items-center gap-3 rounded-xl border border-line bg-soft p-4 text-sm font-bold text-brand-strong hover:border-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand-strong"><BookOpen aria-hidden className="size-5 shrink-0" /> Next recipe · {next.title}</Link>
        <Link href="/learn/engineering-lab/play/light-the-led" className="flex min-h-20 items-center gap-3 rounded-xl border border-line bg-soft p-4 text-sm font-bold text-brand-strong hover:border-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand-strong"><CircuitBoard aria-hidden className="size-5 shrink-0" /> Practise in CircuitForge</Link>
      </section>
    </>
  );
}

export default function RecipePage({ params, searchParams }: PageProps<"/learn/[slug]">) {
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8">
      <LearningNav active="recipes" />
      <Suspense fallback={<div aria-hidden className="h-64 rounded-[26px] bg-soft" />}>
        <Recipe params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
