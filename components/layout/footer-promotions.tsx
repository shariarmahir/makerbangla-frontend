"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import styles from "./footer-motion.module.css";

export type FooterPromotion = {
  id: string;
  words: [string, string];
  label?: string;
  title: string;
  price?: string;
  oldPrice?: string;
  description: string;
  href: string;
  image: string;
  action: string;
};

const rotationInterval = 6500;

function slideStep(rail: HTMLDivElement) {
  return (rail.children[1] as HTMLElement | undefined)?.offsetLeft || rail.clientWidth;
}

export function FooterPromotions({ slides }: { slides: FooterPromotion[] }) {
  const banner = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; x: number; left: number; moved: boolean } | null>(null);
  const resumeAt = useRef(0);
  const instructionsId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [paused, setPaused] = useState(false);
  const [allowsMotion, setAllowsMotion] = useState(false);
  const rotating = visible && allowsMotion && !hovered && !dragging && !paused;

  useEffect(() => {
    const section = banner.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.5), { threshold: 0.5 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const sync = () => setAllowsMotion(preference.matches);
    preference.addEventListener("change", sync);
    sync();
    return () => preference.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!rotating || slides.length < 2) return;
    const timer = window.setInterval(() => {
      const rail = track.current;
      if (!rail || document.hidden || performance.now() < resumeAt.current) return;
      const step = slideStep(rail);
      const next = Math.round(rail.scrollLeft / step) + 1;
      const wraps = next >= slides.length;
      rail.scrollTo({ left: wraps ? 0 : next * step, behavior: wraps ? "instant" : "smooth" });
    }, rotationInterval);
    return () => window.clearInterval(timer);
  }, [rotating, slides.length]);

  function delayRotation() {
    resumeAt.current = performance.now() + rotationInterval;
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    delayRotation();
    drag.current = null;
    if (event.pointerType !== "mouse" || event.button !== 0 || (event.target as Element).closest("a")) return;
    drag.current = { pointerId: event.pointerId, x: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId || !(event.buttons & 1)) return;
    const distance = event.clientX - start.x;
    if (!start.moved && Math.abs(distance) < 6) return;

    if (!start.moved) {
      event.currentTarget.setPointerCapture(event.pointerId);
      start.moved = true;
      setDragging(true);
    }
    event.currentTarget.scrollLeft = start.left - distance;
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    if (drag.current.moved) delayRotation();
    drag.current = null;
    setDragging(false);
  }

  if (!slides.length) return null;

  return (
    <section
      ref={banner}
      aria-label="Makerbangla offers and Learning Hub"
      aria-roledescription="carousel"
      onPointerEnter={(event) => { if (event.pointerType !== "touch") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      className="relative z-10 mx-4 max-w-7xl sm:mx-auto sm:w-[calc(100%-4rem)] 2xl:max-w-[1520px]"
    >
      <p id={instructionsId} className="sr-only">
        Use the left and right arrow keys to browse.{allowsMotion && " Focus pauses autoplay. Press Space to toggle autoplay."}
      </p>
      {allowsMotion && <span className="sr-only" role="status">{paused ? "Autoplay paused." : "Autoplay enabled."}</span>}
      <div
        ref={track}
        tabIndex={0}
        role="group"
        aria-label="Scroll offers horizontally"
        aria-describedby={instructionsId}
        onFocus={(event) => { if (event.target.matches(":focus-visible")) setPaused(true); }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === " " && allowsMotion) {
            event.preventDefault();
            if (!event.repeat) setPaused((value) => !value);
            return;
          }
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          const rail = event.currentTarget;
          const step = slideStep(rail);
          const direction = event.key === "ArrowRight" ? 1 : -1;
          rail.scrollTo({ left: (Math.round(rail.scrollLeft / step) + direction) * step, behavior: allowsMotion ? "smooth" : "instant" });
        }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onLostPointerCapture={finishDrag}
        onWheel={delayRotation}
        onScroll={({ currentTarget }) => setActiveIndex(Math.round(currentTarget.scrollLeft / slideStep(currentTarget)))}
        className={`relative flex gap-4 overflow-x-auto overscroll-x-contain pt-5 pb-3 select-none [scrollbar-width:none] focus-visible:rounded-2xl focus-visible:outline-tile-midnight md:pt-9 [&::-webkit-scrollbar]:hidden ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      >
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${slides.length}`}
            data-active={visible && index === activeIndex}
            className={`${styles.slide} relative isolate grid min-h-64 basis-full shrink-0 grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-center gap-x-3 gap-y-3 rounded-2xl bg-tile-midnight px-5 pt-5 pb-6 text-tile-yellow shadow-[0_16px_25px_-20px_rgb(14_42_107/0.75)] sm:gap-x-6 sm:px-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)] md:py-8 lg:px-11`}
          >
            <p aria-hidden className={`${styles.headline} text-[clamp(1.7rem,4.35vw,4.35rem)] leading-[0.89] font-black tracking-[-0.055em] uppercase [overflow-wrap:anywhere]`}>
              {slide.words.map((word, index) => <span key={index} className="block">{word}</span>)}
            </p>

            <div aria-hidden className="pointer-events-none relative min-h-29 self-stretch sm:min-h-40 md:min-h-0">
              <div className={`${styles.art} absolute inset-x-0 -top-6 bottom-0 md:-top-16 md:-bottom-1`}>
                <Image
                  src={slide.image}
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 420px, (min-width: 768px) 34vw, 48vw"
                  loading={index === 0 ? "eager" : "lazy"}
                  fetchPriority="low"
                  unoptimized={slide.image.startsWith("/media/")}
                  className="-rotate-3 object-contain drop-shadow-[0_16px_12px_rgb(0_0_0/0.35)]"
                />
              </div>
            </div>

            <div className={`${styles.detail} relative col-span-2 min-w-0 md:col-span-1`}>
              {slide.label && (
                <p className="mb-2 inline-block max-w-full -rotate-4 -skew-x-8 bg-tile-yellow px-2.5 py-1 text-xs leading-none font-black tracking-wide text-tile-midnight uppercase sm:text-sm">
                  <span className="block skew-x-8">{slide.label}</span>
                </p>
              )}
              {slide.price && (
                <p className="mb-2 flex flex-wrap items-baseline gap-x-2 text-2xl leading-none font-black tracking-tight tabular-nums sm:text-3xl">
                  {slide.price}
                  {slide.oldPrice && <s className="text-xs font-bold tracking-normal text-tile-sky"><span className="sr-only">Was </span>{slide.oldPrice}</s>}
                </p>
              )}
              <h2 className="text-lg leading-tight font-black tracking-tight [overflow-wrap:anywhere] lg:text-2xl">{slide.title}</h2>
              <p className="mt-1 max-w-[42ch] text-sm leading-snug text-tile-sky">{slide.description}</p>
              <Link href={slide.href} prefetch={false} tabIndex={index === activeIndex ? undefined : -1} className="mt-1 inline-flex min-h-10 items-center rounded-sm text-sm font-bold text-tile-yellow underline decoration-tile-yellow/60 underline-offset-4 hover:decoration-tile-yellow focus-visible:outline-white">
                {slide.action}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
