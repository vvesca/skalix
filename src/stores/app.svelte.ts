import { z } from "zod";
import { slugify, normalizeSearch } from "$core/slugs";
import {
  buildTierPlan,
  passesFocusGates,
  passesTextItalicGate,
  score,
  reasons,
  pairNotes,
  contrastClass,
  findCurated,
  hydrateCuratedPlan,
  buildCssImport,
  buildCssStacks,
  CURATED_OVERRIDE_SCORE,
  PERFECT_MIN,
  FAIR_MIN,
  page,
  mulberry32,
  hashSeed,
  avoidLast
} from "$core/index";
import type { FontCard, LangFocus, Match, Scenario, Tone, ContrastPreset } from "$core/types";
import type { CuratedEntry } from "$core/curated";
import { encodeState, decodeState } from "$lib/share-codec";
import { t } from "./locale.svelte";

type Layout = "landing" | "results";
type ValidationState = "idle" | "typing" | "valid" | "invalid";
type CatalogStatus = "loading" | "ready" | "error";

export interface SavedSystem extends Match {
  savedAt: number;
}

interface ToastState {
  id: number;
  message: string;
  undo?: () => void;
}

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
  windowStart: number;
  visible: number;
  catalog: FontCard[];
  catalogStatus: CatalogStatus;
  curated: CuratedEntry[];
  aliases: Record<string, string>;
  saved: SavedSystem[];
  savedOpen: boolean;
  compareOpen: boolean;
  apiOpen: boolean;
  artboard: { open: boolean; match: Match | null };
  toast: ToastState | null;
}

const FOCUS_KEY = "skalix.langFocus";
const SAVE_KEY = "skalix.save";

/** Red border only after 2.5 s of inactivity (or a failed Enter submit). */
const INVALID_IDLE_MS = 2500;
let invalidTimer: number | null = null;

function clearInvalidTimer() {
  if (invalidTimer !== null) {
    clearTimeout(invalidTimer);
    invalidTimer = null;
  }
}

const savedSchema = z
  .object({
    slug: z.string(),
    font: z.string(),
    score: z.number(),
    tier: z.enum(["perfect", "fair"]),
    label_ru: z.string(),
    label_en: z.string(),
    reasons_ru: z.array(z.string()),
    reasons_en: z.array(z.string()),
    tier_plan: z.object({
      display: z.object({ slug: z.string(), font: z.string(), weight: z.number() }),
      bridge: z.object({ slug: z.string(), font: z.string(), weight: z.number(), variant: z.enum(["accent", "body"]) }),
      subhead: z.object({ slug: z.string(), font: z.string(), weight: z.number() }),
      body: z.object({ slug: z.string(), font: z.string(), weight: z.number() })
    }),
    css: z.object({
      import: z.string(),
      display: z.string(),
      bridge: z.string(),
      subhead: z.string(),
      body: z.string()
    }),
    savedAt: z.number()
  })
  .passthrough();

const shareSchema = z.object({
  v: z.literal(1),
  slug: z.string(),
  role: z.enum(["accent", "text"]),
  scenario: z.enum(["landing", "longread", "dashboard", "poster"]),
  tone: z.enum(["any", "strict", "modern", "premium", "friendly", "technical"]),
  contrast: z.enum(["calm", "balanced", "contrasty"]),
  focus: z.enum(["ru", "en", "both"])
});

function loadFocus(): LangFocus {
  const v = localStorage.getItem(FOCUS_KEY);
  return v === "ru" || v === "en" || v === "both" ? v : "both";
}

function loadSaved(): SavedSystem[] {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .map((x) => savedSchema.safeParse(x))
      .filter((r) => r.success)
      .map((r) => (r as { success: true; data: SavedSystem }).data);
  } catch {
    return [];
  }
}

function persistSaved() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(appState.saved));
  } catch {
    /* storage full / private mode — non-fatal */
  }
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
  langFocus: loadFocus(),
  fullCoverage: false,
  matches: [],
  pool: [],
  windowStart: 0,
  visible: 6,
  catalog: [],
  catalogStatus: "loading",
  curated: [],
  aliases: {},
  saved: loadSaved(),
  savedOpen: false,
  compareOpen: false,
  apiOpen: false,
  artboard: { open: false, match: null },
  toast: null
});

