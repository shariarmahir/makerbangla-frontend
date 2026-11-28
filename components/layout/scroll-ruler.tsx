"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { smoothScroller } from "./smooth-scroll";

/**
 * Ruler scrollbar, after getartcraft.com. Transparent, slim, decorative for assistive tech.
 *  - At rest it is a long ruler at page scale (1 tick = 1 % of the page) that slides with the content; a thin line marks
 *    where you are, with a rolling percentage. Ticks above the line are blue (read), below it yellow (still to come);
 *    the line itself blends blue → yellow as you go down.
 *  - On hover it folds into a 0–100 map of the whole page: section names appear on a soft panel, the visible range is
 *    shaded, and a guide follows the pointer. Click or drag to glide there.
 * Desktop with a fine pointer only (CSS); touch keeps the native scrollbar.
 */
const MARKS = Array.from({ length: 101 }, (_, i) => i);
const DIGITS = Array.from({ length: 10 }, (_, i) => i);
const TOP = 18;
const BOTTOM = 18;
const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

type Section = { label: string; frac: number; top: number };

/** Map ⇄ ruler morph: transitions only while switching, so normal scrolling never lags behind. */
function toggleMap(el: HTMLElement, on: boolean) {
  if ((el.dataset.map === "true") === on) return;
  el.dataset.map = String(on);
  el.dataset.morph = "true";
  window.setTimeout(() => { delete el.dataset.morph; }, 650);
}

/** Top-level labelled sections of the page, for the map. */
function collectSections(): Section[] {
  const sel = "main section[aria-label], main section[aria-labelledby]";
  const docH = document.documentElement.scrollHeight;
  const railH = window.innerHeight - TOP - BOTTOM;
  const out: Section[] = [];
  for (const s of document.querySelectorAll<HTMLElement>(sel)) {
    if (s.parentElement?.closest(sel) || !s.offsetHeight) continue;
    const id = s.getAttribute("aria-labelledby");
    const raw = (s.getAttribute("aria-label") || (id && document.getElementById(id)?.textContent) || "").replace(/\s+/g, " ").trim();
    if (!raw) continue;
    const top = s.getBoundingClientRect().top + window.scrollY;
    const label = raw.length > 22 ? `${raw.slice(0, 21).trimEnd()}…` : raw;
    const frac = Math.min(1, top / docH);
    const prev = out.at(-1);
    if (prev && (frac - prev.frac) * railH < 16) continue; // keep the map readable
    out.push({ label, top, frac });
  }
  return out;
}

function Scale({ tone }: { tone: "blue" | "yellow" }) {
  return (
    <div aria-hidden className={cn("ruler-scale", tone === "blue" ? "ruler-scale-blue" : "ruler-scale-yellow")}>
      {MARKS.map((i) => (
        <span key={i} className="absolute right-0 h-px" style={{ top: `${i}%` }}>
          <span className={i % 5 === 0 ? "absolute right-0 block h-px w-3 bg-current" : "absolute right-0 block h-px w-1.5 bg-current opacity-55"} />
          {i % 5 === 0 && <span className="ruler-num absolute right-[15px] -translate-y-1/2">{i}</span>}
        </span>
      ))}
    </div>
  );
}

