"use client";

import { useEffect, useRef, useState } from "react";
import { smoothScroller } from "./smooth-scroll";

/**
 * Ruler scrollbar + section index (after getartcraft.com, adapted to the Makerbangla palette):
 *  - Rail: transparent, always a full 0–100 scale in navy/blue (no yellow), the visible range as an animated blue
 *    glass block, a you-are-here line with a rolling-digit %. Ticks switch to light tones over dark bands (footer…).
 *  - Section index at rest: up to three passed sections stacked under the header, the current one large below them,
 *    up to three upcoming ones stacked at the bottom; letters glide one by one (the wave) whenever the arrangement
 *    changes. Colours adapt to what is behind each label (dark text on light, light text on dark) — no halos or panels.
 *  - Hover the rail: every label glides to its section's place on the scale, with a hairline connector to the rail;
 *    a guide follows the pointer. Click/drag the rail or click a label to glide there.
 * Desktop with a fine pointer only (CSS); touch keeps the native scrollbar.
 */
const MARKS = Array.from({ length: 101 }, (_, i) => i);
const DIGITS = Array.from({ length: 10 }, (_, i) => i);
const BOTTOM = 18; // rail inset at the bottom (px)
const BASE = 32; // label glyphs are laid out at 32 px and scaled
const SMALL = 0.4375; // 14 px stacked / map labels
const LARGE = 0.75; // 24 px current section
const STEP = 18; // stack line pitch (px)
const MIN_GAP = 18; // minimum label spacing on the map (px)
const SEARCH = 36; // AI search button size (px)
const STACK = 3; // passed / upcoming labels shown at rest
// Below this lightness a background counts as dark (brand light blue #009EFF ≈ 0.68 → light text, as the palette pairs it).
const DARK = 0.72;
const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

type Section = { label: string; el: HTMLElement };
type Glyph = { x: number; y: number; s: number; tx: number; ty: number; ts: number };
type Spot = { x: number; y: number; w: number; h: number };

/** Sections for the index: `[data-ruler-label]` when the page names them, else top-level labelled sections. */
function collectSections(): Section[] {
  const main = document.querySelector("main");
  if (!main) return [];
  const named = [...main.querySelectorAll<HTMLElement>("[data-ruler-label]")].filter((s) => s.offsetHeight);
  if (named.length) return named.map((el) => ({ el, label: el.dataset.rulerLabel ?? "" }));
  const sel = "section[aria-label], section[aria-labelledby]";
  const out: Section[] = [];
  for (const el of main.querySelectorAll<HTMLElement>(sel)) {
    if (el.parentElement?.closest(sel) || !el.offsetHeight) continue;
    const id = el.getAttribute("aria-labelledby");
    const raw = (el.getAttribute("aria-label") || (id && document.getElementById(id)?.textContent) || "").replace(/\s+/g, " ").trim();
    if (raw) out.push({ el, label: raw.length > 18 ? `${raw.slice(0, 17).trimEnd()}…` : raw });
  }
  return out;
}

/** Perceptual lightness (0–1) of a computed CSS colour string; null when it is transparent or unknown. */
function lightness(color: string): number | null {
  let r: number, g: number, b: number, a = 1;
  let m = color.match(/rgba?\(([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?/);
  if (m) { r = +m[1] / 255; g = +m[2] / 255; b = +m[3] / 255; a = m[4] === undefined ? 1 : +m[4]; }
  else if ((m = color.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?/))) { r = +m[1]; g = +m[2]; b = +m[3]; a = m[4] === undefined ? 1 : +m[4]; }
  else if ((m = color.match(/oklab\(([\d.]+)/))) return +m[1];
  else return null;
  if (a < 0.4) return null;
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return Math.cbrt(0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b));
}

/** Is the page dark at this point? Walks the stack under the point (the ruler itself is ignored). */
function darkAt(x: number, y: number, ruler: HTMLElement): boolean {
  for (const node of document.elementsFromPoint(x, y)) {
    if (ruler.contains(node)) continue;
    const cs = getComputedStyle(node);
    const img = cs.backgroundImage;
    if (img && img !== "none") {
      const stops = img.match(/(rgba?\([^)]*\)|color\(srgb[^)]*\)|oklab\([^)]*\))/g);
      const ls = (stops ?? []).map(lightness).filter((v): v is number => v !== null);
      if (ls.length) return ls.reduce((a, b) => a + b, 0) / ls.length < DARK;
    }
    const l = lightness(cs.backgroundColor);
    if (l !== null) return l < DARK;
  }
  return false;
}

