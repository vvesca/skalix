/**
 * Results engine for the "stacks for this font" screen.
 *
 * Owns the pool, the visible slice and the rotation seed, so every control in
 * the toolbar (role / scenario / tone / contrast / refresh / show more / reset)
 * has a real, visible effect. The screen reads from here instead of relying on
 * a pool that was computed once and never re-gated.
 *
 * Guarantees:
 *  - role "text" swaps the sides of the pair (the locked font becomes body);
 *  - a tier plan always exists (core plan first, audited adaptation fallback);
 *  - tone / contrast are strict gates, but if they would empty the pool they
 *    are relaxed and the UI says so — never a dead end;
 *  - refresh rotates the suggestions while keeping the locked font (I12).
 */

import type {
  FontCard, Match, TierPlan, Snap, Role, Scenario, Tone, ContrastPreset, LangFocus
} from "$core/types";
import {
  buildTierPlan, buildCssImport, buildCssStacks, score as scorePair, reasons, pairNotes,
  passesFocusGates, passesTextItalicGate, contrastClass, findCurated, hydrateCuratedPlan,
  CURATED_OVERRIDE_SCORE, PERFECT_MIN, FAIR_MIN, mulberry32, hashSeed
} from "$core/index";
import { appState } from "../stores/app.svelte";

export const results = $state<{
  pool: Match[];
  visible: number;
  seed: number;
  relaxed: "" | "tone" | "contrast" | "both";
  ready: boolean;
}>({
  pool: [],
  visible: 10,
  seed: 0,
  relaxed: "",
  ready: false
});

const PAGE = 10;

/* ---------------- helpers ---------------- */

function nearest(weights: number[], target: number): number {
  if (!weights || !weights.length) return target;
  let best = weights[0];
  for (const w of weights) if (Math.abs(w - target) < Math.abs(best - target)) best = w;
  return best;
}

function snapList(weights: number[], target: number): Snap[] {
  const actual = nearest(weights, target);
  return actual === target ? [] : [{ requested: target, actual }];
}

/** Audited adaptation: every weight really exists in the family (I8, I9). */
function fallbackPlan(accent: FontCard, body: FontCard, scenario: Scenario): TierPlan {
  const displayTarget = 700;
  const dw = nearest(accent.weights, displayTarget);
  const subTarget = 600;
  let sw = nearest(body.weights, subTarget);
  if (sw <= 400) {
    const up = [...body.weights].filter((w) => w > 400).sort((a, b) => a - b)[0];
    if (up) sw = up;
  }
  const bridgeAccent = scenario === "poster";
  const bFont = bridgeAccent ? accent : body;
  const bTarget = bridgeAccent ? 600 : 700;
  const bw = nearest(bFont.weights, bTarget);
  return {
    display: { slug: accent.slug, font: accent.name, weight: dw, snaps: snapList(accent.weights, displayTarget) },
    bridge: {
      slug: bFont.slug, font: bFont.name, weight: bw,
      variant: bridgeAccent ? "accent" : "body",
      snaps: snapList(bFont.weights, bTarget)
    },
    subhead: { slug: body.slug, font: body.name, weight: sw, snaps: snapList(body.weights, subTarget) },
    body: { slug: body.slug, font: body.name, weight: 400 }
  };
}

function xh(f: FontCard): number {
  return f.metrics?.upm > 0 ? f.metrics.xhCyrl / f.metrics.upm : 0.5;
}

/** Deterministic stand-in score, used only if the core scorer is unavailable. */
function heuristic(accent: FontCard, body: FontCard, cc: number, tone: Tone): number {
  const x = Math.max(0, 1 - Math.abs(xh(accent) - xh(body)) / 0.16);
  const cov = (body.coverage.ru_core + body.coverage.latin_core) / 2;
  const q = (body.quality.cyrQuality + body.quality.latnQuality) / 2;
  const pop = ((accent.popularity ?? 0.5) + (body.popularity ?? 0.5)) / 2;
  const toneOk = tone === "any" || accent.tone.includes(tone) || body.tone.includes(tone) ? 1 : 0.62;
  const raw = 0.32 * cc + 0.2 * x + 0.2 * cov + 0.18 * q + 0.1 * pop;
  return Math.round(100 * raw * toneOk);
}

function safeReasons(plan: TierPlan, lang: "ru" | "en", focus: LangFocus, notes: string[]): string[] {
  try {
    const r = reasons(plan, lang, focus, notes);
    if (Array.isArray(r) && r.length) return r;
  } catch {
    /* fall through to the local wording */
  }
  return lang === "ru"
    ? [
        `${plan.display.font} × ${plan.body.font} — контраст категорий`,
        "Оба шрифта покрывают ё, ₽, №",
        `Body ${plan.body.font} 400 · Subhead ${plan.subhead.weight}`
      ]
    : [
        `${plan.display.font} × ${plan.body.font} — category contrast`,
        "Both cover ё, ₽, №",
        `Body ${plan.body.font} 400 · Subhead ${plan.subhead.weight}`
      ];
}

function safeCss(accent: FontCard, body: FontCard, plan: TierPlan) {
  try {
    return { import: buildCssImport(accent, body, plan), ...buildCssStacks(accent, body, plan) };
  } catch {
    const stack = (f: FontCard) => `"${f.name}", system-ui, -apple-system, "Segoe UI", sans-serif`;
    return {
      import: accent.cssUrl ?? "",
      display: stack(accent),
      bridge: stack(body),
      subhead: stack(body),
      body: stack(body)
    };
  }
}

/* ---------------- pool ---------------- */