let toastSeq = 0;
let recentRandom: string[] = [];

export function showToast(message: string, undo?: () => void) {
  appState.toast = { id: ++toastSeq, message, undo };
}

/** Fill defaults so estimated / partial cards never crash the algorithm. */
function normalizeCard(raw: any): FontCard | null {
  if (!raw?.slug || !raw?.name || !Array.isArray(raw.weights) || raw.weights.length === 0) return null;
  const weights = [...new Set(raw.weights.filter((w: any) => Number.isFinite(w)))].sort(
    (a: number, b: number) => a - b
  ) as number[];
  if (!weights.length) return null;
  const categories = ["SERIF", "SANS_SERIF", "DISPLAY", "MONOSPACE", "HANDWRITING"];
  return {
    slug: raw.slug,
    name: raw.name,
    category: categories.includes(raw.category) ? raw.category : "SANS_SERIF",
    designer: raw.designer,
    license: raw.license,
    weights,
    italic: !!raw.italic,
    variable: !!raw.variable,
    flags: { singleWeight: weights.length === 1, capsOnly: false, condensed: false, ...raw.flags },
    metrics: {
      upm: 1000, xhCyrl: 500, capCyrl: 700, xhLatn: 500, widthClass: 5,
      panose: [], rhythm: 0.9, kernCyrl: true, kernLatn: true, tnum: true,
      ...raw.metrics
    },
    quality: { cyrQuality: 0.8, latnQuality: 0.8, ligatures: true, ...raw.quality },
    coverage: {
      ru_core: 1, latin_core: 1, extended: 0.96, latin_extended: 0.98,
      italic_ru: raw.italic ? 1 : 0, missing: [],
      ...raw.coverage
    },
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    tone: Array.isArray(raw.tone) && raw.tone.length ? raw.tone : ["modern"],
    unicodeRanges: raw.unicodeRanges ?? {},
    cssUrl: raw.cssUrl,
    fallbackCssUrl: raw.fallbackCssUrl,
    dateAdded: raw.dateAdded,
    popularity: typeof raw.popularity === "number" ? raw.popularity : 0.5
  } as FontCard;
}

/**
 * Full Google Fonts catalogue (all bilingual RU+EN families, built by CI).
 * Two-phase load so the WHOLE database is searchable immediately:
 *  1) catalogue stubs → catalogStatus "ready" at once;
 *  2) full audited cards upgrade the stubs in the background, in a bounded
 *     request pool (no thousand-fetch storm), then results are re-scored.
 */
let catalogUpgradeToken = 0;

export async function loadCatalog() {
  appState.catalogStatus = "loading";
  const token = ++catalogUpgradeToken;
  try {
    const base = import.meta.env.BASE_URL;
    const catRes = await fetch(`${base}data/catalog.json`);
    if (!catRes.ok) throw new Error("Catalog not found");
    const cat = await catRes.json();
    const entries: any[] = cat.fonts ?? [];
    const stubs = entries
      .map((f) => normalizeCard(f))
      .filter((f): f is FontCard => f !== null);
    if (!stubs.length) throw new Error("Empty catalogue");
    const [aliasesRes, curatedRes] = await Promise.allSettled([
      fetch(`${base}data/aliases.json`).then((r) => (r.ok ? r.json() : {})),
      fetch(`${base}data/curated.json`).then((r) => (r.ok ? r.json() : []))
    ]);
    appState.aliases = aliasesRes.status === "fulfilled" ? aliasesRes.value : {};
    appState.curated = curatedRes.status === "fulfilled" && Array.isArray(curatedRes.value) ? curatedRes.value : [];
    if (token !== catalogUpgradeToken) return;
    appState.catalog = stubs;
    appState.catalogStatus = "ready";
    applyShareFromHash();
    void upgradeCatalog(entries, base, token);
  } catch (e) {
    console.error("Failed to load catalog", e);
    if (token === catalogUpgradeToken) appState.catalogStatus = "error";
  }
}

