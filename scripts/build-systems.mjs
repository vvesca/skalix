import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import YAML from "yaml";
import {
  buildTierPlan, score, reasons, passesFocusGates, passesTextItalicGate, pairNotes,
  findCurated, hydrateCuratedPlan, buildCssImport, buildCssStacks,
  ENGINE_VERSION, TIER_FORMAT, PERFECT_MIN, FAIR_MIN, CURATED_OVERRIDE_SCORE
} from "../core/index.ts";

const catalog = JSON.parse(readFileSync(resolve("public/data/catalog.json"), "utf8"));
const fontsDir = resolve("public/data/fonts");

// Respect the audit result when present.
let keepSet = null;
const auditPath = resolve("public/data/audit.json");
if (existsSync(auditPath)) {
  try { keepSet = new Set(JSON.parse(readFileSync(auditPath, "utf8")).keep ?? []); } catch { /* ignore */ }
}

const fonts = {};
for (const entry of catalog.fonts) {
  if (keepSet && !keepSet.has(entry.slug)) continue;
  const p = resolve(fontsDir, `${entry.slug}.json`);
  if (existsSync(p)) {
    try { fonts[entry.slug] = JSON.parse(readFileSync(p, "utf8")); } catch { /* skip broken card */ }
  }
}

// Curated etalons: authoritative tier plans, shared with the browser via curated.json.
const curated = YAML.parse(readFileSync(resolve("curated/etalons.yaml"), "utf8")) ?? [];
writeFileSync(resolve("public/data/curated.json"), JSON.stringify(curated, null, 2));

function pairMatch(lockedSlug, candidateSlug, role, focus) {
  const accent = role === "accent" ? fonts[lockedSlug] : fonts[candidateSlug];
  const body = role === "accent" ? fonts[candidateSlug] : fonts[lockedSlug];
  if (!accent || !body) return null;
  if (!passesFocusGates(accent, focus) || !passesFocusGates(body, focus)) return null;
  if (!passesTextItalicGate(body, focus, "landing")) return null;

  let plan = buildTierPlan(accent, body, "landing");
  if (!plan) return null;

  let isCurated = false;
  let adaptation = false;
  const entry = findCurated(curated, accent.slug, body.slug);
  if (entry) {
    const hyd = hydrateCuratedPlan(entry, accent, body);
    if (hyd) {
      plan = hyd.plan;
      isCurated = true;
      adaptation = hyd.adapted;
    }
  }

  let s = score(accent, body, plan, {
    scenario: "landing", tone: "any", contrast: "balanced", langFocus: focus, fullCoverage: false
  }, role);
  if (isCurated) s = Math.max(s, CURATED_OVERRIDE_SCORE);
  s = Math.round(s);
  if (s < FAIR_MIN) return null;

  const notes = pairNotes(accent, body, focus);
  return {
    font: body.name,
    slug: body.slug,
    score: s,
    tier: s >= PERFECT_MIN ? "perfect" : "fair",
    label_ru: s >= PERFECT_MIN ? "Идеально" : "Средне",
    label_en: s >= PERFECT_MIN ? "Perfect" : "Fair",
    curated: isCurated,
    adaptation,
    reasons_ru: reasons(plan, "ru", focus, notes),
    reasons_en: reasons(plan, "en", focus, notes),
    coverage: body.coverage,
    quality: body.quality,
    tier_plan: plan,
    css: {
      import: buildCssImport(accent, body, plan),
      ...buildCssStacks(accent, body, plan)
    }
  };
}

function writePair(dirSuffix, focus) {
  const dir = resolve("public/data/api/v1", dirSuffix);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  // Cap the subset to stay inside GitHub Actions time limits.
  const subset = catalog.fonts.filter((f) => fonts[f.slug]).slice(0, 200);
  const all = Object.values(fonts);
  for (const locked of subset) {
    const matches = [];
    for (const cand of all) {
      if (cand.slug === locked.slug) continue;
      const m = pairMatch(locked.slug, cand.slug, "accent", focus);
      if (m) matches.push(m);
    }
    matches.sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
    const top = matches.slice(0, 10);
    top.forEach((m, i) => { m.rank = i + 1; });
    const payload = {
      engine_version: ENGINE_VERSION,
      generated_at: new Date().toISOString(),
      tier_format: TIER_FORMAT,
      query: {
        font: locked.name, slug: locked.slug, role: "accent",
        scenario: "landing", tone: "any", contrast: "balanced", lang_focus: focus
      },
      count: top.length,
      matches: top
    };
    writeFileSync(resolve(dir, `${locked.slug}.json`), JSON.stringify(payload, null, 2));
  }
}

writePair("pairs", "both");
writePair("pairs-ru", "ru");
writePair("pairs-en", "en");
console.log("[build-systems] done");