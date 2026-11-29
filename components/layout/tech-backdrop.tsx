"use client";

import { useEffect, useRef } from "react";

/**
 * Storefront background: a faint 3D "plexus" mesh — a waving, triangulated network in brand blue (a few navy and
 * yellow nodes) seen in perspective. One fixed canvas behind the whole page covering the viewport evenly, so it
 * shows in every free space (behind the brand statement, the gaps between sections, the side margins) while cards,
 * banners and panels sit on top of it. Kept light so it reads as texture.
 * The mesh tilts toward the pointer; nodes near it lift and glow and send fine lines to it.
 * Pauses in background tabs; a single still frame under reduced motion.
 */
export function TechBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = matchMedia("(pointer: fine)").matches;
    const css = getComputedStyle(document.documentElement);
    const color = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
    const BLUE = color("--color-brand", "#009eff");
    const NAVY = color("--color-tile-navy", "#1a49af");
    const YELLOW = color("--color-tile-yellow", "#ffd850");

    type Node = { x: number; z: number; ph: number; tone: 0 | 1 | 2; sx: number; sy: number; a: number; r: number; lift: number };
    let w = 0, h = 0, dpr = 1;
    let nodes: Node[] = [];
    let edges: [number, number][] = [];
    let raf = 0;
    const mouse = { tx: 0, ty: 0, x: 0, y: 0, px: -9999, py: -9999, on: false };

    const Z_NEAR = -2.4, Z_FAR = 4.4;
    // Deterministic pseudo-random so the mesh is the same on every visit.
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    const build = () => {
      seed = 7;
      const cols = w < 768 ? 16 : w < 1280 ? 32 : 44;
      const rows = w < 768 ? 22 : 30;
      nodes = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const jx = (rand() - 0.5) * 0.7;
          const jz = (rand() - 0.5) * 0.7;
          const roll = rand();
          // A trapezoid that widens with distance, so in perspective it covers the whole screen edge to edge;
          // rows bunch toward the viewer (v^1.5) to keep the on-screen density even.
          const v = Math.min(1, Math.max(0, (r + jz) / (rows - 1)));
          const z = Z_NEAR + (Z_FAR - Z_NEAR) * v ** 1.5;
          const half = 2.2 + (z - Z_NEAR) * 0.95; // extra margin so the angled view still reaches every edge
          nodes.push({
            x: (((c + jx) / (cols - 1)) * 2 - 1) * half,
            z,
            ph: rand() * Math.PI * 2,
            tone: roll < 0.035 ? 2 : roll < 0.11 ? 1 : 0,
            sx: 0, sy: 0, a: 0, r: 0, lift: 0,
          });
        }
      }
      edges = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (c < cols - 1) edges.push([i, i + 1]);
          if (r < rows - 1) edges.push([i, i + cols]);
          if (c < cols - 1 && r < rows - 1) edges.push((r + c) % 2 ? [i, i + cols + 1] : [i + 1, i + cols]);
        }
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      build();
      if (reduce) draw(0);
    };

    const draw = (time: number) => {
      const t = time / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;

      // Diagonal view; the pointer tilts it a little either way.
      const yaw = -0.32 + mouse.x * 0.14;
      const pitch = 0.62 + mouse.y * 0.06;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const D = 3.1;
      // Lens and centre chosen so the near edge passes below the screen and the far edge above it,
      // in landscape and portrait alike.
      const f = Math.max(w * 0.62, h * 0.66);
      const ox = w * 0.5, oy = Math.min(h * 0.48, f * 0.38);
      const R = 170; // pointer reach (px)

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      for (const n of nodes) {
        // Breathing surface: two slow waves plus a little per-node drift.
        const y = 0.17 * Math.sin(n.x * 1.5 + t * 0.55) * Math.cos(n.z * 1.25 - t * 0.38) + 0.07 * Math.sin((n.x + n.z) * 2.3 + t * 0.8 + n.ph * 0.3);
        const x1 = n.x * cy - n.z * sy;
        const z1 = n.x * sy + n.z * cy;
        const y2 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp + D;
        const s = f / z2;
        let px = ox + x1 * s;
        let py = oy + y2 * s;
        const depth = Math.min(1, Math.max(0, (z2 - 1.1) / 5.6)); // 0 near … 1 far
        let lift = 0;
        if (mouse.on) {
          const d = Math.hypot(px - mouse.px, py - mouse.py);
          if (d < R) {
            lift = (1 - d / R) ** 2;
            px += (px - mouse.px) * lift * 0.12;
            py += (py - mouse.py) * lift * 0.12 - lift * 10;
          }
        }
        n.sx = px;
        n.sy = py;
        n.lift = lift;
        n.a = 0.42 + 0.58 * (1 - depth);
        n.r = (n.tone ? 2 : 1.3) * (1.2 - depth * 0.5) + lift * 2.2;
      }

      // Lines, bucketed by opacity to keep state changes low. Faint: texture, not a feature.
      const buckets: number[][] = [[], [], [], [], []];
      for (let e = 0; e < edges.length; e++) {
        const [i, j] = edges[e];
        const a = Math.min(nodes[i].a, nodes[j].a) + Math.max(nodes[i].lift, nodes[j].lift) * 0.5;
        if (a < 0.04) continue;
        buckets[Math.min(4, Math.floor(a * 5))].push(e);
      }
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = BLUE;
      buckets.forEach((list, b) => {
        if (!list.length) return;
        ctx.globalAlpha = 0.035 + b * 0.035;
        ctx.beginPath();
        for (const e of list) {
          const [i, j] = edges[e];
          ctx.moveTo(nodes[i].sx, nodes[i].sy);
          ctx.lineTo(nodes[j].sx, nodes[j].sy);
        }
        ctx.stroke();
      });

      // Pointer threads to the nearest lifted nodes.
      if (mouse.on) {
        ctx.strokeStyle = NAVY;
        ctx.lineWidth = 0.8;
        for (const n of nodes) {
          if (n.lift < 0.12) continue;
          ctx.globalAlpha = n.lift * 0.45;
          ctx.beginPath();
          ctx.moveTo(mouse.px, mouse.py);
          ctx.lineTo(n.sx, n.sy);
          ctx.stroke();
        }
      }

      // Nodes: resting ones batched by colour × opacity (one fill each); the few lifted ones drawn with a halo.
      const fills = [BLUE, NAVY, YELLOW];
      const dots: Node[][] = Array.from({ length: 15 }, () => []);
      const lifted: Node[] = [];
      for (const n of nodes) {
        if (n.lift > 0.15) lifted.push(n);
        else if (n.a >= 0.05) dots[n.tone * 5 + Math.min(4, Math.floor(n.a * 5))].push(n);
      }
      dots.forEach((list, k) => {
        if (!list.length) return;
        ctx.globalAlpha = 0.1 + (k % 5) * 0.1;
        ctx.fillStyle = fills[Math.floor(k / 5)];
        ctx.beginPath();
        for (const n of list) {
          ctx.moveTo(n.sx + n.r, n.sy);
          ctx.arc(n.sx, n.sy, n.r, 0, Math.PI * 2);
        }
        ctx.fill();
      });
      for (const n of lifted) {
        ctx.globalAlpha = n.lift * 0.2;
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, n.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = Math.min(1, n.a * 0.9 + n.lift * 0.6);
        ctx.fillStyle = fills[n.tone];
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const loop = (time: number) => {
      draw(time);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (!raf && !reduce && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.on = true;
      mouse.px = e.clientX;
      mouse.py = e.clientY;
      mouse.tx = (e.clientX / w) * 2 - 1;
      mouse.ty = (e.clientY / h) * 2 - 1;
    };
    const onLeave = () => {
      mouse.on = false;
      mouse.tx = 0;
      mouse.ty = 0;
    };

    resize();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (finePointer && !reduce) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 size-full" />;
}
