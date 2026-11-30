#!/usr/bin/env node
/**
 * Builds pair JSON files under data/api/v1/pairs*/ for every font in the catalog.
 * Uses the SAME algorithm as the browser (imported from core/).
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
// @ts-ignore
import { buildTierPlan, score, reasons, passesFocusGates } from "../core/index.ts";
import { slugify } from "../core/slugs.ts";

const catalog = JSON.parse(readFileSync(resolve("data/catalog.json"), "utf8"));
const fontsDir = resolve("data/fonts");
const fonts = {};
for (const entry of catalog.fonts) {
  const p = resolve(fontsDir, `${entry.slug}.json`);
  if (existsSync(p)) fonts[entry.slug] = JSON.parse(readFileSync(p, "utf8"));
  else fonts[entry.slug] = entry;
}

const etalonsRaw = readFileSync(resolve("curated/etalons.yaml"), "utf8");
const etalons = [];
for (const block of etalonsRaw.split(/^- id:/m).slice(1)) {
  const accent = /accent:\s*([\w-]+)/.exec(block)?.[1];
  const body = /body:\s*([\w-]+)/.exec(block)?.[1];
  if (accent && body) etalons.push({ accent, body });
}

function orient(fonts, lockedSlug, candidateSlug, role) {
  const locked = fonts[lockedSlug];
  const cand = fonts[candidateSlug];
  return role === "accent" ? [locked, cand] : [cand, locked];
}

function pairMatch(lockedSlug, candidateSlug, role, focus) {
  const accent = role === "accent" ? fonts[lockedSlug] : fonts[candidateSlug];
  const body = role === "accent" ? fonts[candidateSlug] : fonts[lockedSlug];
  if (!passesFocusGates(accent, focus) || !passesFocusGates(body, focus)) return null;
  const plan = buildTierPlan(accent, body, "landing");
  if (!plan) return null;
  const s = Math.round(score(accent, body, plan, {
    scenario: "landing", tone: "any", contrast: "balanced", langFocus: focus, fullCoverage: false
  }, role));
  if (s < 55) return null;
  const isCurated = etalons.some(
    (e) => e.accent === accent.slug && e.body === body.slug
  );
  const finalScore = isCurated ? Math.max(s, 88) : s;
  return {
    font: body.name, slug: body.slug, score: finalScore,
    tier: finalScore >= 78 ? "perfect" : "fair",
    label_ru: finalScore >= 78 ? "Идеально" : "Средне",
    label_en: finalScore >= 78 ? "Perfect" : "Fair",
    curated: isCurated, adaptation: false,
    reasons_ru: reasons(plan, "ru", focus, { contrast: true, extended: true, quality: true }),
    reasons_en: reasons(plan, "en", focus, { contrast: true, extended: true, quality: true }),
    coverage: body.coverage,
    quality: body.quality,
    tier_plan: plan,
    css: {
      import: `https://fonts.googleapis.com/css2?family=${encodeURIComponent(accent.name).replace(/%20/g, "+")}&family=${encodeURIComponent(body.name).replace(/%20/g, "+")}&display=swap`,
      display: `"${accent.name}", Georgia, serif`,
      bridge: `"${accent.name}", Georgia, serif`,
      subhead: `"${body.name}", system-ui, sans-serif`,
      body: `"${body.name}", system-ui, sans-serif`
    }
  };
}

function writePair(dirSuffix, focus) {
  const dir = resolve("data/api/v1", dirSuffix);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  for (const locked of catalog.fonts) {
    const others = catalog.fonts.filter((f) => f.slug !== locked.slug);
    const matches = [];
    for (const cand of others) {
      const m = pairMatch(locked.slug, cand.slug, "accent", focus);
      if (m) matches.push(m);
    }
    matches.sort((a, b) => (b.score - a.score) || (Number(b.curated) - Number(a.curated)) || (a.slug < b.slug ? -1 : 1));
    matches.forEach((m, i) => { m.rank = i + 1; });
    const payload = {
      engine_version: "3.4.0",
      generated_at: new Date().toISOString(),
      tier_format: "H1-H2 / H3 / H4-H6 / body-UI",
      query: {
        font: locked.name, slug: locked.slug, role: "accent",
        scenario: "landing", tone: "any", contrast: "balanced",
        lang_focus: focus
      },
      count: Math.min(10, matches.length),
      matches: matches.slice(0, 10)
    };
    writeFileSync(resolve(dir, `${locked.slug}.json`), JSON.stringify(payload, null, 2) + "\n");
  }
}

writePair("pairs", "both");
writePair("pairs-ru", "ru");
writePair("pairs-en", "en");
console.log("[build-systems] done");