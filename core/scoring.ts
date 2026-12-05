import type {
  FontCard,
  LangFocus,
  QueryParams,
  TierPlan,
  Tone
} from "./types";
import {
  CLASS_CONTRAST,
  CONTRAST_PRESETS,
  SCENARIO_WEIGHTS,
  X_HEIGHT_TEXT_MIN
} from "./constants";

const CATEGORY_KEY: Record<string, string> = {
  SERIF: "serif",
  SANS_SERIF: "sans",
  DISPLAY: "display",
  MONOSPACE: "mono",
  HANDWRITING: "handwriting"
};

function catKey(a: FontCard, b: FontCard): string {
  const ka = CATEGORY_KEY[a.category] ?? "sans";
  const kb = CATEGORY_KEY[b.category] ?? "sans";
  const key1 = `${ka}×${kb}`;
  const key2 = `${kb}×${ka}`;
  return CLASS_CONTRAST[key1] !== undefined ? key1 : key2;
}

export function contrastClass(a: FontCard, b: FontCard): number {
  return CLASS_CONTRAST[catKey(a, b)] ?? 0.55;
}

/** X-heights are stored in font units — normalise by UPM before comparing. */
export function metricContrast(a: FontCard, b: FontCard, focus: LangFocus): number {
  const upmA = a.metrics.upm > 0 ? a.metrics.upm : 1000;
  const upmB = b.metrics.upm > 0 ? b.metrics.upm : 1000;
  const xa = (focus === "en" ? a.metrics.xhLatn : a.metrics.xhCyrl) / upmA;
  const xb = (focus === "en" ? b.metrics.xhLatn : b.metrics.xhCyrl) / upmB;
  const denom = Math.max(xa, xb) || 1;
  const delta = Math.abs(xa - xb) / denom;
  let score: number;
  if (delta < 0.06) score = delta === 0 ? 0.4 : 0.6;
  else if (delta <= 0.16) score = 1.0;
  else if (delta >= 0.30) score = 0;
  else score = 1 - (delta - 0.16) / 0.14;
  if (Math.abs(a.metrics.widthClass - b.metrics.widthClass) >= 2) score = Math.min(1, score + 0.1);
  return Math.max(0, Math.min(1, score));
}

function tagJaccard(a: FontCard, b: FontCard): number {
  const sa = new Set(a.tags);
  const sb = new Set(b.tags);
  let inter = 0;
  for (const t of sa) if (sb.has(t)) inter++;
  const union = sa.size + sb.size - inter || 1;
  return inter / union;
}

function harmony(a: FontCard, b: FontCard): number {
  const j = tagJaccard(a, b);
  if (j >= 0.2 && j <= 0.5) return 1.0;
  if (j < 0.2) return 0.6 + j;
  return Math.max(0.4, 1 - (j - 0.5));
}

function roleSuitability(accent: FontCard, body: FontCard, role: "accent" | "text"): number {
  let s = 0;
  if (role === "accent") {
    const heavy = accent.weights.some((w) => w >= 600);
    s = heavy || accent.variable ? 1.0 : 0.6;
    if (accent.flags.singleWeight && (accent.flags.capsOnly || heavy)) s = 0.8;
  } else {
    s = 0.7;
    if (body.weights.includes(400)) s += 0.15;
    if (body.coverage.italic_ru >= 0.99) s += 0.05;
    const upm = body.metrics.upm > 0 ? body.metrics.upm : 1000;
    if (body.metrics.xhCyrl / upm >= X_HEIGHT_TEXT_MIN) s += 0.05;
    if (body.weights.some((w) => w === 500 || w === 600)) s += 0.05;
    s = Math.min(1, s);
  }
  return s;
}

function toneMatch(accent: FontCard, body: FontCard, tone: Tone): number {
  if (tone === "any") return 0.7;
  const a = accent.tone.includes(tone);
  const b = body.tone.includes(tone);
  if (a && b) return 1.0;
  if (a || b) return 0.8;
  return 0.5;
}