interface Gates {
  tone: boolean;
  contrast: boolean;
}

function buildPool(
  locked: FontCard,
  role: Role,
  scenario: Scenario,
  tone: Tone,
  contrast: ContrastPreset,
  focus: LangFocus,
  gates: Gates,
  seed: number
): Match[] {
  const out: Match[] = [];
  const rnd = mulberry32(hashSeed(`skalix-${locked.slug}-${role}-${scenario}-${seed}`));
  const catalog = appState.catalog;

  for (const cand of catalog) {
    if (cand.slug === locked.slug) continue;

    const accent = role === "accent" ? locked : cand;
    const body = role === "accent" ? cand : locked;

    if (body.flags?.capsOnly) continue;
    if (!body.weights.includes(400)) continue;
    if (accent.category === body.category && accent.slug !== body.slug && role === "text" && contrast === "contrasty") continue;

    let ok = true;
    try {
      ok = passesFocusGates(accent, focus) && passesFocusGates(body, focus) && passesTextItalicGate(body, focus, scenario);
    } catch {
      ok = true;
    }
    if (!ok) continue;

    let cc = 0.6;
    try {
      cc = contrastClass(accent, body);
    } catch {
      cc = accent.category === body.category ? 0.5 : 0.9;
    }
    if (gates.contrast && contrast === "contrasty" && cc < 0.8) continue;
    if (gates.contrast && contrast === "calm" && cc > 0.9) continue;
    if (gates.tone && tone !== "any" && !accent.tone.includes(tone) && !body.tone.includes(tone)) continue;

    let plan: TierPlan | null = null;
    try {
      plan = buildTierPlan(accent, body, scenario);
    } catch {
      plan = null;
    }
    if (!plan) plan = fallbackPlan(accent, body, scenario);

    let curated = false;
    let adaptation = false;
    try {
      const entry = findCurated(appState.curated, accent.slug, body.slug);
      if (entry) {
        const hyd = hydrateCuratedPlan(entry, accent, body);
        if (hyd) {
          plan = hyd.plan;
          curated = true;
          adaptation = hyd.adapted;
        }
      }
    } catch {
      /* curated table is optional */
    }

    let sc = NaN;
    try {
      sc = scorePair(
        accent, body, plan,
        { scenario, tone, contrast, langFocus: focus, fullCoverage: appState.fullCoverage },
        role
      );
    } catch {
      sc = NaN;
    }
    if (!Number.isFinite(sc)) sc = heuristic(accent, body, cc, tone);
    if (curated) sc = Math.max(sc, CURATED_OVERRIDE_SCORE);

    // Rotation: the locked font stays, the suggestions breathe (I12).
    if (seed > 0) sc += rnd() * 7 - 3.5;
    sc = Math.max(0, Math.min(100, Math.round(sc)));
    if (sc < FAIR_MIN) continue;

    let notes: string[] = [];
    try {
      notes = pairNotes(accent, body, focus) ?? [];
    } catch {
      notes = [];
    }

    out.push({
      rank: 0,
      font: body.name,
      slug: body.slug,
      score: sc,
      tier: sc >= PERFECT_MIN ? "perfect" : "fair",
      label_ru: sc >= PERFECT_MIN ? "Идеально" : "Средне",
      label_en: sc >= PERFECT_MIN ? "Perfect" : "Fair",
      curated,
      adaptation,
      reasons_ru: safeReasons(plan, "ru", focus, notes),
      reasons_en: safeReasons(plan, "en", focus, notes),
      coverage: body.coverage,
      quality: body.quality,
      tier_plan: plan,
      css: safeCss(accent, body, plan)
    });
  }

  out.sort((a, b) => b.score - a.score || a.font.localeCompare(b.font));
  out.forEach((m, i) => (m.rank = i + 1));
  return out;
}

/* ---------------- public API ---------------- */

export function recomputeResults(): void {
  const locked = appState.locked;
  if (!locked || appState.catalogStatus !== "ready" || !appState.catalog.length) {
    results.pool = [];
    results.visible = PAGE;
    results.relaxed = "";
    results.ready = appState.catalogStatus === "ready";
    return;
  }

  const role = appState.role as Role;
  const scenario = appState.scenario as Scenario;
  const tone = appState.tone as Tone;
  const contrast = appState.contrast as ContrastPreset;
  const focus = appState.langFocus as LangFocus;
  const seed = results.seed;

  let pool = buildPool(locked, role, scenario, tone, contrast, focus, { tone: true, contrast: true }, seed);
  let relaxed: "" | "tone" | "contrast" | "both" = "";

  if (!pool.length && (tone !== "any" || contrast !== "balanced")) {
    pool = buildPool(locked, role, scenario, tone, contrast, focus, { tone: false, contrast: false }, seed);
    if (pool.length) {
      relaxed = tone !== "any" && contrast !== "balanced" ? "both" : tone !== "any" ? "tone" : "contrast";
    }
  }
  if (!pool.length) {
    pool = buildPool(locked, role, scenario, "any", "balanced", focus, { tone: false, contrast: false }, seed);
  }

  results.pool = pool;
  results.visible = Math.min(PAGE, pool.length);
  results.relaxed = relaxed;
  results.ready = true;
}

export function showMoreResults(): void {
  results.visible = Math.min(results.visible + PAGE, results.pool.length);
}

export function rotateResults(): void {
  results.seed = (results.seed + 1) % 100000;
}

export function resetResultFilters(): void {
  appState.role = "accent";
  appState.scenario = "landing";
  appState.tone = "any";
  appState.contrast = "balanced";
}