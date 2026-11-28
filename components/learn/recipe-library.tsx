"use client";

import Image from "next/image";
import Link from "next/link";
import { Clock, Search } from "lucide-react";
import { useState } from "react";
import { recipeLevels, recipeTopics, type RecipeTopic } from "@/lib/learning-hub/content";
import type { Recipe } from "@/lib/data/learning";
import { levelTone, tones } from "@/lib/tones";
import { cn } from "@/lib/utils";

export type LibraryRecipe = Pick<Recipe, "slug" | "title" | "level" | "hours" | "tone" | "outcome"> & {
  topic: RecipeTopic;
  image: string;
};

export function RecipeLibrary({ recipes }: { recipes: readonly LibraryRecipe[] }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [topic, setTopic] = useState("");
  const normalized = query.trim().toLowerCase();
  const visible = recipes.filter((recipe) =>
    (!level || recipe.level === level) &&
    (!topic || recipe.topic === topic) &&
    `${recipe.title} ${recipe.topic} ${recipe.outcome}`.toLowerCase().includes(normalized)
  );

  function clear() {
    setQuery("");
    setLevel("");
    setTopic("");
  }

  return (
    <section aria-label="Browse circuit recipes" className="mt-8">
      <div className="grid gap-3 rounded-2xl border border-line bg-soft p-4 md:grid-cols-[2fr_1fr_1fr]">
        <label className="grid min-w-0 gap-1.5 text-sm font-bold text-ink">
          Search recipes
          <span className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
            <input type="search" maxLength={80} value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="Try LED, robot or sensor" className="min-h-11 w-full rounded-xl border border-line bg-white pr-3 pl-9 text-base font-normal text-ink focus-visible:outline-2 focus-visible:outline-brand-strong" />
          </span>
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-bold text-ink">
          Skill level
          <select value={level} onChange={(event) => setLevel(event.currentTarget.value)} className="min-h-11 min-w-0 rounded-xl border border-line bg-white px-3 text-base font-normal text-ink focus-visible:outline-2 focus-visible:outline-brand-strong">
            <option value="">All levels</option>
            {recipeLevels.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-bold text-ink">
          Topic
          <select value={topic} onChange={(event) => setTopic(event.currentTarget.value)} className="min-h-11 min-w-0 rounded-xl border border-line bg-white px-3 text-base font-normal text-ink focus-visible:outline-2 focus-visible:outline-brand-strong">
            <option value="">All topics</option>
            {recipeTopics.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm font-semibold text-subtle">{visible.length} {visible.length === 1 ? "recipe" : "recipes"}</p>
        {(level || topic || query) && <button type="button" onClick={clear} className="min-h-11 rounded-lg px-2 text-sm font-bold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand-strong">Clear filters</button>}
      </div>
      {visible.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((recipe) => (
            <li key={recipe.slug}>
              <Link href={`/learn/${recipe.slug}`} className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_14px_38px_-30px_rgb(14_31_77/0.43)] transition hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong">
                <div className={cn("relative isolate aspect-[1.9/1]", tones[recipe.tone].bg)}>
                  <span aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgb(255_255_255/0.55),transparent_72%)]" />
                  <Image src={recipe.image} alt="" fill sizes="(min-width:1280px) 310px, (min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="cutout-shadow object-contain p-[9%] transition-transform duration-300 motion-safe:group-hover:scale-105" />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-subtle">
                    <span className={cn("rounded-full px-2.5 py-1", levelTone[recipe.level])}>{recipe.level}</span>
                    <span><Clock aria-hidden className="mr-1 inline size-3.5" />{recipe.hours} {recipe.hours === 1 ? "hour" : "hours"}</span>
                  </p>
                  <h2 className="mt-3 text-xl leading-tight font-black tracking-tight text-ink">{recipe.title}</h2>
                  <p className="mt-2 mb-4 text-sm leading-relaxed text-subtle">{recipe.outcome}</p>
                  <span className="mt-auto text-sm font-bold text-brand-strong group-hover:underline">Open recipe</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="rounded-2xl border border-dashed border-line p-6 text-ink-2">No recipes match. Try another search or clear the filters.</p>}
    </section>
  );
}