async function upgradeCatalog(entries: any[], base: string, token: number) {
  const CONCURRENCY = 24;
  let idx = 0;
  const upgraded = new Map<string, FontCard>();
  async function worker() {
    while (idx < entries.length) {
      if (token !== catalogUpgradeToken) return;
      const entry = entries[idx++];
      try {
        const res = await fetch(`${base}data/fonts/${entry.slug}.json`);
        if (res.ok) {
          const card = normalizeCard(await res.json());
          if (card) upgraded.set(card.slug, card);
        }
      } catch { /* keep the stub for this font */ }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, entries.length) }, () => worker())
  );
  if (token !== catalogUpgradeToken || !upgraded.size) return;
  appState.catalog = appState.catalog.map((f) => upgraded.get(f.slug) ?? f);
  if (appState.locked) {
    const refreshed = appState.catalog.find((f) => f.slug === appState.locked!.slug);
    if (refreshed) appState.locked = refreshed;
    if (appState.layout === "results") loadResults();
  }
}

export function getFont(slug: string): FontCard | null {
  return appState.catalog.find((f) => f.slug === slug) ?? null;
}

export function aliasLookup(query: string): string | null {
  return appState.aliases[normalizeSearch(query)] ?? null;
}

export function findFontByName(name: string): FontCard | null {
  const q = normalizeSearch(name);
  if (!q) return null;
  const directSlug = slugify(q);
  return (
    getFont(directSlug) ??
    appState.catalog.find((f) => f.name.toLowerCase() === q) ??
    getFont(aliasLookup(q) ?? "") ??
    null
  );
}

/**
 * Validation colours:
 *  - found → "valid" (green #063930) immediately;
 *  - not found → stay neutral "typing" while the user is active;
 *    turn "invalid" (red #5E1C20) ONLY after 2.5 s of silence
 *    or an explicit failed Enter submit (submitAttempt).
 */
export function setQuery(value: string) {
  appState.query = value;
  clearInvalidTimer();
  if (!value.trim()) {
    appState.validation = "idle";
    appState.locked = null;
    return;
  }
  const found = findFontByName(value);
  appState.locked = found;
  if (found) {
    appState.validation = "valid";
    return;
  }
  appState.validation = "typing";
  invalidTimer = window.setTimeout(() => {
    invalidTimer = null;
    if (appState.query !== value || appState.locked) return;
    if (appState.catalogStatus !== "ready") return;
    appState.validation = "invalid";
  }, INVALID_IDLE_MS);
}

/** Enter pressed: submit if found, otherwise light the red border NOW. */
export function submitAttempt() {
  if (appState.locked) {
    lockFont();
    return;
  }
  if (!appState.query.trim()) return;
  clearInvalidTimer();
  if (appState.catalogStatus === "ready") appState.validation = "invalid";
}

export function lockFont() {
  if (!appState.locked) return;
  const wasLanding = appState.layout === "landing";
  appState.layout = "results";
  appState.windowStart = 0;
  appState.visible = 6;
  loadResults();
  // Browser Back returns to the landing screen (filters and query are kept).
  if (wasLanding) {
    history.pushState({ skalix: "results" }, "");
  }
}

/** Set a query and immediately run the search (suggestions, examples, random). */
export function commitQuery(name: string) {
  clearInvalidTimer();
  const f = findFontByName(name);
  if (!f) {
    appState.query = name;
    appState.validation = "invalid";
    return;
  }
  appState.query = f.name;
  appState.locked = f;
  appState.validation = "valid";
  lockFont();
}

export function randomize() {
  if (appState.catalogStatus !== "ready" || appState.catalog.length === 0) return;
  const gated = appState.catalog.filter((f) => passesFocusGates(f, appState.langFocus));
  const source = gated.length ? gated : appState.catalog;
  const available = avoidLast(source, recentRandom.map((slug) => ({ slug })), 3);
  const pool = available.length ? available : source;
  const rnd = mulberry32(hashSeed(`random-${Date.now()}`));
  const pick = pool[Math.floor(rnd() * pool.length)];
  recentRandom = [...recentRandom, pick.slug].slice(-5);
  commitQuery(pick.name);
}

