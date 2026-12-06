import { scheduleHelpTip, cancelHelpTip } from "$lib/help-tip";

export interface HelpTipOptions {
  title: string;
  body: string;
  hotkey?: string;
  delay?: number;
}

/** Touch long-press threshold: the user must HOLD the element for 3 s. */
const PRESS_DELAY_MS = 3000;
/** Finger movement beyond this cancels the long-press (it is a scroll). */
const MOVE_TOLERANCE_PX = 10;

/**
 * Help-tip trigger rules:
 * - Desktop (mouse): ONLY a real hover of 1.5 s shows the tip. No focus
 *   triggers — programmatic focus / clicks can never pop a tip "by itself".
 * - Touch / pen: ONLY a 3 s long-press shows the tip; the click that follows
 *   the release is suppressed so the underlying action does not fire.
 * - The tip auto-hides after 4 s in both cases (handled in help-tip.ts).
 */
export function helpTip(node: HTMLElement, opts: HelpTipOptions) {
  let hoverDelay = opts.delay ?? 1500;
  let pressTimer: number | null = null;
  let startX = 0;
  let startY = 0;
  let longPressFired = false;

  function clearPress() {
    if (pressTimer !== null) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
  }

  const onPointerEnter = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    scheduleHelpTip(node, opts, hoverDelay);
  };

  const onPointerLeave = (e: PointerEvent) => {
    clearPress();
    // Only a mouse leaving hides the tip. On touch the tip must survive
    // the finger release and live out its 4 s auto-hide.
    if (e.pointerType === "mouse") cancelHelpTip();
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    longPressFired = false;
    startX = e.clientX;
    startY = e.clientY;
    clearPress();
    pressTimer = window.setTimeout(() => {
      pressTimer = null;
      longPressFired = true;
      scheduleHelpTip(node, opts, 0);
    }, PRESS_DELAY_MS);
  };

  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") clearPress();
  };

  const onPointerCancel = () => clearPress();

  const onPointerMove = (e: PointerEvent) => {
    if (pressTimer === null || e.pointerType === "mouse") return;
    if (
      Math.abs(e.clientX - startX) > MOVE_TOLERANCE_PX ||
      Math.abs(e.clientY - startY) > MOVE_TOLERANCE_PX
    ) {
      clearPress();
    }
  };

  // After a fired long-press, swallow the synthetic click so holding the
  // button for help does NOT also activate it (Svelte 5 delegates clicks).
  const onClickCapture = (e: MouseEvent) => {
    if (!longPressFired) return;
    longPressFired = false;
    e.preventDefault();
    e.stopImmediatePropagation();
    e.stopPropagation();
  };

  // Block the native long-press context menu / callout on touch devices.
  const onContextMenu = (e: Event) => {
    if (!matchMedia("(pointer: fine)").matches) e.preventDefault();
  };

  node.classList.add("help-tip-anchor");
  node.addEventListener("pointerenter", onPointerEnter);
  node.addEventListener("pointerleave", onPointerLeave);
  node.addEventListener("pointerdown", onPointerDown);
  node.addEventListener("pointerup", onPointerUp);
  node.addEventListener("pointercancel", onPointerCancel);
  node.addEventListener("pointermove", onPointerMove);
  node.addEventListener("click", onClickCapture, true);
  node.addEventListener("contextmenu", onContextMenu);

  return {
    update(newOpts: HelpTipOptions) {
      opts = newOpts;
      hoverDelay = opts.delay ?? 1500;
    },
    destroy() {
      clearPress();
      cancelHelpTip();
      node.classList.remove("help-tip-anchor");
      node.removeEventListener("pointerenter", onPointerEnter);
      node.removeEventListener("pointerleave", onPointerLeave);
      node.removeEventListener("pointerdown", onPointerDown);
      node.removeEventListener("pointerup", onPointerUp);
      node.removeEventListener("pointercancel", onPointerCancel);
      node.removeEventListener("pointermove", onPointerMove);
      node.removeEventListener("click", onClickCapture, true);
      node.removeEventListener("contextmenu", onContextMenu);
    }
  };
}