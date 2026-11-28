import Image from "next/image";
import { Quote, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { heroTones } from "./hero-tones";

export type Tone = "navy" | "blue" | "yellow";
export type MarqueeReview = { id: string; name: string; role?: string; rating: number; text: string; photo?: string; tone?: Tone };

/** Card stages reuse the hero gradients; names follow the palette pairing (dark blue → yellow, light blue → white, yellow → dark blue). */
const looks: Record<Tone, { bg: string; name: string; role: string }> = {
  navy: { bg: heroTones.navy.bg, name: "text-tile-yellow", role: "text-white/80" },
  blue: { bg: heroTones.blue.bg, name: "text-white", role: "text-white/85" },
  yellow: { bg: heroTones.yellow.bg, name: "text-tile-navy", role: "text-tile-navy/75" },
};
const order: Tone[] = ["navy", "yellow", "blue"];

function Card({ r, i, hidden }: { r: MarqueeReview; i: number; hidden?: boolean }) {
  const l = looks[r.tone ?? order[i % order.length]];
  return (
    <li aria-hidden={hidden} className="w-[15rem] shrink-0 sm:w-[16.5rem]">
      <figure className={cn("relative isolate aspect-[0.735] overflow-hidden rounded-[20px] text-center shadow-[0_28px_46px_-26px_rgb(14_31_77/0.6)]", l.bg)}>
        <span aria-hidden className="absolute top-[14%] left-1/2 -z-20 size-[90%] -translate-x-1/2 rounded-full bg-white/20 blur-3xl" />

        {r.photo ? (
          <Image src={r.photo} alt="" fill sizes="(min-width: 640px) 264px, 240px" className="-z-10 object-contain object-bottom pt-[24%]" />
        ) : (
          <Quote aria-hidden className={cn("absolute top-[30%] left-1/2 -z-10 size-[42%] -translate-x-1/2 opacity-25", l.name)} strokeWidth={1.5} />
        )}
        <span aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[52%] bg-linear-to-t from-tile-midnight via-tile-midnight/70 to-transparent" />

        <figcaption className="absolute inset-x-0 top-0 px-4 pt-5">
          <span className={cn("block text-[19px] leading-tight font-semibold tracking-tight", l.name)}>{r.name}</span>
          {r.role && <span className={cn("mt-0.5 block text-[12.5px] font-medium", l.role)}>{r.role}</span>}
        </figcaption>

        <div className="absolute inset-x-0 bottom-0 px-5 pb-6 text-white">
          <div className="flex justify-center gap-1 text-tile-yellow" role="img" aria-label={`Rated ${r.rating} out of 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} aria-hidden className={cn("size-3.5", n <= r.rating ? "fill-current" : "opacity-35")} />
            ))}
          </div>
          <blockquote className="mt-2.5 line-clamp-3 text-[12.5px] leading-snug font-medium">{r.text}</blockquote>
        </div>
      </figure>
    </li>
  );
}

function Row({ row, unique, hidden }: { row: MarqueeReview[]; unique: number; hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden} className="flex shrink-0 gap-6 pr-6">
      {row.map((r, i) => <Card key={`${r.id}-${i}`} r={r} i={i % unique} hidden={hidden || i >= unique} />)}
    </ul>
  );
}

/** Continuous right-to-left card loop (the brand strip's marquee). Pauses on hover; with reduced motion it becomes a scrollable row. */
export function ReviewMarquee({ reviews }: { reviews: MarqueeReview[] }) {
  // Repeat short lists so one copy is always wider than the container, then render it twice for a seamless loop.
  const copies = Math.max(1, Math.ceil(8 / reviews.length));
  const row = Array.from({ length: copies }, () => reviews).flat();

  return (
    <div className="group relative -my-10 overflow-hidden py-10 motion-reduce:overflow-x-auto">
      <div className="flex w-max animate-marquee [animation-duration:80s] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        <Row row={row} unique={reviews.length} />
        <Row row={row} unique={reviews.length} hidden />
      </div>
    </div>
  );
}