function Scale() {
  return (
    <div aria-hidden className="ruler-scale">
      {MARKS.map((i) => (
        <span key={i} className="absolute right-0 h-px" style={{ top: `${i}%` }}>
          <span className={i % 5 === 0 ? "ruler-tick-major" : "ruler-tick-minor"} />
          {i % 10 === 0 && <span className="ruler-num absolute right-[17px] -translate-y-1/2">{i}</span>}
        </span>
      ))}
    </div>
  );
}

export function ScrollRuler() {
  const root = useRef<HTMLDivElement>(null);
  const guide = useRef<HTMLDivElement>(null);
  const cols = useRef<(HTMLSpanElement | null)[]>([]);
  const glyphEls = useRef<(HTMLSpanElement | null)[][]>([]);
  const hits = useRef<(HTMLButtonElement | null)[]>([]);
  const labelEls = useRef<(HTMLSpanElement | null)[]>([]);
  const leaders = useRef<(HTMLSpanElement | null)[]>([]);
  const secs = useRef<Section[]>([]);
  const [sections, setSections] = useState<Section[]>([]);

  useEffect(() => {
    const el = root.current;
    const html = document.documentElement;
    const rail = el?.querySelector<HTMLElement>("[data-rail]");
    if (!el || !rail) return;
    html.dataset.ruler = "on";

    let top = 130;
    let labelTop = 180;
    let frame = 0;
    let anim = 0;
    let shown = -1;
    let lastKey = "";
    let laidOut = false;
    let last = performance.now();
    let widths: number[][] = [];
    let glyphs: Glyph[][] = [];
    let spots: (Spot | null)[] = [];

    /** Measure each label's glyph advances at the base size (once per section set / font load / resize). */
    const measure = () => {
      glyphEls.current.length = secs.current.length;
      widths = glyphEls.current.map((row) => (row ?? []).map((g) => (g ? g.offsetWidth : 0)));
      glyphs = widths.map((row) => row.map(() => ({ x: 0, y: 0, s: SMALL, tx: 0, ty: 0, ts: SMALL })));
      lastKey = "";
      laidOut = false;
    };

    /** Light or dark text for each label (and the rail) from what is actually behind it. */
    const tone = () => {
      spots.forEach((spot, i) => {
        const label = labelEls.current[i];
        if (!label) return;
        if (!spot) return;
        const dark = darkAt(spot.x + spot.w * 0.25, spot.y, el) && darkAt(spot.x + spot.w * 0.75, spot.y, el);
        label.dataset.tone = dark ? "dark" : "light";
      });
      const x = window.innerWidth - 8;
      const h = window.innerHeight;
      const votes = [0.25, 0.5, 0.75].filter((f) => darkAt(x, h * f, el)).length;
      el.dataset.railTone = votes >= 2 ? "dark" : "light";
    };
    let toneTimer = 0;
    const toneSoon = () => { window.clearTimeout(toneTimer); toneTimer = window.setTimeout(tone, 120); };

    /** Where every label (and each of its letters) should be for the current state. */
    const layout = (current: number, map: boolean, vh: number, vw: number, docH: number, railH: number) => {
      const right = vw - rail.offsetWidth - 12;
      const n = secs.current.length;
      const lineH = (s: number) => BASE * s * 1.25;
      // Map positions, nudged apart so neighbouring labels never overlap, kept inside the rail.
      const mapY = secs.current.map((sec) => top + Math.min(1, (sec.el.getBoundingClientRect().top + window.scrollY) / docH) * railH);
      for (let i = 1; i < mapY.length; i++) mapY[i] = Math.max(mapY[i], mapY[i - 1] + MIN_GAP);
      for (let i = mapY.length - 1; i >= 0; i--) mapY[i] = Math.min(mapY[i], i === mapY.length - 1 ? vh - BOTTOM : mapY[i + 1] - MIN_GAP);
      // Rest: the nearest STACK passed / upcoming labels are shown; the rest slide out past the stack ends.
      const firstPast = Math.max(0, current - STACK);
      const shownPast = Math.max(0, current - firstPast);
      const lastNext = Math.min(n - 1, current + STACK);
      const shownNext = Math.max(0, lastNext - current);
      const passedBottom = labelTop + 8 + (shownPast - 1) * STEP;

      spots = secs.current.map(() => null);
      secs.current.forEach((sec, i) => {
        const w = widths[i];
        if (!w?.length) return;
        const total = w.reduce((a, b) => a + b, 0);
        let cy: number;
        let s = SMALL;
        let hidden = false;
        const state = i < current ? "past" : i === current ? "current" : "next";
        if (map) {
          cy = mapY[i];
        } else if (i < firstPast) {
          cy = labelTop + 8 - STEP; // slides up out of the stack
          hidden = true;
        } else if (i < current) {
          cy = labelTop + 8 + (i - firstPast) * STEP;
        } else if (i === current) {
          s = Math.min(LARGE, (vw * 0.22) / total);
          cy = (shownPast ? passedBottom + 10 + 8 : labelTop + 4) + lineH(s) / 2;
        } else if (i > lastNext) {
          cy = vh - 30 + STEP; // slides down out of the stack
          hidden = true;
        } else {
          cy = vh - 30 - (shownNext - (i - current)) * STEP;
        }
        // Right-aligned: letter centres measured from the right edge.
        let acc = 0;
        for (let j = w.length - 1; j >= 0; j--) {
          const g = glyphs[i][j];
          g.tx = right - (acc + w[j] / 2) * s;
          g.ty = cy;
          g.ts = s;
          acc += w[j];
        }
        const label = labelEls.current[i];
        if (label) {
          label.dataset.state = state;
          label.dataset.hidden = String(hidden);
        }
        const hit = hits.current[i];
        if (hit) {
          hit.style.transform = `translate3d(${right - total * s}px, ${cy - lineH(s) / 2}px, 0)`;
          hit.style.width = `${total * s}px`;
          hit.style.height = `${lineH(s)}px`;
          hit.style.display = hidden ? "none" : "";
        }
        // Connector from the label to the rail (shown on the map).
        const leader = leaders.current[i];
        if (leader) leader.style.transform = `translate3d(${right + 5}px, ${cy}px, 0)`;
        if (!hidden) spots[i] = { x: right - total * s, y: cy, w: total * s, h: lineH(s) };
      });
    };

    /** Per-letter easing toward the targets; letters further from the right edge trail a little (the wave). */
    const tick = (now: number) => {
      anim = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let moving = false;
      glyphs.forEach((row, i) => {
        const els = glyphEls.current[i];
        const n = row.length;
        row.forEach((g, j) => {
          const tau = 0.08 + (n - 1 - j) * 0.014;
          const a = 1 - Math.exp(-dt / tau);
          g.x += (g.tx - g.x) * a;
          g.y += (g.ty - g.y) * a;
          g.s += (g.ts - g.s) * a;
          if (Math.abs(g.tx - g.x) > 0.3 || Math.abs(g.ty - g.y) > 0.3 || Math.abs(g.ts - g.s) > 0.002) moving = true;
          else { g.x = g.tx; g.y = g.ty; g.s = g.ts; }
          const node = els?.[j];
          if (node) node.style.transform = `translate3d(${g.x.toFixed(2)}px, ${g.y.toFixed(2)}px, 0) translate(-50%, -50%) scale(${g.s.toFixed(4)})`;
        });
      });
      if (moving) anim = requestAnimationFrame(tick);
      else toneSoon();
    };
    const kick = (snap: boolean) => {
      if (snap) glyphs.forEach((row) => row.forEach((g) => { g.x = g.tx; g.y = g.ty; g.s = g.ts; }));
      last = performance.now();
      if (!anim) anim = requestAnimationFrame(tick);
    };

    const update = () => {
      frame = 0;
      // Reads first …
      const docH = html.scrollHeight;
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const header = document.querySelector<HTMLElement>("header.sticky");
      top = Math.max(18, (header?.getBoundingClientRect().bottom ?? 0) + 14);
      let avoid = 0;
      let searchTop = top;
      const headerBottom = top - 14;
      document.querySelectorAll<HTMLElement>("[data-ruler-avoid]").forEach((a) => {
        const r = a.getBoundingClientRect();
        if (r.bottom > top && r.top < vh) avoid = Math.max(avoid, r.bottom + 14);
        // Sit on the band's own centre line (level with its GO button) while it shows below the header;
        // as the band slides under the header, stay just below the header instead of overlapping it.
        if (r.bottom - headerBottom >= SEARCH && r.top < vh) {
          // Narrow screens: the band's last control (GO) reaches under the icon — drop just below the band instead.
          const controls = a.querySelectorAll<HTMLElement>("button, [data-variant]");
          const lastRight = controls.length ? controls[controls.length - 1].getBoundingClientRect().right : 0;
          const searchLeft = vw - rail.offsetWidth - 12 - SEARCH;
          searchTop = lastRight > searchLeft - 8 ? r.bottom + 10 : Math.max(headerBottom + 4, (r.top + r.bottom - SEARCH) / 2);
          if (lastRight > searchLeft - 8) avoid = Math.max(avoid, searchTop + SEARCH + 12);
        }
      });
      labelTop = Math.max(searchTop + SEARCH + 12, avoid);
      const railH = vh - top - BOTTOM;
      const max = Math.max(1, docH - vh);
      const y = Math.min(max, Math.max(0, window.scrollY));
      const p = y / max;
      let current = -1;
      secs.current.forEach((sec, i) => { if (sec.el.getBoundingClientRect().top <= vh * 0.35) current = i; });
      // On short screens the first section can start below the 35 % line: at the top it is still the current one.
      if (current < 0 && secs.current.length) current = 0;
      const map = el.dataset.map === "true";

      // … then writes.
      const s = el.style;
      s.setProperty("--p", p.toFixed(5));
      s.setProperty("--top", String(top));
      s.setProperty("--railH", String(railH));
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

      el.style.setProperty("--search-top", `${searchTop.toFixed(1)}px`);
      const key = `${current}|${map}|${vw}|${vh}|${Math.round(top)}|${Math.round(labelTop)}|${docH}`;
      if (key !== lastKey && glyphs.length) {
        lastKey = key;
        layout(current, map, vh, vw, docH, railH);
        kick(!laidOut); // first placement snaps; every later change glides
        laidOut = true;
      }
      toneSoon(); // content keeps moving under the labels while scrolling
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };

    let collectTimer = 0;
    const collect = () => {
      window.clearTimeout(collectTimer);
      collectTimer = window.setTimeout(() => {
        secs.current = collectSections();
        setSections(secs.current);
      }, 200);
    };
    // After React has rendered the label letters, measure them and lay out.
    const onLabels = () => { measure(); schedule(); };
    el.addEventListener("rulerlabels", onLabels);
    el.addEventListener("rulermap", schedule);

    const away = (e: PointerEvent) => {
      if (el.dataset.map !== "true" || rail.dataset.drag === "true") return;
      if (e.clientX < rail.getBoundingClientRect().left - 2) {
        el.dataset.map = "false";
        schedule();
      }
    };
    const onResize = () => { measure(); schedule(); };
    // Glyph widths depend on the web font; re-measure once it (or any later font) has loaded.
    document.fonts?.ready.then(onResize);
    document.fonts?.addEventListener("loadingdone", onResize);

    // Content can move under the labels without scrolling (marquees, carousels): re-check tones gently.
    const toneTick = window.setInterval(() => { if (!document.hidden) tone(); }, 600);

    update();
    collect();
    window.addEventListener("pointermove", away, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(() => { schedule(); collect(); });
    ro.observe(document.body);

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(anim);
      window.clearTimeout(collectTimer);
      window.clearTimeout(toneTimer);
      window.clearInterval(toneTick);
      el.removeEventListener("rulerlabels", onLabels);
      el.removeEventListener("rulermap", schedule);
      document.fonts?.removeEventListener("loadingdone", onResize);
      window.removeEventListener("pointermove", away);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      delete html.dataset.ruler;
    };
  }, []);

  // Tell the layout effect that new label letters are in the DOM.
  useEffect(() => {
    root.current?.dispatchEvent(new Event("rulerlabels"));
  }, [sections]);

  const setMap = (on: boolean) => {
    const el = root.current;
    if (!el || (el.dataset.map === "true") === on) return;
    el.dataset.map = String(on);
    el.dispatchEvent(new Event("rulermap"));
  };
  const railTop = () => parseFloat(root.current?.style.getPropertyValue("--top") || "130");
  const fracAt = (clientY: number) => {
    const t = railTop();
    return Math.min(1, Math.max(0, (clientY - t) / (window.innerHeight - t - BOTTOM)));
  };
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
  const goToSection = (i: number) => {
    const sec = secs.current[i];
    if (!sec) return;
    const header = document.querySelector<HTMLElement>("header.sticky");
    jump(Math.max(0, sec.el.getBoundingClientRect().top + window.scrollY - (header?.offsetHeight ?? 0) - 8), false);
  };

  return (
    <div ref={root} aria-hidden data-empty="true" data-map="false" data-rail-tone="light" className="ruler hidden lg:block [@media(pointer:coarse)]:hidden">
      {/* AI-style search shortcut at the head of the index: focuses the header search */}
      <button
        type="button"
        tabIndex={-1}
        onClick={() => {
          const input = document.querySelector<HTMLInputElement>('header input[type="search"]');
          input?.focus();
          input?.select();
        }}
        className="ruler-search"
        title="Search products"
      >
        {/* One bold, solid-colour magnifier (ring + round handle) */}
        <svg viewBox="0 0 24 24" fill="none" className="ruler-search-icon" aria-hidden>
          <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="3.2" />
          <path d="M15.5 15.5 20 20" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      </button>

      {/* Section index: letters positioned individually (see tick()) */}
      <div className="pointer-events-none fixed inset-0 z-[39] overflow-hidden">
        {sections.map((s, i) => (
          <span key={`${s.label}-${i}`} ref={(node) => { labelEls.current[i] = node; }} data-state="next" data-tone="light" data-hidden="false" className="ruler-label">
            <span ref={(node) => { leaders.current[i] = node; }} className="ruler-leader" style={{ transitionDelay: `${Math.min(i, 10) * 25}ms` }} />
            {[...s.label].map((ch, j) => (
              <span key={j} ref={(node) => { (glyphEls.current[i] ||= [])[j] = node; }} className="ruler-glyph">
                {ch}
              </span>
            ))}
          </span>
        ))}
        {sections.map((s, i) => (
          <button
            key={`hit-${s.label}-${i}`}
            ref={(node) => { hits.current[i] = node; }}
            type="button"
            tabIndex={-1}
            onClick={() => goToSection(i)}
            className="pointer-events-auto absolute top-0 left-0 cursor-pointer"
          />
        ))}
      </div>

      <div
        data-rail
        className="fixed inset-y-0 right-0 z-40 w-(--ruler-rail) cursor-crosshair touch-none select-none"
        onPointerOver={() => setMap(true)}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.dataset.drag = "true";
          jump(targetFor(e.clientY), false);
        }}
        onPointerMove={(e) => {
          setMap(true);
          const f = fracAt(e.clientY);
          guide.current?.style.setProperty("--h", f.toFixed(4));
          if (guide.current) guide.current.dataset.label = String(Math.round(f * 100)).padStart(3, "0");
          if (e.currentTarget.dataset.drag === "true") jump(targetFor(e.clientY), true);
        }}
        onPointerUp={(e) => { delete e.currentTarget.dataset.drag; }}
        onPointerCancel={(e) => { delete e.currentTarget.dataset.drag; setMap(false); }}
      >
        <div className="ruler-track">
          <Scale />
        </div>
        <div className="ruler-range" />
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
        <div ref={guide} className="ruler-guide" />
      </div>
    </div>
  );
}
