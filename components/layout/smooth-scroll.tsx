"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/** The running Lenis instance (null with reduced motion or before mount). The scroll ruler uses it for jumps. */
let instance: Lenis | null = null;
export const smoothScroller = () => instance;

/**
 * Inertial wheel scrolling (Lenis, same settings as getartcraft.com: lerp 0.1, smooth wheel, native touch).
 * Lenis animates the real window scroll, so sticky headers, anchors, `scroll` listeners and CSS scroll timelines keep working.
 * Off for `prefers-reduced-motion`; paused while a sheet locks the page or a modal <dialog> is open.
 */
export function SmoothScroll() {
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1,
      autoRaf: true,
      anchors: { offset: -136 }, // matches scroll-padding-top (8.5rem) under the sticky header
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
      // Native scrolling inside dialogs, sheets, menus and anything marked data-lenis-prevent.
      prevent: (node) => !!node.closest("dialog, [role=dialog], [role=menu], [role=listbox], [data-lenis-prevent]"),
    });
    instance = lenis;

    // Sheets lock the page with an inline `overflow: hidden` (or data-scroll-locked) on <body>/<html>;
    // native modals are <dialog open>. Stop the page underneath while either is present.
    const { body, documentElement: html } = document;
    const sync = () => {
      const locked =
        body.style.overflow === "hidden" || html.style.overflow === "hidden" ||
        body.hasAttribute("data-scroll-locked") || !!document.querySelector("dialog[open]");
      if (locked) lenis.stop();
      else lenis.start();
    };
    // Two observers: a second observe() on the same node would replace the first one's options.
    const mo = new MutationObserver(sync);
    mo.observe(body, { attributes: true, attributeFilter: ["style", "data-scroll-locked"] });
    mo.observe(html, { attributes: true, attributeFilter: ["style"] });
    const dialogs = new MutationObserver(sync);
    dialogs.observe(body, { attributes: true, attributeFilter: ["open"], subtree: true });

    const onReduce = () => {
      if (!reduce.matches) return;
      lenis.destroy();
      instance = null;
    };
    reduce.addEventListener("change", onReduce);

    return () => {
      mo.disconnect();
      dialogs.disconnect();
      reduce.removeEventListener("change", onReduce);
      lenis.destroy();
      instance = null;
    };
  }, []);

  return null;
}
