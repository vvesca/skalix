/**
 * MOTION — one language for the whole app.
 * Port of the DesignBookmark motion core (Command button + Rubber Dock, MIT):
 * a tiny spring engine, one shared rAF loop with 4 substeps, and the swap
 * timings used by every expanding surface.
 *
 * Rules kept from 1.11.2:
 *  - springs write DOM styles directly, never Svelte state (no re-render/frame);
 *  - `filter` is only ever applied to CONTENT wrappers, never to a glass
 *    surface: a filter turns the element into a BACKDROP ROOT and kills its
 *    own backdrop-filter;
 *  - the loop stops itself when every spring has settled;
 *  - prefers-reduced-motion snaps to the target instead of animating.
 */

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
export const SWAP_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
export const DOCK_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

/** Content swap: 180ms, the incoming layer waits 60ms. */
export const DUR = { swap: 180, swapDelay: 60, fade: 400, move: 700, stagger: 45, base: 70 } as const;

/** "stiffness damping" pairs, same numbers as the reference tokens. */
export const SPRING = {
  press: [520, 34],
  open: [300, 28],
  width: [340, 21],
  height: [230, 21],
  close: [420, 30],
  settle: [280, 22],
  soft: [260, 24],
  pop: [520, 16]
} as const;

export interface Spring { x: number; v: number; t: number; k: number; c: number }

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function reduced(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function S(x: number, k = 400, c = 30): Spring {
  return { x, v: 0, t: x, k, c };
}

export function tune(s: Spring, k: number, c: number): void {
  s.k = k;
  s.c = reduced() ? 2 * Math.sqrt(k) : c;
}

export function step(s: Spring, dt: number): void {
  const a = -s.k * (s.x - s.t) - s.c * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
}

interface Comp { frame(dt: number): void; render(): void; idle(): boolean }

const comps = new Set<Comp>();
let raf = 0;
let last = 0;

function tick(now: number) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  const sub = 4;
  for (let i = 0; i < sub; i++) comps.forEach((c) => c.frame(dt / sub));
  comps.forEach((c) => c.render());
  comps.forEach((c) => { if (c.idle()) comps.delete(c); });
  raf = comps.size ? requestAnimationFrame(tick) : 0;
}

function add(c: Comp) {
  comps.add(c);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
}

/**
 * Drive a set of springs and paint them every frame.
 * `wake()` re-arms the loop after a target change; `stop()` detaches it.
 */
export function run(springs: Spring[], render: () => void) {
  let active = false;
  const comp: Comp = {
    frame(dt) { for (const s of springs) step(s, dt); },
    render,
    idle() {
      const done = springs.every((s) => Math.abs(s.x - s.t) < 0.05 && Math.abs(s.v) < 0.05);
      if (done) {
        for (const s of springs) { s.x = s.t; s.v = 0; }
        active = false;
      }
      return done;
    }
  };
  return {
    wake() {
      if (reduced()) {
        for (const s of springs) { s.x = s.t; s.v = 0; }
        render();
        return;
      }
      if (!active) { active = true; add(comp); }
    },
    stop() { active = false; comps.delete(comp); }
  };
}

/** Shared entrance for one-off blocks: fade + settle, compositor only. */
export function settleIn(node: HTMLElement, opts: { from?: number; duration?: number; delay?: number } = {}): void {
  if (!node || reduced()) return;
  try {
    node.animate(
      [{ opacity: 0, transform: `translateY(${opts.from ?? 10}px)` }, { opacity: 1, transform: "none" }],
      { duration: opts.duration ?? DUR.move, delay: opts.delay ?? 0, easing: DOCK_EASE, fill: "backwards" }
    );
  } catch {
    /* node detached mid-flight — motion is decorative */
  }
}