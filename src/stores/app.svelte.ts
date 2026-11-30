import { slugify } from "$core/slugs";
import { buildTierPlan, passesFocusGates, score, reasons } from "$core/index";
import type { FontCard, LangFocus, Match, Scenario, Tone, ContrastPreset, TierPlan } from "$core/types";

type Layout = "landing" | "results";
type ValidationState = "idle" | "typing" | "valid" | "invalid";

interface AppState {
  layout: Layout;
  locked: FontCard | null;
  query: string;
  validation: ValidationState;
  role: "accent" | "text";
  scenario: Scenario;
  tone: Tone;
  contrast: ContrastPreset;
  langFocus: LangFocus;
  fullCoverage: boolean;
  matches: Match[];
  pool: Match[];
  offset: number;
  currentPlan: TierPlan | null;
  catalog: FontCard[];
}

export const appState = $state<AppState>({
  layout: "landing",
  locked: null,
  query: "",
  validation: "idle",
  role: "accent",
  scenario: "landing",
  tone: "any",
  contrast: "balanced",
  langFocus: "both",
  fullCoverage: false,
  matches: [],
  pool: [],
  offset: 0,
  currentPlan: null,
  catalog: []
});

export async function loadCatalog() {
  try {
    const base = import.meta.env.BASE_URL;
    const catRes = await fetch(`${base}data/catalog.json`);
    if (!catRes.ok) throw new Error("Catalog not found");
    const cat = await catRes.json();
    
    const fullFonts = await Promise.all(
      cat.fonts.map(async (f: any) => {
        const res = await fetch(`${base}data/fonts/${f.slug}.json`);
        if (res.ok) return await res.json();
        return f;
      })
    );
    appState.catalog = fullFonts as FontCard[];
  } catch (e) {
    console.error("Failed to load catalog", e);
  }
}

export function findFontByName(name: string): FontCard | null {
  const q = name.trim().toLowerCase();
  if (!q) return null;
  const directSlug = slugify(q);
  return (
    appState.catalog.find((f) => f.slug === directSlug) ??
    appState.catalog.find((f) => f.name.toLowerCase() === q) ??
    null
  );
}

export function setQuery(value: string) {
  appState.query = value;
  if (!value.trim()) {
    appState.validation = "idle";
    appState.locked = null;
    return;
  }
  appState.validation = "typing";
  const found = findFontByName(value);
  queueMicrotask(() => {
    if (appState.query !== value) return;
    appState.validation = found ? "valid" : "invalid";
    appState.locked = found;
  });
}

export function lockFont() {
  if (!appState.locked) return;
  appState.layout = "results";
  appState.offset = 0;
  loadResults();
}

export function randomize() {
  if (appState.catalog.length === 0) return;
  const randomFont = appState.catalog[Math.floor(Math.random() * appState.catalog.length)];
  appState.query = randomFont.name;
  appState.locked = randomFont;
  appState.validation = "valid";
  appState.layout = "results";
  appState.offset = 0;
  loadResults();
}

export function toLanding() {
  appState.layout = "landing";
  appState.locked = null;
}

export function loadResults() {
  if (!appState.locked) return;
  const locked = appState.locked;
  const others = appState.catalog.filter((f) => f.slug !== locked.slug);
  
  const pairs = others.map((cand) => {
    try {
      const [accent, body] = appState.role === "accent" ? [locked, cand] : [cand, locked];
      if (!passesFocusGates(accent, appState.langFocus)) return null;
      if (!passesFocusGates(body, appState.langFocus)) return null;
      
      const plan = buildTierPlan(accent, body, appState.scenario);
      if (!plan) return null;
      
      const s = Math.round(score(accent, body, plan, {
        scenario: appState.scenario,
        tone: appState.tone,
        contrast: appState.contrast,
        langFocus: appState.langFocus,
        fullCoverage: appState.fullCoverage
      }, appState.role));
      
      if (s < 55) return null;

      return {
        rank: 0,
        font: body.name,
        slug: body.slug,
        score: s,
        tier: s >= 78 ? "perfect" : "fair",
        label_ru: s >= 78 ? "Идеально" : "Средне",
        label_en: s >= 78 ? "Perfect" : "Fair",
        curated: false,
        adaptation: false,
        reasons_ru: reasons(plan, "ru", appState.langFocus, { contrast: true, extended: true, quality: true }),
        reasons_en: reasons(plan, "en", appState.langFocus, { contrast: true, extended: true, quality: true }),
        coverage: body.coverage,
        quality: body.quality,
        tier_plan: plan,
        css: {
          import: `https://fonts.googleapis.com/css2?family=${accent.name.replace(/ /g, "+")}&family=${body.name.replace(/ /g, "+")}&display=swap`,
          display: `"${accent.name}", Georgia, serif`,
          bridge: `"${accent.name}", Georgia, serif`,
          subhead: `"${body.name}", system-ui, sans-serif`,
          body: `"${body.name}", system-ui, sans-serif`
        }
      } as Match;
    } catch (e) {
      return null;
    }
  }).filter((p): p is Match => p !== null);

  pairs.sort((a, b) => b.score - a.score);
  pairs.forEach((m, i) => (m.rank = i + 1));
  
  appState.pool = pairs;
  appState.matches = pairs.slice(0, 6);
  appState.currentPlan = pairs[0]?.tier_plan ?? null;
}

export function showMore() {
  appState.offset += 6;
  appState.matches = appState.pool.slice(0, appState.offset + 6);
}

export function setLangFocus(focus: LangFocus) {
  appState.langFocus = focus;
  if (appState.locked) loadResults();
}