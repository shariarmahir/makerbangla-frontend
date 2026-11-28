"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { MagicLink } from "@/components/ui/magic-button";
import { cn } from "@/lib/utils";
import { heroTones } from "./hero-tones";

export type LearnPromo = {
  id: string;
  tone: keyof typeof heroTones;
  kicker: string;
  title: string;
  text: string;
  /** A real count from the Learning Hub data, shown large beside the copy. */
  stat: { value: number; label: string };
  cta: string;
  href: string;
  watermark: string;
  people: { src: string; w: number; h: number }[];
};

const DURATION = 6000;

/**
 * Learning Hub promo banners: narrower than the hero, auto-advancing with a cross-fade and
 * staggered rise (no arrows). Progress segments double as the slide picker; swipe on touch.
 * Pauses on hover/focus, while off screen or in a background tab; static under reduced motion.
 */
export function LearnPromos({ slides }: { slides: LearnPromo[] }) {
  const [active, setActive] = useState(0);
  const [hold, setHold] = useState(false);
  const [visible, setVisible] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const swipe = useRef<number | null>(null);

  const go = useCallback((i: number) => setActive((i + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    const vis = () => setVisible(!document.hidden && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const paused = hold || !visible;

  return (
    <div
      ref={root}
      role="region"
      aria-roledescription="carousel"
      aria-label="Learning Hub"
      className="learn-promos relative"
      data-paused={paused}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHold(false)}
      onPointerDown={(e) => (swipe.current = e.pointerType === "mouse" ? null : e.clientX)}
      onPointerUp={(e) => {
        if (swipe.current === null) return;
        const dx = e.clientX - swipe.current;
        swipe.current = null;
        if (Math.abs(dx) > 48) go(active + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="grid pt-10 sm:pt-14 lg:pt-16">
        {slides.map((s, i) => {
          const t = heroTones[s.tone];
          const on = i === active;
          return (
            <div
              key={s.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}: ${s.kicker}`}
              aria-hidden={!on}
              inert={!on}
              data-active={on}
              className={cn("learn-promo relative isolate col-start-1 row-start-1 flex flex-col md:block md:min-h-85 lg:aspect-[16/4.6] lg:min-h-0 2xl:aspect-[16/4.1]", t.fg)}
            >
              {/* Stage: clipped and rounded; the people rise above its top edge */}
              <div aria-hidden className={cn("learn-promo-stage absolute inset-0 -z-10 overflow-hidden rounded-[26px]", t.bg)}>
                <span className="absolute right-[-8%] -bottom-1/2 size-[70%] rounded-full bg-white/15 blur-3xl" />
                <p className={cn("learn-promo-mark absolute right-0 bottom-[-0.12em] text-[clamp(4.5rem,13vw,11.5rem)] leading-none font-black tracking-tight whitespace-nowrap uppercase select-none", t.watermark)}>
                  {s.watermark}
                </p>
              </div>

              <div className="relative grid gap-6 p-6 sm:p-10 md:h-full md:max-w-[56%] md:grid-rows-[auto_1fr] lg:max-w-[52%] lg:p-12 2xl:px-16">
                <div>
                  <p className="learn-promo-line text-[clamp(0.9rem,1.25vw,1.05rem)] font-bold opacity-80" style={{ "--n": 0 } as React.CSSProperties}>
                    {s.kicker}
                  </p>
                  <h3 className="learn-promo-line mt-1 max-w-[15ch] text-[clamp(1.9rem,3.6vw,3.4rem)] leading-[0.98] font-black tracking-tight" style={{ "--n": 1 } as React.CSSProperties}>
                    {s.title}
                  </h3>
                  <p className="learn-promo-line mt-3 max-w-[38ch] text-[14.5px] leading-relaxed opacity-85 sm:text-[15px]" style={{ "--n": 2 } as React.CSSProperties}>
                    {s.text}
                  </p>
                </div>
                <div className="learn-promo-line flex flex-wrap items-end gap-x-7 gap-y-4 md:self-end" style={{ "--n": 3 } as React.CSSProperties}>
                  <MagicLink href={s.href} variant={t.button} size="lg" rainbow>
                    {s.cta} <ChevronRight className="size-4" />
                  </MagicLink>
                  <p className="flex items-baseline gap-2">
                    <b className="text-[clamp(1.8rem,2.6vw,2.4rem)] leading-none font-black tabular-nums">{s.stat.value}</b>
                    <span className="max-w-[14ch] text-[12.5px] leading-tight font-bold opacity-80">{s.stat.label}</span>
                  </p>
                </div>
              </div>

              {/* Students: bottom-anchored cut-outs that rise past the banner's top edge */}
              <div aria-hidden className="learn-promo-people pointer-events-none relative -mt-4 flex h-64 items-end justify-center sm:h-72 sm:justify-end sm:pr-10 md:absolute md:right-[3%] md:bottom-0 md:mt-0 md:h-full md:pr-0 lg:right-[5%] lg:h-[116%]">
                {s.people.map((p, k) => (
                  <div
                    key={p.src}
                    className={cn("learn-promo-person relative h-full", k > 0 && "ml-[-9%] hidden lg:block")}
                    style={{ aspectRatio: `${p.w} / ${p.h}`, "--k": k, zIndex: s.people.length - k } as React.CSSProperties}
                  >
                    <Image src={p.src} alt="" fill sizes="(min-width:1024px) 300px, 40vw" quality={85} className="object-contain object-bottom drop-shadow-[0_18px_28px_rgb(10_20_60/0.35)]" />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Progress segments: fill over each slide's time, click to jump */}
      <div className="mt-4 flex justify-center gap-2">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Show ${s.kicker}`}
            aria-current={i === active}
            onClick={() => go(i)}
            className="group/seg relative h-6 w-10 sm:w-14"
          >
            <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-ink/12 transition-colors group-hover/seg:bg-ink/20">
              <span
                key={i === active ? `on-${active}` : "off"}
                className="learn-promo-fill absolute inset-0 rounded-full bg-tile-navy"
                data-run={i === active}
                data-done={i < active}
                style={{ animationDuration: `${DURATION}ms` }}
                onAnimationEnd={() => go(active + 1)}
              />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
