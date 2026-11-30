import { slugify } from "$core/slugs";
import type {
  FontCard,
  LangFocus,
  Match,
  Scenario,
  Tone,
  ContrastPreset,
  TierPlan
} from "$core/types";

type Layout = "landing" | "results";
type ValidationState = "idle" | "typing" | "valid" | "invalid";

interface AppState {
  layout: Layout;
  locked: FontCard | null;
  lockedName: string;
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
  bridgeVariant: "accent" | "body";
  refreshCount: number;
  catalog: FontCard[];
  fontsData: Record<string, any>;
  textOverrides: Record<string, string>;
  customTexts: boolean;
  viewportsViewed: number;
  artboardOpen: boolean;
}

export const appState = $state<AppState>({
  layout: "landing",
  locked: null,
  lockedName: "",
  query: "",
  validation: "idle",
  role: "accent",
  scenario: "landing",
  tone: "any",
  contrast: "balanced",
  langFocus: (localStorage.getItem("skalix.langFocus") as LangFocus) || "both",
  fullCoverage: false,
  matches: [],
  pool: [],
  offset: 0,
  currentPlan: null,
  bridgeVariant: "accent",
  refreshCount: 0,
  catalog: [],
  fontsData: {},
  textOverrides: {},
  customTexts: false,
  viewportsViewed: 0,
  artboardOpen: false
});

export async function loadCatalog() {
  try {
    const base = import.meta.env.BASE_URL;
    const catRes = await fetch(`${base}data/catalog.json`);
    if (!catRes.ok) throw new Error("Catalog not found");
    const cat = await catRes.json();
    
    // Скачиваем полные данные для каждого шрифта
    const fullFonts = await Promise.all(
      cat.fonts.map(async (f: any) => {
        const res = await fetch(`${base}data/fonts/${f.slug}.json`);
        if (res.ok) return await res.json();
        return f;
      })
    );
    
    appState.catalog = fullFonts as FontCard[];
    
    const aliasesRes = await fetch(`${base}data/aliases.json`);
    if (aliasesRes.ok) {
      (window as any).__aliases = await aliasesRes.json();
    }
  } catch (e) {
    console.error("Failed to load catalog", e);
  }
}

export function findFontByName(name: string): FontCard | null {
  const q = name.trim().toLowerCase();
  if (!q) return null;
  const aliases: Record<string, string> = (window as any).__aliases ?? {};
  const aliasedSlug = aliases[q];
  if (aliasedSlug) {
    return appState.catalog.find((f) => f.slug === aliasedSlug) ?? null;
  }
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
    if (found) appState.locked = found;
    else appState.locked = null;
  });
}

export function lockFont() {
  if (!appState.locked) return;
  appState.lockedName = appState.locked.name;
  appState.layout = "results";
  appState.offset = 0;
  appState.refreshCount = 0;
  loadResults();
}

export function randomize() {
  if (appState.catalog.length === 0) return;
  const randomIndex = Math.floor(Math.random() * appState.catalog.length);
  const randomFont = appState.catalog[randomIndex];
  
  appState.query = randomFont.name;
  appState.locked = randomFont;
  appState.validation = "valid";
  appState.layout = "results";
  appState.offset = 0;
  appState.refreshCount = 0;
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
  const pairs = others.map((cand) => buildMatchFor(locked, cand));
  const filtered = pairs.filter((p): p is Match => p !== null);
  filtered.sort(
    (a, b) =>
      b.score - a.score ||
      Number(b.curated) - Number(a.curated) ||
      (a.slug < b.slug ? -1 : 1)
  );
  filtered.forEach((m, i) => (m.rank = i + 1));
  appState.pool = filtered;
  appState.offset = 0;
  appState.matches = filtered.slice(0, 6);
  appState.currentPlan = filtered[0]?.tier_plan ?? null;
  appState.bridgeVariant = (appState.currentPlan?.bridge.variant as any) ?? "accent";
}

function buildMatchFor(locked: FontCard, cand: FontCard): Match | null {
  try {
    const core = (window as any).__core;
    if (!core) return null;
    const [accent, body] = appState.role === "accent" ? [locked, cand] : [cand, locked];
    if (!core.passesFocusGates(accent, appState.langFocus)) return null;
    if (!core.passesFocusGates(body, appState.langFocus)) return null;
    const plan = core.buildTierPlan(accent, body, appState.scenario);
    if (!plan) return null;
    const s = Math.round(
      core.score(
        accent,
        body,
        plan,
        {
          scenario: appState.scenario,
          tone: appState.tone,
          contrast: appState.contrast,
          langFocus: appState.langFocus,
          fullCoverage: appState.fullCoverage
        },
        appState.role
      )
    );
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
      reasons_ru: core.reasons(plan, "ru", appState.langFocus, {
        contrast: true,
        extended: true,
        quality: true
      }),
      reasons_en: core.reasons(plan, "en", appState.langFocus, {
        contrast: true,
        extended: true,
        quality: true
      }),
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
    };
  } catch (e) {
    console.error(e);
    return null;
  }
}

export function showMore() {
  appState.offset += 6;
  const next = appState.offset + 6;
  appState.matches = appState.pool.slice(0, next);
}

export function refresh() {
  if (!appState.locked) return;
  appState.refreshCount += 1;
  appState.offset += 6;
  if (appState.offset >= appState.pool.length) {
    appState.offset = 0;
    appState.pool = [...appState.pool].sort(() => Math.random() - 0.5);
  }
  const slice = appState.pool.slice(appState.offset, appState.offset + 6);
  if (slice.length === 0) {
    appState.matches = appState.pool.slice(0, 6);
  } else {
    appState.matches = slice;
  }
  appState.currentPlan = appState.matches[0]?.tier_plan ?? null;
}

export function setLangFocus(focus: LangFocus) {
  appState.langFocus = focus;
  localStorage.setItem("skalix.langFocus", focus);
  if (appState.locked) loadResults();
}