export function ScrollRuler() {
  const root = useRef<HTMLDivElement>(null);
  const guide = useRef<HTMLDivElement>(null);
  const cols = useRef<(HTMLSpanElement | null)[]>([]);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const secs = useRef<Section[]>([]);
  const [sections, setSections] = useState<Section[]>([]);

  useEffect(() => {
    const el = root.current;
    const html = document.documentElement;
    if (!el) return;
    html.dataset.ruler = "on";

    let frame = 0;
    let shown = -1;
    let active = -2;
    const update = () => {
      frame = 0;
      const docH = html.scrollHeight;
      const vh = window.innerHeight;
      const max = Math.max(1, docH - vh);
      const y = Math.min(max, Math.max(0, window.scrollY));
      const p = y / max;
      const s = el.style;
      s.setProperty("--p", p.toFixed(5));
      s.setProperty("--docH", String(docH));
      s.setProperty("--railH", String(vh - TOP - BOTTOM));
      s.setProperty("--vt", (y / docH).toFixed(5));
      s.setProperty("--vh", Math.min(1, vh / docH).toFixed(5));
      el.dataset.empty = docH <= vh + 2 ? "true" : "false";

      const pct = Math.round(p * 100);
      if (pct !== shown) {
        shown = pct;
        String(pct).padStart(3, "0").split("").forEach((d, i) => {
          const col = cols.current[i];
          if (col) col.style.transform = `translateY(-${Number(d) * 10}%)`;
        });
      }
      // Current section: the last one whose top has passed the upper third of the screen.
      let a = -1;
      secs.current.forEach((sec, i) => { if (sec.top <= y + vh * 0.35) a = i; });
      if (a !== active) {
        active = a;
        labels.current.forEach((l, i) => { if (l) l.dataset.active = String(i === a); });
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };

    let collectTimer = 0;
    const collect = () => {
      window.clearTimeout(collectTimer);
      collectTimer = window.setTimeout(() => {
        secs.current = collectSections();
        setSections(secs.current);
        active = -2;
        schedule();
      }, 200);
    };

    // Close the map once the pointer is clearly left of the rail and nothing is being dragged.
    const away = (e: PointerEvent) => {
      if (el.dataset.map !== "true") return;
      const rail = el.querySelector<HTMLElement>("[data-rail]");
      if (!rail || rail.dataset.drag === "true") return;
      if (e.clientX < rail.getBoundingClientRect().left - 2) toggleMap(el, false);
    };

    update();
    collect();
    window.addEventListener("pointermove", away, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const ro = new ResizeObserver(() => { schedule(); collect(); });
    ro.observe(document.body);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(collectTimer);
      window.removeEventListener("pointermove", away);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro.disconnect();
      delete html.dataset.ruler;
    };
  }, []);

  const setMap = (on: boolean) => { if (root.current) toggleMap(root.current, on); };

  const fracAt = (clientY: number) => Math.min(1, Math.max(0, (clientY - TOP) / (window.innerHeight - TOP - BOTTOM)));
  const targetFor = (clientY: number) => {
    const docH = document.documentElement.scrollHeight;
    const vh = window.innerHeight;
    return Math.min(docH - vh, Math.max(0, fracAt(clientY) * docH - vh / 2));
  };
  const jump = (top: number, drag: boolean) => {
    const lenis = smoothScroller();
    if (lenis) lenis.scrollTo(top, drag ? { lerp: 0.2 } : { duration: 1.1, easing: easeOutExpo });
    else window.scrollTo({ top, behavior: drag ? "instant" : "smooth" });
  };

  return (
    <div ref={root} aria-hidden data-empty="true" data-map="false" className="ruler group/ruler hidden lg:block [@media(pointer:coarse)]:hidden">
      {/* Soft panel + section names, only while the map is open */}
      <div className="ruler-panel pointer-events-none fixed inset-y-0 right-0 z-[60] w-[min(26rem,40vw)]">
        {sections.map((s, i) => (
          <span
            key={`${s.label}-${i}`}
            ref={(node) => { labels.current[i] = node; }}
            data-active="false"
            className="ruler-section"
            style={{ top: `calc(${TOP}px + ${s.frac} * var(--railH) * 1px)`, transitionDelay: `${Math.min(i, 12) * 22}ms` }}
          >
            {s.label}
          </span>
        ))}
      </div>

      <div
        data-rail
        className="fixed inset-y-0 right-0 z-[61] w-(--ruler-rail) cursor-crosshair touch-none select-none"
        onPointerEnter={() => setMap(true)}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.dataset.drag = "true";
          jump(targetFor(e.clientY), false);
        }}
        onPointerMove={(e) => {
          guide.current?.style.setProperty("--h", fracAt(e.clientY).toFixed(4));
          if (guide.current) guide.current.dataset.label = String(Math.round(fracAt(e.clientY) * 100)).padStart(3, "0");
          if (e.currentTarget.dataset.drag === "true") jump(targetFor(e.clientY), true);
        }}
        onPointerUp={(e) => { delete e.currentTarget.dataset.drag; }}
        onPointerCancel={(e) => { delete e.currentTarget.dataset.drag; setMap(false); }}
      >
        <div className="ruler-track">
          <Scale tone="blue" />
          <Scale tone="yellow" />
        </div>

        {/* Visible range (map only) */}
        <div className="ruler-range" />

        {/* You-are-here line + rolling % (same screen position in both modes) */}
        <div className="ruler-marker">
          <span className="ruler-marker-line" />
          <span className="ruler-marker-pct">
            <span className="ruler-digits">
              {[0, 1, 2].map((c) => (
                <span key={c} className="ruler-digit-window">
                  <span ref={(node) => { cols.current[c] = node; }} className="ruler-digit-col">
                    {DIGITS.map((d) => <span key={d}>{d}</span>)}
                  </span>
                </span>
              ))}
            </span>
            %
          </span>
        </div>

        {/* Pointer guide (map only) */}
        <div ref={guide} className="ruler-guide" />
      </div>
    </div>
  );
}