export function toLanding() {
  // Filters, query and locked font are kept (I7 / help-tip promise).
  if (appState.layout !== "results") return;
  const st = history.state as { skalix?: string } | null;
  if (st?.skalix === "results") {
    // popstate listener in main.ts flips the layout — history stays consistent.
    history.back();
  } else {
    appState.layout = "landing";
  }
}

export function loadResults() {
  const locked = appState.locked;
  if (!locked) return;
  const focus = appState.langFocus;
  if (!passesFocusGates(locked, focus)) {
    appState.pool = [];
    appState.matches = [];
    return;
  }
  const others = appState.catalog.filter((f) => f.slug !== locked.slug);
  const pairs = others
    .map((cand): Match | null => {
      try {
        const [accent, body] = appState.role === "accent" ? [locked, cand] : [cand, locked];
        if (!passesFocusGates(accent, focus) || !passesFocusGates(body, focus)) return null;
        if (!passesTextItalicGate(body, focus, appState.scenario)) return null;
        // Visible filter gates — active only for non-default filters,
        // so the default view still matches the static API exactly (I3).
        const cc = contrastClass(accent, body);
        if (appState.contrast === "contrasty" && cc < 0.8) return null;
        if (appState.contrast === "calm" && cc > 0.9) return null;
        if (
          appState.tone !== "any" &&
          !accent.tone.includes(appState.tone) &&
          !body.tone.includes(appState.tone)
        ) return null;
        let plan = buildTierPlan(accent, body, appState.scenario);
        if (!plan) return null;
        let curated = false;
        let adaptation = false;
        const entry = findCurated(appState.curated, accent.slug, body.slug);
        if (entry) {
          const hyd = hydrateCuratedPlan(entry, accent, body);
          if (hyd) {
            plan = hyd.plan;
            curated = true;
            adaptation = hyd.adapted;
          }
        }
        let s = score(
          accent, body, plan,
          { scenario: appState.scenario, tone: appState.tone, contrast: appState.contrast, langFocus: focus, fullCoverage: appState.fullCoverage },
          appState.role
        );
        if (curated) s = Math.max(s, CURATED_OVERRIDE_SCORE);
        s = Math.round(s);
        if (s < FAIR_MIN) return null;
        const notes = pairNotes(accent, body, focus);
        return {
          rank: 0,
          font: body.name,
          slug: body.slug,
          score: s,
          tier: s >= PERFECT_MIN ? "perfect" : "fair",
          label_ru: s >= PERFECT_MIN ? "Идеально" : "Средне",
          label_en: s >= PERFECT_MIN ? "Perfect" : "Fair",
          curated,
          adaptation,
          reasons_ru: reasons(plan, "ru", focus, notes),
          reasons_en: reasons(plan, "en", focus, notes),
          coverage: body.coverage,
          quality: body.quality,
          tier_plan: plan,
          css: { import: buildCssImport(accent, body, plan), ...buildCssStacks(accent, body, plan) }
        };
      } catch {
        return null;
      }
    })
    .filter((p): p is Match => p !== null);
  pairs.sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
  pairs.forEach((m, i) => (m.rank = i + 1));
  appState.pool = pairs;
  appState.windowStart = 0;
  appState.visible = Math.min(6, pairs.length);
  appState.matches = pairs.slice(0, 6);
}

export function showMore() {
  appState.visible = Math.min(appState.visible + 6, appState.pool.length);
  appState.matches = page(appState.pool, appState.windowStart, appState.visible);
}

/** Rotate the ranked pool — locked font and filters stay (I12). */
export function refresh() {
  if (!appState.pool.length) return;
  appState.windowStart = (appState.windowStart + 6) % appState.pool.length;
  appState.visible = Math.min(6, appState.pool.length);
  appState.matches = page(appState.pool, appState.windowStart, appState.visible);
  showToast(t("toast.refreshed"));
}

export function setLangFocus(focus: LangFocus) {
  appState.langFocus = focus;
  try { localStorage.setItem(FOCUS_KEY, focus); } catch { /* ignore */ }
  if (appState.locked && appState.layout === "results") loadResults();
}

export function setRole(role: "accent" | "text") {
  appState.role = role;
  if (appState.locked) loadResults();
}

