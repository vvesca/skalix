/**
 * F21 state. Kept in its own store module (same pattern as criteria/matching)
 * so the calculator never touches the search state: opening the scale does not
 * reset the pair or the filters (I21 / I7 / I12).
 *
 * The draft lives in memory; only the user's preferred {ratio, baseSize, mode}
 * is remembered in localStorage — never the pair, never any user text (I6).
 */

import type { Match } from "$core/types";
import type { ScaleInput, ScaleMode } from "$core/scale";
import { DEFAULT_BASE, DEFAULT_RATIO } from "$core/scale";
import { appState, pairKey, getFont, buildShareUrl } from "./app.svelte";

const PREF_KEY = "skalix.scale";

export interface ScaleDraft {
  baseSize: number;
  ratio: number;
  mode: ScaleMode;
  lineHeight: "auto" | number;
  tracking: "auto" | number;
}

function loadPrefs(): Pick<ScaleDraft, "baseSize" | "ratio" | "mode"> {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const mode: ScaleMode = p.mode === "mobile" ? "mobile" : "desktop";
      const baseSize = Number.isFinite(p.baseSize) ? Math.min(24, Math.max(12, p.baseSize)) : DEFAULT_BASE;
      const ratio = Number.isFinite(p.ratio) && p.ratio > 1 ? p.ratio : DEFAULT_RATIO[mode];
      return { baseSize, ratio, mode };
    }
  } catch {
    /* private mode / broken json — fall back to defaults */
  }
  return { baseSize: DEFAULT_BASE, ratio: DEFAULT_RATIO.desktop, mode: "desktop" };
}

function persistPrefs() {
  try {
    const { baseSize, ratio, mode } = scaleState.draft;
    localStorage.setItem(PREF_KEY, JSON.stringify({ baseSize, ratio, mode }));
  } catch {
    /* non-fatal */
  }
}

export const scaleState = $state<{
  open: boolean;
  match: Match | null;
  key: string | null;
  source: HTMLElement | null;
  draft: ScaleDraft;
}>({
  open: false,
  match: null,
  key: null,
  source: null,
  draft: { ...loadPrefs(), lineHeight: "auto", tracking: "auto" }
});

/** One drawer for the whole app; `key` is the pair id used by Saved systems. */
export function openScale(match: Match) {
  scaleState.match = match;
  scaleState.key = pairKey(match);
  scaleState.source = (document.activeElement as HTMLElement | null) ?? null;
  scaleState.open = true;
}

export function closeScale() {
  scaleState.open = false;
}

export function setScaleMode(mode: ScaleMode) {
  scaleState.draft.mode = mode;
  scaleState.draft.ratio = DEFAULT_RATIO[mode];
  persistPrefs();
}

export function setScaleBase(v: number) {
  scaleState.draft.baseSize = Math.min(24, Math.max(12, Math.round(v)));
  persistPrefs();
}

export function setScaleRatio(v: number) {
  scaleState.draft.ratio = v;
  persistPrefs();
}

/** Assemble the calculator input from the pair + the current draft. */
export function currentScaleInput(): ScaleInput | null {
  const m = scaleState.match;
  if (!m) return null;
  const p = m.tier_plan;
  const d = getFont(p.display.slug);
  const b = getFont(p.body.slug);
  const draft = scaleState.draft;
  return {
    baseSize: draft.baseSize,
    ratio: draft.ratio,
    mode: draft.mode,
    weights: { display: p.display.weight, bridge: p.bridge.weight, subhead: p.subhead.weight, body: 400 },
    families: { display: p.display.font, body: p.body.font },
    stacks: { display: m.css.display, bridge: m.css.bridge, subhead: m.css.subhead, body: m.css.body },
    available: {
      display: d?.weights?.length ? d.weights : [p.display.weight],
      body: b?.weights?.length ? b.weights : [400]
    },
    bridgeFont: p.bridge.slug === p.display.slug ? "display" : "body",
    lineHeight: draft.lineHeight,
    tracking: draft.tracking,
    importUrl: m.css.import,
    shareUrl: buildShareUrl(m)
  };
}

/** Kept so the drawer can label itself without re-reading the search state. */
export function scalePairTitle(): string {
  const m = scaleState.match;
  if (!m) return "";
  return `${m.tier_plan.display.font} × ${m.tier_plan.body.font}`;
}

export function scaleLangFocus() {
  return appState.langFocus;
}