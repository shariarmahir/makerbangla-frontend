import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, CalendarDays, LayoutGrid, ListChecks, MessageCircle, Package, ShieldAlert } from "lucide-react";
import { LearningBreadcrumb, LearningNav } from "@/components/learn/navigation";
import { ProjectBody } from "@/components/learn/project-body";
import { AddAllToCart } from "@/components/product/product-actions";
import { Price } from "@/components/product/product-card";
import { ProductVisual } from "@/components/product/product-visual";
import { CopyCode } from "@/components/product/copy-code";
import { toRef } from "@/lib/catalog";
import { productLookup } from "@/lib/backend";
import { findPublishedProject, listProjectCards, seedProjects } from "@/lib/maker-projects/data";
import { projectPath, projectsPath, type ProjectStep } from "@/lib/maker-projects/types";
import { codeLanguages } from "@/lib/product-details";
import { site } from "@/lib/site";
import { categoryTone, levelTone } from "@/lib/tones";
import { bdt, cn } from "@/lib/utils";

export function generateStaticParams() {
  return seedProjects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/learn/projects/[slug]">): Promise<Metadata> {
  const project = await findPublishedProject((await params).slug);
  if (!project) return {};
  const path = projectPath(project.slug);
  return {
    title: `${project.title} — Maker project`,
    description: project.summary,
    alternates: { canonical: path },
    openGraph: { type: "article", title: project.title, description: project.summary, url: path, images: [{ url: project.cover }] },
  };
}

const year = (date?: string) => (date ? date.slice(0, 4) : null);

function Video({ id, title }: { id: string; title: string }) {
  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-tile-midnight">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
        title={title}
        loading="lazy"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        className="absolute inset-0 size-full"
      />
    </div>
  );
}

function Photos({ images, title }: { images: string[]; title: string }) {
  if (!images.length) return null;
  return (
    <div className={cn("grid gap-2.5", images.length > 1 && "sm:grid-cols-2")}>
      {images.map((src, index) => (
        <div key={src} className={cn("relative overflow-hidden rounded-2xl bg-soft ring-1 ring-line", images.length === 1 || (images.length === 3 && index === 0) ? "aspect-[16/10] sm:col-span-2" : "aspect-[4/3]")}>
          <Image src={src} alt={`${title} — photo ${index + 1}`} fill sizes="(min-width:1024px) 720px, 100vw" className="object-contain" />
        </div>
      ))}
    </div>
  );
}

function Step({ step, index }: { step: ProjectStep; index: number }) {
  return (
    <li id={`step-${index + 1}`} className="scroll-mt-40 border-t border-line pt-7 first:border-t-0 first:pt-0">
      <h3 className="flex items-start gap-3 text-[clamp(1.2rem,2.2vw,1.55rem)] leading-snug font-black tracking-tight text-ink">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-tile-navy text-sm font-black text-tile-yellow">{index + 1}</span>
        <span className="pt-0.5"><span className="sr-only">Step {index + 1}: </span>{step.title}</span>
      </h3>
      <div className="mt-4 space-y-5">
        <Photos images={step.images} title={step.title} />
        <ProjectBody text={step.body} />
        {step.video && <Video id={step.video} title={`${step.title} — video`} />}
        {step.code?.map((code) => (
          <div key={code.title} className="overflow-hidden rounded-2xl bg-tile-midnight">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
              <p className="min-w-0 truncate text-[13px] font-bold text-white">{code.title} <span className="font-semibold text-white/60">· {codeLanguages[code.language]}</span></p>
              <CopyCode source={code.source} label={`Copy ${code.title}`} />
            </div>
            <pre data-lenis-prevent className="max-h-[32rem] overflow-auto p-4 text-[12.5px] leading-relaxed text-white/90"><code>{code.source}</code></pre>
          </div>
        ))}
      </div>
    </li>
  );
}

