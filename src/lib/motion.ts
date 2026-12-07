/**
 * ONE motion language for the whole app: fade + settle (opacity / transform).
 *
 * Deliberately NO `filter: blur()` anywhere in motion:
 *  - a filter forces a full re-rasterisation of the subtree every frame, which
 *    is what made entrances stutter on phones;
 *  - a filter (even blur(0)) turns the element into a BACKDROP ROOT and kills
 *    every glass blur inside it;
 *  - a Web-Animations effect attached from an `animationstart` listener lands
 *    one frame late, which read as a "flash of blur" after the page appeared.
 *
 * Everything here runs on the compositor, starts before the first paint and
 * uses `fill: "backwards"`, so no side effect survives the finished animation.
 */

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
export const DUR = { fast: 200, med: 340, slow: 460 } as const;

export interface Origin { x: number; y: number; w: number; h: number }

export function prefersReduced(): boolean {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Shared entrance: rises a few pixels and resolves into place. */
export function settleIn(
  node: HTMLElement,
  opts: { from?: number; duration?: number; delay?: number } = {}
): void {
  if (!node || prefersReduced()) return;
  const dy = opts.from ?? 10;
  try {
    node.animate(
      [
        { opacity: 0, transform: `translateY(${dy}px)` },
        { opacity: 1, transform: "none" }
      ],
      {
        duration: opts.duration ?? DUR.slow,
        delay: opts.delay ?? 0,
        easing: EASE,
        fill: "backwards"
      }
    );
  } catch {
    /* node detached mid-flight — motion is decorative, never blocking */
  }
}

/**
 * The row of search buttons becomes the picker window: it grows out of the
 * row's own centre with the same curve as every other entrance.
 * The node is centred with translate(-50%, -50%), so the centring is kept
 * inside both keyframes.
 */
export function morphIn(node: HTMLElement, origin: Origin | null): void {
  if (!node || prefersReduced()) return;
  const r = node.getBoundingClientRect();
  if (!r.width) return;
  const scale = origin ? Math.max(0.5, Math.min(1, origin.w / r.width)) : 0.94;
  const dx = origin ? origin.x + origin.w / 2 - (r.left + r.width / 2) : 0;
  const dy = origin ? origin.y + origin.h / 2 - (r.top + r.height / 2) : 12;
  try {
    node.animate(
      [
        { opacity: 0, transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${scale})` },
        { opacity: 1, transform: "translate(-50%, -50%) translate(0px, 0px) scale(1)" }
      ],
      { duration: DUR.slow, easing: EASE, fill: "backwards" }
    );
  } catch {
    /* ignore */
  }
}