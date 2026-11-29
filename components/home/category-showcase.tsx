import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { categoryCount, getCategory, productsIn } from "@/lib/catalog";
import { storeProducts } from "@/lib/backend";
import { categoryTone } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { ProductCard } from "@/components/product/product-card";
import { ProductVisual } from "@/components/product/product-visual";
import { MagicLink } from "@/components/ui/magic-button";

type Row = { slug: string; image: string };

const defaultRows: Row[] = [
  { slug: "sensors", image: "hc-sr04-ultrasonic-sensor" },
  { slug: "motors", image: "nema17-stepper-motor" },
  { slug: "power", image: "lm2596-buck-converter" },
  { slug: "microcontrollers", image: "arduino-uno-r3" },
];

function HeadTile({ row, count }: { row: Row; count: number }) {
  const category = getCategory(row.slug)!;
  const tone = categoryTone(row.slug);
  const href = `/shop?category=${row.slug}`;
  return (
    <div className={cn("relative isolate flex min-h-80 flex-col overflow-hidden rounded-[22px] p-5 shadow-[0_26px_36px_-28px_rgb(14_31_77/0.55)] sm:p-6 lg:mt-9 lg:min-h-0", tone.bg, tone.text)}>
      <h2 className="text-[clamp(1.4rem,1.75vw,1.65rem)] leading-[1.05] font-black tracking-tight [overflow-wrap:anywhere]">
        <Link href={href} className="hover:underline hover:decoration-2 hover:underline-offset-4">{category.name}</Link>
      </h2>

      {/* Sub-categories as a clean index: hairline rows with an arrow that wakes on hover */}
      <ul className="mt-3.5 border-t border-current/15">
        {category.links.map((l) => (
          <li key={l} className="border-b border-current/15">
            <Link href={`${href}&q=${encodeURIComponent(l)}`} className="group/l flex items-center justify-between gap-2 py-1.5 text-[12.5px] font-bold">
              <span className="transition-transform duration-200 group-hover/l:translate-x-1">{l}</span>
              <ArrowUpRight className="size-3.5 shrink-0 opacity-40 transition-[opacity,translate] duration-200 group-hover/l:-translate-y-0.5 group-hover/l:opacity-100" />
            </Link>
          </li>
        ))}
      </ul>

      {/* Category hero product, fully visible and centred in the free space */}
      <div aria-hidden className="pointer-events-none relative my-2.5 min-h-36 flex-1 lg:min-h-20">
        <ProductVisual slug={row.image} alt="" sizes="240px" inset="p-[4%]" className="-rotate-6" />
      </div>

      <div>
        <MagicLink href={href} variant={tone.button} size="sm">
          View all <span className={cn("tabular-nums", tone.dark ? "opacity-80" : "opacity-70")}>{count}</span> <ArrowRight className="size-3.5" />
        </MagicLink>
      </div>
    </div>
  );
}

export async function CategoryShowcase({ rows = defaultRows, className, label = "Shop by category", flush }: { rows?: Row[]; className?: string; label?: string; /** Continues the band above: no top padding. */ flush?: boolean }) {
  const catalogue = await storeProducts();
  return (
    <section aria-label={label} className={cn("bg-soft/60", flush ? "section-b" : "section-y", className)}>
      <div className="container-x space-y-8 sm:space-y-10">
        {rows.map((row) => (
          <div key={row.slug} className="reveal grid gap-x-5 gap-y-4 lg:grid-cols-[1fr_4fr]">
            <HeadTile row={row} count={categoryCount(row.slug, catalogue)} />
            <div className="grid grid-cols-2 gap-x-3 gap-y-12 pt-9 sm:grid-cols-4 sm:gap-x-4">
              {productsIn(row.slug, 4, catalogue).map((p) => (
                <ProductCard key={p.slug} product={p} sizes="(min-width:1024px) 250px, (min-width:640px) 24vw, 48vw" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