function vCoverage(a: FontCard, b: FontCard, focus: LangFocus): number {
  const avg = (x: number, y: number) => (x + y) / 2;
  if (focus === "ru") {
    return (
      0.45 * avg(a.coverage.ru_core, b.coverage.ru_core) +
      0.25 * avg(a.coverage.extended, b.coverage.extended) +
      0.25 * avg(a.quality.cyrQuality, b.quality.cyrQuality) +
      0.05 * avg(a.coverage.italic_ru, b.coverage.italic_ru)
    );
  }
  if (focus === "en") {
    const lig = avg(a.quality.ligatures ? 1 : 0, b.quality.ligatures ? 1 : 0);
    return (
      0.45 * avg(a.coverage.latin_core, b.coverage.latin_core) +
      0.25 * avg(a.coverage.latin_extended, b.coverage.latin_extended) +
      0.25 * avg(a.quality.latnQuality, b.quality.latnQuality) +
      0.05 * lig
    );
  }
  const avgRuLat = avg(
    (a.coverage.ru_core + a.coverage.latin_core) / 2,
    (b.coverage.ru_core + b.coverage.latin_core) / 2
  );
  return (
    0.5 * avgRuLat +
    0.2 * avg(a.coverage.extended, b.coverage.extended) +
    0.2 * avg(a.quality.cyrQuality, b.quality.cyrQuality) +
    0.1 * avg(a.coverage.italic_ru, b.coverage.italic_ru)
  );
}

function qMaturity(a: FontCard, b: FontCard): number {
  const pop = (f: FontCard) => Math.min(1, Math.max(0.3, f.popularity ?? 0.5));
  const breadth = (f: FontCard) => Math.min(1, f.weights.length / 6);
  const avg = (f: FontCard) => 0.7 * pop(f) + 0.3 * breadth(f);
  return (avg(a) + avg(b)) / 2;
}

function ladderQuality(plan: TierPlan): number {
  let s = 0.6;
  if (plan.bridge.alt) s += 0.15;
  const w = plan.subhead.weight;
  if (w >= 500 && w <= 600) s += 0.2;
  else if (w >= 700) s += 0.05;
  if (plan.display.weight >= 600) s += 0.05;
  return Math.min(1, s);
}

function conflictMultiplier(a: FontCard, b: FontCard): number {
  let m = 1;
  const j = tagJaccard(a, b);
  if (a.category === b.category && j < 0.15) m *= 0.85;
  if (a.metrics.widthClass <= 3 && b.metrics.widthClass <= 3) m *= 0.9;
  const didone = (f: FontCard) => f.tags.includes("didone");
  if (didone(a) && didone(b)) m *= 0.85;
  return m;
}

/** Honest, data-driven notes for reason strings (shared by UI and CI — I3). */
export function pairNotes(
  a: FontCard,
  b: FontCard,
  _focus: LangFocus
): { contrast: boolean; extended: boolean; quality: boolean } {
  return {
    contrast: contrastClass(a, b) >= 0.8,
    extended:
      a.coverage.extended >= 0.95 &&
      b.coverage.extended >= 0.95 &&
      a.coverage.latin_extended >= 0.95 &&
      b.coverage.latin_extended >= 0.95,
    quality: Math.min(a.quality.cyrQuality, b.quality.cyrQuality) >= 0.75
  };
}

export function score(
  accent: FontCard,
  body: FontCard,
  plan: TierPlan,
  query: QueryParams,
  role: "accent" | "text"
): number {
  const sc = SCENARIO_WEIGHTS[query.scenario];
  const cp = CONTRAST_PRESETS[query.contrast];
  let C = contrastClass(accent, body) * cp.C;
  C = Math.min(1, C);
  const X = metricContrast(accent, body, query.langFocus);
  const H = harmony(accent, body) * cp.H;
  const R = roleSuitability(accent, body, role);
  const T = toneMatch(accent, body, query.tone);
  const V = vCoverage(accent, body, query.langFocus);
  const Q = qMaturity(accent, body);
  const L = ladderQuality(plan);
  const base =
    (0.22 * C + 0.15 * X + 0.13 * H + 0.18 * R + 0.10 * T + 0.12 * V + 0.06 * Q + 0.04 * L) * 100;
  const scenarioBoost =
    1 +
    (sc.R - 1) * 0.1 +
    (sc.C - 1) * 0.05 +
    (sc.H - 1) * 0.05 +
    (sc.V - 1) * 0.05 +
    (sc.X - 1) * 0.05;
  return base * scenarioBoost * conflictMultiplier(accent, body);
}