"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { productVisual } from "@/lib/catalog";
import { categories, products } from "@/lib/data/catalog";

const field = "min-h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink";

export function EquipmentReference({ onSelect, selected = [] }: { onSelect?: (name: string) => void; selected?: string[] } = {}) {
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(12);
  const [open, setOpen] = useState(false);
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const picking = Boolean(onSelect);
  const results = open || picking ? products.filter((product) => {
    const identity = `${product.name} ${product.sku} ${product.brand}`.toLowerCase();
    return (!category || product.category === category) && words.every((word) => identity.includes(word));
  }) : [];

  const content = (open || picking) && (
    <div className="pt-3">
        {!picking && <p className="text-sm text-ink-2">Look up physical parts for your recipe. The CircuitForge parts drawer contains the components you can simulate.</p>}
        <div className={`mt-3 grid gap-3 ${picking ? "" : "sm:grid-cols-2"}`}>
          <label className="grid gap-1 text-sm font-bold text-ink">Equipment search
            <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setLimit(12); }} maxLength={80} className={field} placeholder="Search name, brand, or SKU" />
          </label>
          <label className="grid gap-1 text-sm font-bold text-ink">Equipment category
            <select value={category} onChange={(event) => { setCategory(event.target.value); setLimit(12); }} className={field}>
              <option value="">All equipment</option>
              {categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
            </select>
          </label>
        </div>
        {results.length ? (
          <ul className={`mt-4 grid gap-2 ${picking ? "max-h-[26rem] overflow-y-auto pr-1" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
            {results.slice(0, limit).map((product) => {
              const details = <>
                  <Image src={productVisual(product.slug).src} alt="" width={56} height={56} className="size-14 shrink-0 rounded-lg bg-white object-contain p-1" />
                  <span><strong className="block text-sm leading-tight text-ink">{product.name}</strong><span className="text-xs font-medium text-subtle">{product.sku}</span></span>
              </>;
              return (
                <li key={product.slug} className="flex items-center gap-2 rounded-xl border border-line bg-soft/50 p-2 hover:border-brand">
                  <Link href={`/products/${product.slug}`} className="flex min-w-0 flex-1 items-center gap-2 hover:underline">{details}</Link>
                  {onSelect && <button type="button" disabled={selected.includes(product.name)} onClick={() => onSelect(product.name)}
                    aria-label={`Add ${product.name} to recipe`} className="min-h-11 shrink-0 rounded-lg bg-tile-yellow px-2.5 text-xs font-bold text-ink disabled:bg-soft disabled:text-subtle">
                    {selected.includes(product.name) ? "Added" : "Add"}
                  </button>}
                </li>
              );
            })}
          </ul>
        ) : <p className="mt-4 text-sm text-ink-2">No matching equipment.</p>}
        {results.length > limit && <button type="button" className="mt-3 min-h-11 text-sm font-bold text-brand-strong underline underline-offset-4" onClick={() => setLimit(limit + 12)}>Show more equipment</button>}
    </div>
  );

  if (picking) return (
    <section aria-labelledby="recipe-equipment-list">
      <h2 id="recipe-equipment-list" className="text-lg font-black tracking-tight text-ink">Equipment library</h2>
      <p className="mt-1 text-sm text-subtle">Find a part by its name, brand, or SKU and add it to your recipe.</p>
      {content}
    </section>
  );
  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)} className="rounded-2xl border border-line bg-white px-4 py-3 sm:px-5">
      <summary className="cursor-pointer text-base font-black text-ink">Browse physical equipment</summary>
      {content}
    </details>
  );
}
