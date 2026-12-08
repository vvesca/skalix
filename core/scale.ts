/**
 * F21 — typographic scale calculator. Pure, testable, no DOM.
 *
 * Powers of the ratio: body = base, h6 = base·r¹ … h1 = base·r⁶,
 * small = base/r, caption = base/r². px rounded to 0.5, rem to 3 decimals.
 *
 * Tier mapping follows TierPlan (the spec's "weight из TierPlan / snap"):
 *   h1,h2 → display family (h1 snapped toward 700)
 *   h3    → bridge tier (its own variant decides display vs body)
 *   h4–h6 → subhead tier
 *   body, small, caption → body family, 400 (I9)
 * Every weight is validated against the real family through core/snap (I8);
 * every stack comes from buildCssStacks, so a fallback is always present (I4/I19).
 */

import type { Snap } from "./types";
import { nearestWeight } from "./snap";
import { ENGINE_VERSION } from "./constants";

export type ScaleMode = "desktop" | "mobile";
export type ScaleStep = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "body" | "small" | "caption";

export interface TierWeights {
  display: number;
  bridge: number;
  subhead: number;
  body: number;
}

export interface ScaleStacks {
  display: string;
  bridge: string;
  subhead: string;
  body: string;
}

export interface ScaleInput {
  baseSize: number;
  ratio: number;
  mode: ScaleMode;
  weights: TierWeights;
  families: { display: string; body: string };
  /** Fallback-safe stacks from core/css.buildCssStacks. */
  stacks?: ScaleStacks;
  /** Real weights of each family, used for snapping (I8). */
  available?: { display: number[]; body: number[] };
  /** Which family the bridge tier draws in. */
  bridgeFont?: "display" | "body";
  lineHeight?: "auto" | number;
  tracking?: "auto" | number;
  importUrl?: string;
  shareUrl?: string;
}

export interface ScaleRow {
  step: ScaleStep;
  px: number;
  rem: number;
  weight: number;
  font: "display" | "body";
  lineHeight: number;
  tracking: number;
  family: string;
  stack: string;
  snaps: Snap[];
}

export const SCALE_STEPS: ScaleStep[] = ["h1", "h2", "h3", "h4", "h5", "h6", "body", "small", "caption"];
export const SCALE_RATIOS = [1.125, 1.2, 1.25, 1.333, 1.414, 1.5];
export const DEFAULT_RATIO: Record<ScaleMode, number> = { desktop: 1.25, mobile: 1.2 };
export const DEFAULT_BASE = 16;

