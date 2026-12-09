"use client";

import Image from "next/image";
import Link from "next/link";
import { ListChecks, Search, Star } from "lucide-react";
import { useState } from "react";
import { projectPath, type ProjectCard } from "@/lib/maker-projects/types";
import { levelTone } from "@/lib/tones";
import { cn } from "@/lib/utils";

const PAGE = 24;
const sorts = { popular: "Most popular", newest: "Newest first", title: "Title A–Z" } as const;

export function ProjectLibrary({ projects }: { projects: readonly ProjectCard[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<keyof typeof sorts>("popular");
  const [shown, setShown] = useState(PAGE);
  const categories = [...new Set(projects.map((project) => project.category))].sort();
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visible = projects
    .filter((project) => (!category || project.category === category) && words.every((word) => `${project.title} ${project.category} ${project.summary}`.toLowerCase().includes(word)))
    .toSorted((a, b) => sort === "newest" ? (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "") : sort === "title" ? a.title.localeCompare(b.title) : 0);

  const reset = (fn: () => void) => { fn(); setShown(PAGE); };

  return (
    <section aria-label="Browse maker projects" className="mt-8">
      <div className="grid gap-3 rounded-2xl border border-line bg-soft p-4 md:grid-cols-[2fr_1fr_1fr]">
        <label className="grid min-w-0 gap-1.5 text-sm font-bold text-ink">
          Search projects
          <span className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
            <input type="search" maxLength={80} value={query} onChange={(event) => { const value = event.currentTarget.value; reset(() => setQuery(value)); }} placeholder="Try robot, watch, ESP8266 or solar" className="min-h-11 w-full rounded-xl border border-line bg-white pr-3 pl-9 text-base font-normal text-ink focus-visible:outline-2 focus-visible:outline-brand-strong" />
          </span>
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-bold text-ink">
          Category
          <select value={category} onChange={(event) => { const value = event.currentTarget.value; reset(() => setCategory(value)); }} className="min-h-11 min-w-0 rounded-xl border border-line bg-white px-3 text-base font-normal text-ink focus-visible:outline-2 focus-visible:outline-brand-strong">
            <option value="">All categories</option>
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-bold text-ink">
          Sort by
          <select value={sort} onChange={(event) => { const value = event.currentTarget.value as keyof typeof sorts; reset(() => setSort(value)); }} className="min-h-11 min-w-0 rounded-xl border border-line bg-white px-3 text-base font-normal text-ink focus-visible:outline-2 focus-visible:outline-brand-strong">
            {Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm font-semibold text-subtle">{visible.length} {visible.length === 1 ? "project" : "projects"}</p>
        {(category || query) && <button type="button" onClick={() => reset(() => { setQuery(""); setCategory(""); })} className="min-h-11 rounded-lg px-2 text-sm font-bold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand-strong">Clear filters</button>}
      </div>
      {visible.length ? (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.slice(0, shown).map((project, index) => (
              <li key={project.slug}>
                <Link href={projectPath(project.slug)} className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_14px_38px_-30px_rgb(14_31_77/0.43)] transition hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong">
                  <div className="relative aspect-[4/3] overflow-hidden bg-soft">
                    <Image src={project.cover} alt="" fill preload={index < 4} sizes="(min-width:1280px) 310px, (min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-105" />
                    {project.featured && <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-tile-yellow px-2.5 py-1 text-[11.5px] font-black text-tile-navy shadow"><Star aria-hidden className="size-3 fill-current" /> Featured</span>}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-subtle">
                      <span className="rounded-full bg-tile-sky/60 px-2.5 py-1 text-brand-strong">{project.category}</span>
                      {project.level && <span className={cn("rounded-full px-2.5 py-1", levelTone[project.level])}>{project.level}</span>}
                      <span><ListChecks aria-hidden className="mr-1 inline size-3.5" />{project.steps} steps</span>
                    </p>
                    <h2 className="mt-3 text-lg leading-snug font-black tracking-tight text-ink text-balance">{project.title}</h2>
                    <p className="mt-2 mb-4 line-clamp-3 text-sm leading-relaxed text-subtle">{project.summary}</p>
                    <span className="mt-auto text-sm font-bold text-brand-strong group-hover:underline">Open project</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {shown < visible.length && (
            <div className="mt-6 flex justify-center">
              <button type="button" onClick={() => setShown((count) => count + PAGE)} className="min-h-11 rounded-xl border border-line bg-white px-5 text-sm font-bold text-brand-strong hover:border-brand focus-visible:outline-2 focus-visible:outline-brand-strong">
                Show more · {visible.length - shown} left
              </button>
            </div>
          )}
        </>
      ) : <p className="rounded-2xl border border-dashed border-line p-6 text-ink-2">No projects match. Try another search or clear the filters.</p>}
    </section>
  );
}
