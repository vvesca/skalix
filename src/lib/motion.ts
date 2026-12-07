/**
 * FOCUS PULL — the app-wide motion finish.
 *
 * Every CSS entrance animation additionally "pulls focus": the element starts
 * softly blurred and settles perfectly sharp. One capturing `animationstart`
 * listener covers ALL animations (current and future, including teleported
 * nodes), so no component has to repeat the blur keyframes.
 *
 * Safety rules (see styles/base.css):
 *  - the Web-Animations effect uses `fill: "backwards"`, so once it finishes
 *    the computed `filter` returns to `none`. A lingering filter would turn the
 *    element into a BACKDROP ROOT and silently kill every glass blur inside it;
 *  - infinite animations (background rows, spinner) are never touched;
 *  - `prefers-reduced-motion` disables the whole module.
 */

const SKIP_SUFFIX = ["bg-scroll", "icon-spin"];
const FLAG = "data-no-focus-pull";

function prefersReduced(): boolean {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Big surfaces get a deeper defocus, small chips a barely-there one. */
function radiusFor(el: Element): number {
  const coarse = matchMedia("(pointer: coarse)").matches;
  const max = coarse ? 9 : 14;
  const rect = el.getBoundingClientRect();
  const size = Math.min(rect.width || 0, rect.height || 0);
  if (!size) return 7;
  return Math.max(4, Math.min(max, Math.round(size / 12)));
}

/* "cubic-bezier(.22, 1, .36, 1), ease" -> first complete timing function.
   A naive split(",") would cut the bezier and throw on el.animate(). */
function firstEasing(raw: string): string {
  const m = raw.match(/^\s*(cubic-bezier\([^)]*\)|steps\([^)]*\)|linear|ease-in-out|ease-in|ease-out|ease|step-start|step-end)/);
  return m ? m[1] : "ease-out";
}

function onStart(e: Event) {
  const ev = e as AnimationEvent;
  if (ev.pseudoElement) return;
  if (prefersReduced()) return;
  const el = ev.target as Element | null;
  if (!el || !(el instanceof Element) || el.hasAttribute(FLAG)) return;

  const name = ev.animationName || "";
  if (SKIP_SUFFIX.some((s) => name.endsWith(s))) return;

  const list = (el as HTMLElement).getAnimations?.() ?? [];
  const css = list.find((a) => (a as CSSAnimation).animationName === name) as CSSAnimation | undefined;
  if (!css || !css.effect) return;

  const timing = css.effect.getComputedTiming();
  if (!Number.isFinite(timing.iterations as number)) return;   // infinite loop
  const duration = Number(timing.duration) || 0;
  if (duration < 120) return;                                  // micro animations
  const delay = Number(timing.delay) || 0;
  const easing = firstEasing(getComputedStyle(el).animationTimingFunction);
  const blur = radiusFor(el);

  try {
    el.animate(
      [{ filter: `blur(${blur}px)` }, { filter: "blur(0px)" }],
      { duration, delay, easing, fill: "backwards" }
    );
  } catch {
    /* unsupported easing / detached node — motion stays, focus pull is skipped */
  }
}

/** Install once (App.svelte). Returns a disposer for HMR / tests. */
export function initFocusPull(): () => void {
  document.addEventListener("animationstart", onStart, true);
  return () => document.removeEventListener("animationstart", onStart, true);
}