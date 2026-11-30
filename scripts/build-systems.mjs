import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { buildTierPlan, score, reasons, passesFocusGates } from "../core/index.ts";

const catalog = JSON.parse(readFileSync(resolve("public/data/catalog.json"), "utf8"));
const fontsDir = resolve("public/data/fonts");
const fonts = {};
for (const entry of catalog.fonts) {
  const p = resolve(fontsDir, `${entry.slug}.json`);
  if (existsSync(p)) fonts[entry.slug] = JSON.parse(readFileSync(p, "utf8"));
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
  
  return {
    font: body.name, slug: body.slug, score: s,
    tier: s >= 78 ? "perfect" : "fair",
    label_ru: s >= 78 ? "Идеально" : "Средне",
    label_en: s >= 78 ? "Perfect" : "Fair",
    curated: false, adaptation: false,
    reasons_ru: reasons(plan, "ru", focus, { contrast: true, extended: true, quality: true }),
    reasons_en: reasons(plan, "en", focus, { contrast: true, extended: true, quality: true }),
    coverage: body.coverage || { ru_core: 1, latin_core: 1, extended: 0.98, latin_extended: 0.98, italic_ru: 1 },
    quality: body.quality || { cyrQuality: 0.8, latnQuality: 0.8 },
    tier_plan: plan,
    css: {
      import: `https://fonts.googleapis.com/css2?family=${accent.name.replace(/ /g, "+")}&family=${body.name.replace(/ /g, "+")}&display=swap`,
      display: `"${accent.name}", Georgia, serif`,
      bridge: `"${accent.name}", Georgia, serif`,
      subhead: `"${body.name}", system-ui, sans-serif`,
      body: `"${body.name}", system-ui, sans-serif`
    }
  };
}

function writePair(dirSuffix, focus) {
  const dir = resolve("public/data/api/v1", dirSuffix);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  
  // Ограничим до 200 популярных шрифтов для генерации, чтобы не превысить лимиты Actions
  const subset = catalog.fonts.slice(0, 200);
  
  for (const locked of subset) {
    const others = catalog.fonts.filter(f => f.slug !== locked.slug);
    const matches = [];
    for (const cand of others) {
      const m = pairMatch(locked.slug, cand.slug, "accent", focus);
      if (m) matches.push(m);
    }
    matches.sort((a, b) => b.score - a.score);
    matches.forEach((m, i) => { m.rank = i + 1; });
    
    const payload = {
      engine_version: "1.0.3",
      query: { font: locked.name, slug: locked.slug, role: "accent", lang_focus: focus },
      count: Math.min(10, matches.length),
      matches: matches.slice(0, 10)
    };
    writeFileSync(resolve(dir, `${locked.slug}.json`), JSON.stringify(payload, null, 2));
  }
}

writePair("pairs", "both");
writePair("pairs-ru", "ru");
writePair("pairs-en", "en");
console.log("[build-systems] done");