async function Project({ params }: Pick<PageProps<"/learn/projects/[slug]">, "params">) {
  const project = await findPublishedProject((await params).slug);
  if (!project) notFound();
  const getProduct = await productLookup();
  const parts = project.parts.map(getProduct).filter((part) => part !== undefined);
  const cost = parts.reduce((sum, part) => sum + part.price, 0);
  const cards = await listProjectCards();
  const position = cards.findIndex(({ slug }) => slug === project.slug);
  const next = cards[(position + 1) % cards.length];
  const related = cards.filter((card) => card.category === project.category && card.slug !== project.slug).slice(0, 3);
  const howTo = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: project.title,
    description: project.summary,
    image: `${site.url}${project.cover}`,
    step: project.steps.map((step, index) => ({ "@type": "HowToStep", position: index + 1, name: step.title, url: `${site.url}${projectPath(project.slug)}#step-${index + 1}` })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howTo).replace(/</g, "\\u003c") }} />
      <LearningBreadcrumb trail={[{ title: "Maker projects", href: projectsPath }, { title: project.title }]} />

      <header className="grid overflow-hidden rounded-[26px] border border-line bg-soft md:grid-cols-[1.15fr_1fr]">
        <div className="self-center p-5 sm:p-8 lg:p-10">
          <p className="flex flex-wrap items-center gap-2.5 text-sm font-bold text-subtle">
            <span className="rounded-full bg-tile-sky/70 px-3 py-1 text-brand-strong">{project.category}</span>
            {project.level && <span className={cn("rounded-full px-3 py-1", levelTone[project.level])}>{project.level}</span>}
          </p>
          <h1 className="mt-4 text-[clamp(1.9rem,4.2vw,3.6rem)] leading-[1.06] font-black tracking-[-0.05em] text-ink text-balance">{project.title}</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg">{project.summary}</p>
          <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-subtle">
            <li className="flex items-center gap-1.5"><ListChecks aria-hidden className="size-4 text-brand-strong" /> {project.steps.length} steps</li>
            {project.hours && <li className="flex items-center gap-1.5"><CalendarDays aria-hidden className="size-4 text-brand-strong" /> About {project.hours} hours</li>}
            {parts.length > 0 && <li className="flex items-center gap-1.5"><Package aria-hidden className="size-4 text-brand-strong" /> {parts.length} parts in our shop</li>}
            {year(project.publishedAt) && <li className="flex items-center gap-1.5"><CalendarDays aria-hidden className="size-4 text-brand-strong" /> Built {year(project.publishedAt)}</li>}
          </ul>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <a href={project.steps.length ? "#steps" : "#intro-title"} className="inline-flex min-h-11 items-center rounded-xl bg-tile-midnight px-4 text-sm font-bold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong">Start building</a>
            {project.supplies && <a href="#supplies" className="inline-flex min-h-11 items-center rounded-xl border border-line bg-white px-4 text-sm font-bold text-brand-strong hover:border-brand focus-visible:outline-2 focus-visible:outline-brand-strong">See supplies</a>}
          </div>
        </div>
        <div className="relative min-h-60 bg-white md:min-h-full">
          <Image src={project.cover} alt={project.title} fill preload sizes="(min-width:768px) 45vw, 100vw" className="object-cover" />
        </div>
      </header>

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start xl:gap-8">
        <div className="min-w-0 space-y-5">
          {(project.intro || project.video || project.gallery.length > 0) && (
            <section aria-labelledby="intro-title" className="rounded-[22px] border border-line p-5 sm:p-7">
              <h2 id="intro-title" className="text-[clamp(1.4rem,2.6vw,1.9rem)] leading-tight font-black tracking-tight text-ink">About this project</h2>
              <div className="mt-4 space-y-5">
                <ProjectBody text={project.intro} />
                {project.video && <Video id={project.video} title={`${project.title} — build video`} />}
                <Photos images={project.gallery} title={project.title} />
              </div>
            </section>
          )}

          {project.supplies && (
            <section id="supplies" aria-labelledby="supplies-title" className="scroll-mt-40 rounded-[22px] border border-line bg-soft/55 p-5 sm:p-7">
              <h2 id="supplies-title" className="text-[clamp(1.4rem,2.6vw,1.9rem)] leading-tight font-black tracking-tight text-ink">Supplies</h2>
              <ProjectBody text={project.supplies} className="mt-4" />
            </section>
          )}

          {project.steps.length > 0 && <section id="steps" aria-labelledby="steps-title" className="scroll-mt-40 rounded-[22px] border border-line p-5 sm:p-7">
            <h2 id="steps-title" className="text-[clamp(1.4rem,2.6vw,1.9rem)] leading-tight font-black tracking-tight text-ink">Build it step by step</h2>
            {project.safety && (
              <p className="mt-4 flex gap-3 rounded-xl border border-tile-coral/40 bg-tile-coral/10 p-3 text-sm leading-relaxed font-medium text-ink">
                <ShieldAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-sale" /> {project.safety}
              </p>
            )}
            <ol className="mt-6 space-y-7">
              {project.steps.map((step, index) => <Step key={index} step={step} index={index} />)}
            </ol>
          </section>}
        </div>

        <aside className="min-w-0 space-y-5 lg:sticky lg:top-40">
          {parts.length > 0 ? (
            <section aria-labelledby="parts-title" className="rounded-[22px] border border-line bg-soft/55 p-5 sm:p-6">
              <h2 id="parts-title" className="text-[20px] font-black tracking-tight text-ink">Parts from MakerBangla</h2>
              <ul className="mt-3 divide-y divide-line">
                {parts.map((part) => (
                  <li key={part.slug}>
                    <Link href={`/products/${part.slug}`} className="group flex items-center gap-3 py-3">
                      <span className={cn("relative size-14 shrink-0 overflow-hidden rounded-2xl", categoryTone(part.category).bg)}>
                        <ProductVisual slug={part.slug} alt="" sizes="56px" inset="p-1" />
                      </span>
                      <span className="flex-1 text-sm leading-snug font-semibold group-hover:text-brand-strong">{part.name}</span>
                      <Price price={part.price} className="text-[13px]" />
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex items-baseline justify-between border-t border-line pt-4 text-[13px]">
                <span className="font-bold">Parts total</span>
                <span className="text-[20px] font-black tabular-nums">{bdt(cost)}</span>
              </p>
              <AddAllToCart products={parts.map(toRef)} className="mt-5 w-full" />
            </section>
          ) : (
            <section className="rounded-[22px] border border-line bg-soft/55 p-5 sm:p-6">
              <h2 className="text-[20px] font-black tracking-tight text-ink">Need the parts?</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">Send us the supplies list and we will tell you what we have in stock.</p>
              <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-tile-midnight px-4 text-sm font-bold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong">
                <MessageCircle aria-hidden className="size-4" /> Ask on WhatsApp
              </a>
            </section>
          )}
          {project.steps.length > 1 && (
            <nav aria-label="Steps" className="hidden rounded-[22px] border border-line p-5 lg:block">
              <h2 className="text-[15px] font-black text-ink">Steps</h2>
              <ol data-lenis-prevent className="mt-2 max-h-[40vh] space-y-0.5 overflow-y-auto pr-1 text-[13px]">
                {project.steps.map((step, index) => (
                  <li key={index}><a href={`#step-${index + 1}`} className="flex gap-2 rounded-lg px-2 py-1.5 font-semibold text-ink-2 hover:bg-soft hover:text-brand-strong"><span className="w-5 shrink-0 font-black text-brand-strong tabular-nums">{index + 1}</span><span className="min-w-0">{step.title}</span></a></li>
                ))}
              </ol>
            </nav>
          )}
        </aside>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mt-10">
          <h2 id="related-title" className="text-[clamp(1.3rem,2.4vw,1.8rem)] font-black tracking-tight text-ink">More {project.category.toLowerCase()} projects</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {related.map((card) => (
              <li key={card.slug}>
                <Link href={projectPath(card.slug)} className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-white hover:border-brand focus-visible:outline-2 focus-visible:outline-brand-strong">
                  <span className="relative aspect-[4/3] bg-soft"><Image src={card.cover} alt="" fill sizes="(min-width:640px) 33vw, 100vw" className="object-cover" /></span>
                  <span className="p-4 text-[15px] leading-snug font-black text-ink group-hover:text-brand-strong">{card.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Continue learning" className="mt-8 grid gap-3 sm:grid-cols-2">
        {next && next.slug !== project.slug && (
          <Link href={projectPath(next.slug)} className="flex min-h-20 items-center gap-3 rounded-xl border border-line bg-soft p-4 text-sm font-bold text-brand-strong hover:border-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand-strong"><ArrowRight aria-hidden className="size-5 shrink-0" /> Next project · {next.title}</Link>
        )}
        <Link href={projectsPath} className="flex min-h-20 items-center gap-3 rounded-xl border border-line bg-soft p-4 text-sm font-bold text-brand-strong hover:border-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand-strong"><LayoutGrid aria-hidden className="size-5 shrink-0" /> All maker projects · {cards.length}</Link>
      </section>
    </>
  );
}

export default function ProjectPage({ params }: PageProps<"/learn/projects/[slug]">) {
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8">
      <LearningNav active="projects" />
      <Suspense fallback={<div aria-hidden className="h-72 rounded-[26px] bg-soft" />}>
        <Project params={params} />
      </Suspense>
    </div>
  );
}