export function setScenario(scenario: Scenario) {
  appState.scenario = scenario;
  if (appState.locked) loadResults();
}

export function setTone(tone: Tone) {
  appState.tone = tone;
  if (appState.locked) loadResults();
}

export function setContrast(contrast: ContrastPreset) {
  appState.contrast = contrast;
  if (appState.locked) loadResults();
}

export function resetFilters() {
  appState.role = "accent";
  appState.scenario = "landing";
  appState.tone = "any";
  appState.contrast = "balanced";
  setLangFocus("both");
  if (appState.locked) loadResults();
  showToast(t("toast.reset"));
}

/* ---------- Artboard ---------- */

export function openArtboard(match: Match) {
  appState.artboard = { open: true, match };
  appState.savedOpen = false;
  appState.compareOpen = false;
  appState.apiOpen = false;
}

export function closeArtboard() {
  appState.artboard.open = false;
}

/* ---------- Saved systems ---------- */

export function pairKey(m: Match): string {
  return `${m.tier_plan.display.slug}__${m.tier_plan.body.slug}`;
}

export function isSaved(m: Match): boolean {
  const key = pairKey(m);
  return appState.saved.some((s) => pairKey(s) === key);
}

export function toggleSave(m: Match) {
  if (isSaved(m)) {
    removeSaved(pairKey(m));
    return;
  }
  appState.saved.unshift({ ...m, savedAt: Date.now() });
  persistSaved();
  showToast(t("toast.saved"));
}

export function removeSaved(key: string) {
  const idx = appState.saved.findIndex((s) => pairKey(s) === key);
  if (idx < 0) return;
  const [removed] = appState.saved.splice(idx, 1);
  persistSaved();
  if (appState.saved.length < 2) appState.compareOpen = false;
  showToast(t("toast.removed"), () => {
    appState.saved.splice(Math.min(idx, appState.saved.length), 0, removed);
    persistSaved();
    showToast(t("toast.restored"));
  });
}

export function clearSaved() {
  if (!appState.saved.length) return;
  const backup = [...appState.saved];
  appState.saved = [];
  appState.compareOpen = false;
  persistSaved();
  showToast(t("toast.cleared"), () => {
    appState.saved = backup;
    persistSaved();
    showToast(t("toast.restored"));
  });
}

export function toggleSavedDrawer() {
  appState.savedOpen = !appState.savedOpen;
  if (appState.savedOpen) {
    appState.apiOpen = false;
  } else {
    appState.compareOpen = false;
  }
}

export function closeSaved() {
  appState.savedOpen = false;
  appState.compareOpen = false;
}

/* ---------- Compare window (saved pairs) ---------- */

export function openCompare() {
  if (appState.saved.length >= 2) appState.compareOpen = true;
}

export function closeCompare() {
  appState.compareOpen = false;
}

/* ---------- API settings (bottom-left dock) ---------- */

export function toggleApiSettings() {
  appState.apiOpen = !appState.apiOpen;
}

export function closeApiSettings() {
  appState.apiOpen = false;
}

/* ---------- Share links ---------- */

export function buildShareUrl(match?: Match | null): string {
  const slug = appState.locked?.slug ?? match?.tier_plan.display.slug;
  if (!slug) return location.href;
  const payload = {
    v: 1 as const,
    slug,
    role: appState.locked ? appState.role : ("accent" as const),
    scenario: appState.scenario,
    tone: appState.tone,
    contrast: appState.contrast,
    focus: appState.langFocus
  };
  return `${location.origin}${location.pathname}#s=${encodeState(payload)}`;
}

function applyShareFromHash() {
  if (!location.hash.startsWith("#s=")) return;
  const decoded = decodeState(location.hash.slice(3));
  const parsed = shareSchema.safeParse(decoded);
  if (!parsed.success) return;
  const p = parsed.data;
  const font = getFont(p.slug);
  if (!font) return;
  appState.role = p.role;
  appState.scenario = p.scenario;
  appState.tone = p.tone;
  appState.contrast = p.contrast;
  setLangFocus(p.focus);
  commitQuery(font.name);
}