const POWER: Record<ScaleStep, number> = {
  h1: 6, h2: 5, h3: 4, h4: 3, h5: 2, h6: 1, body: 0, small: -1, caption: -2
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const roundPx = (v: number) => Math.round(v * 2) / 2;
const roundRem = (v: number) => Math.round((v / 16) * 1000) / 1000;
const round3 = (v: number) => Math.round(v * 1000) / 1000;

/** h1–h3 are display steps; everything else uses the text branch. */
function isDisplayStep(step: ScaleStep): boolean {
  return step === "h1" || step === "h2" || step === "h3";
}

function autoLineHeight(step: ScaleStep, px: number): number {
  if (isDisplayStep(step)) {
    return round3(clamp(Math.max(1.1, 1.5 - 0.02 * (px / 16)), 1.05, 1.25));
  }
  return round3(clamp(1.5 + 0.1 * ((16 - px) / 16), 1.4, 1.7));
}

function autoTracking(px: number): number {
  if (px >= 48) return -0.02;
  if (px >= 32) return -0.01;
  if (px >= 20) return 0;
  if (px >= 14) return 0.005;
  return 0.01;
}

function tierFor(step: ScaleStep, input: ScaleInput): { font: "display" | "body"; weight: number; snaps: Snap[] } {
  const w = input.weights;
  const availD = input.available?.display ?? [];
  const availB = input.available?.body ?? [];

  if (step === "h1") {
    const s = availD.length ? nearestWeight(availD, 700) : { weight: w.display, snaps: [] as Snap[] };
    return { font: "display", weight: s.weight, snaps: s.snaps };
  }
  if (step === "h2") return { font: "display", weight: w.display, snaps: [] };
  if (step === "h3") return { font: input.bridgeFont ?? "display", weight: w.bridge, snaps: [] };
  if (step === "body" || step === "small" || step === "caption") {
    const s = availB.length ? nearestWeight(availB, 400) : { weight: 400, snaps: [] as Snap[] };
    return { font: "body", weight: s.weight, snaps: s.snaps };
  }
  return { font: "body", weight: w.subhead, snaps: [] };
}

function stackFor(step: ScaleStep, font: "display" | "body", input: ScaleInput): string {
  const s = input.stacks;
  if (!s) {
    const name = font === "display" ? input.families.display : input.families.body;
    return `"${name}", system-ui, -apple-system, "Segoe UI", sans-serif`;
  }
  if (step === "h1" || step === "h2") return s.display;
  if (step === "h3") return s.bridge;
  if (step === "body" || step === "small" || step === "caption") return s.body;
  return s.subhead;
}

export function buildScale(input: ScaleInput): ScaleRow[] {
  const base = input.baseSize > 0 ? input.baseSize : DEFAULT_BASE;
  const r = input.ratio > 1 ? input.ratio : DEFAULT_RATIO[input.mode];

  return SCALE_STEPS.map((step) => {
    const px = roundPx(base * Math.pow(r, POWER[step]));
    const tier = tierFor(step, input);
    const lineHeight =
      input.lineHeight === undefined || input.lineHeight === "auto"
        ? autoLineHeight(step, px)
        : round3(Number(input.lineHeight));
    const tracking =
      input.tracking === undefined || input.tracking === "auto"
        ? autoTracking(px)
        : round3(Number(input.tracking));
    return {
      step,
      px,
      rem: roundRem(px),
      weight: tier.weight,
      font: tier.font,
      lineHeight,
      tracking,
      family: tier.font === "display" ? input.families.display : input.families.body,
      stack: stackFor(step, tier.font, input),
      snaps: tier.snaps
    };
  });
}

function header(input: ScaleInput): string {
  const date = new Date().toISOString().slice(0, 10);
  return `Skalix scale · ${input.families.display} × ${input.families.body} · base ${input.baseSize}px · ratio ${input.ratio} · ${input.mode} · ${date} · engine ${ENGINE_VERSION}`;
}

function selectorFor(step: ScaleStep): string {
  if (step === "body") return "body, button, input, textarea";
  if (step === "small") return "small";
  if (step === "caption") return ".caption";
  return step;
}

export function buildScaleCss(input: ScaleInput): string {
  const rows = buildScale(input);
  const out: string[] = [`/* ${header(input)} */`];
  if (input.importUrl) out.push(`@import url("${input.importUrl}");`);
  out.push("", ":root {");
  for (const row of rows) {
    out.push(
      `  --fs-${row.step}: ${row.px}px;`,
      `  --lh-${row.step}: ${row.lineHeight};`,
      `  --tracking-${row.step}: ${row.tracking}em;`
    );
  }
  out.push("}", "");
  for (const row of rows) {
    out.push(
      `${selectorFor(row.step)} {`,
      `  font-family: ${row.stack};`,
      `  font-weight: ${row.weight};`,
      `  font-size: var(--fs-${row.step});`,
      `  line-height: var(--lh-${row.step});`,
      `  letter-spacing: var(--tracking-${row.step});`,
      "}"
    );
  }
  return out.join("\n");
}

export function buildScaleTailwind(input: ScaleInput): string {
  const rows = buildScale(input);
  const lines = rows.map(
    (r) =>
      `  "${r.step}": ["${r.rem}rem", { "lineHeight": "${r.lineHeight}", "letterSpacing": "${r.tracking}em" }]`
  );
  return `// theme.extend.fontSize\n{\n${lines.join(",\n")}\n}`;
}

export function buildScaleJson(input: ScaleInput): string {
  return JSON.stringify({ input, rows: buildScale(input) }, null, 2);
}

export function buildScaleMarkdown(input: ScaleInput): string {
  const rows = buildScale(input);
  const out: string[] = [
    `# Skalix — scale · ${input.families.display} × ${input.families.body}`,
    "",
    `_${header(input)}_`,
    "",
    "| Step | px | rem | weight | line-height | tracking (em) | font |",
    "| --- | --- | --- | --- | --- | --- | --- |"
  ];
  for (const r of rows) {
    const snap = r.snaps.length ? ` (${r.snaps.map((s) => `${s.requested}→${s.actual}`).join(", ")})` : "";
    out.push(
      `| ${r.step} | ${r.px} | ${r.rem} | ${r.weight}${snap} | ${r.lineHeight} | ${r.tracking} | ${r.family} |`
    );
  }
  out.push("", "## CSS", "", "```css", buildScaleCss(input), "```", "", "## Tailwind", "", "```json", buildScaleTailwind(input).replace(/^\/\/.*\n/, ""), "```");
  if (input.shareUrl) out.push("", `[Pair](${input.shareUrl})`);
  return out.join("\n");
}