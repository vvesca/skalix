import type { FontCard, Match, Scenario, ContrastPreset, Tone } from "$core/types";
import {
  buildTierPlan, buildCssImport, buildCssStacks, score as scorePair, reasons, pairNotes,
  passesFocusGates, passesTextItalicGate, contrastClass, findCurated, hydrateCuratedPlan,
  CURATED_OVERRIDE_SCORE, PERFECT_MIN, FAIR_MIN
} from "$core/index";
import { appState, commitQuery, toggleSave, isSaved, showToast } from "../stores/app.svelte";
import { localeState, tx } from "../stores/locale.svelte";
import { systemsToMarkdown } from "./save-markdown";
import { downloadMarkdown } from "./download-md";

/* ------------------------------------------------------------------ *
 * Criteria vocabulary — mirrors "Критерии для подбора шрифта пользователем".
 * Six categories, every line of the document is a control below.
 * ------------------------------------------------------------------ */

export type CritKind = "chips" | "multi" | "toggle" | "text";
export interface CritOption { v: string; ru: string; en: string }
export interface Criterion {
  id: string;
  kind: CritKind;
  ru: string;
  en: string;
  hint?: [string, string];
  opts?: CritOption[];
  w: number;
  /** Belongs to the stack builder, not to the font filter. */
  stack?: boolean;
}
export interface CritCategory { id: string; ru: string; en: string; items: Criterion[] }

const o = (v: string, ru: string, en: string): CritOption => ({ v, ru, en });
const ANY = o("any", "Любой", "Any");

export const CATEGORIES: CritCategory[] = [
  {
    id: "purpose",
    ru: "Назначение и функция",
    en: "Purpose & function",
    items: [
      { id: "purpose", kind: "chips", w: 3, ru: "Назначение", en: "Purpose", opts: [
        ANY, o("headings", "Заголовки", "Headings"), o("body", "Основной текст", "Body text"),
        o("display", "Акцидентный", "Display"), o("ui", "Интерфейс", "Interface")
      ] },
      { id: "family", kind: "multi", w: 4, ru: "Категория", en: "Category", opts: [
        o("SERIF", "Антиква", "Serif"), o("SANS_SERIF", "Гротеск", "Sans-serif"),
        o("MONOSPACE", "Моно", "Monospace"), o("DISPLAY", "Акциденция", "Display"),
        o("HANDWRITING", "Рукописный", "Handwriting")
      ] },
      { id: "style", kind: "chips", w: 2, ru: "Стиль", en: "Style", opts: [
        ANY, o("normal", "Normal", "Normal"), o("italic", "Italic / Oblique", "Italic / Oblique"),
        o("script", "Script", "Script")
      ] },
      { id: "class", kind: "multi", w: 2, ru: "Классификация", en: "Classification",
        hint: ["Оценка по PANOSE, тегам и имени семейства.", "Estimated from PANOSE, tags and family name."],
        opts: [
          o("humanist", "Humanist Sans", "Humanist Sans"), o("grotesque", "Grotesque", "Grotesque"),
          o("geometric", "Geometric", "Geometric"), o("transitional", "Transitional Serif", "Transitional Serif"),
          o("oldstyle", "Old Style", "Old Style"), o("didone", "Didone", "Didone"),
          o("slab", "Slab Serif", "Slab Serif"), o("mono", "Monospace", "Monospace"),
          o("decorative", "Decorative", "Decorative"), o("script", "Script", "Script")
        ] },
      { id: "stroke", kind: "chips", w: 3, ru: "Тип штриха", en: "Stroke type", opts: [
        ANY, o("sans", "Sans Serif", "Sans Serif"), o("serif", "Serif", "Serif"), o("slab", "Slab Serif", "Slab Serif")
      ] }
    ]
  },
  {
    id: "read",
    ru: "Читаемость и доступность",
    en: "Readability & accessibility",
    items: [
      { id: "xheight", kind: "chips", w: 3, ru: "x-height", en: "x-height",
        hint: ["Высота строчных: выше — лучше для мелкого текста.", "Lowercase height: higher reads better at small sizes."],
        opts: [ANY, o("low", "Низкий", "Low"), o("medium", "Средний", "Medium"), o("high", "Высокий", "High")] },
      { id: "contrast", kind: "chips", w: 3, ru: "Контраст штрихов", en: "Stroke contrast", opts: [
        ANY, o("low", "Низкий", "Low"), o("moderate", "Умеренный", "Moderate"), o("high", "Высокий", "High")
      ] },
      { id: "width", kind: "chips", w: 2, ru: "Ширина знаков", en: "Character width", opts: [
        ANY, o("narrow", "Узкий", "Narrow"), o("normal", "Нормальный", "Normal"), o("wide", "Широкий", "Wide")
      ] },
      { id: "aperture", kind: "chips", w: 2, ru: "Апертура", en: "Aperture",
        hint: ["Открытая апертура читается лучше.", "An open aperture reads better."],
        opts: [ANY, o("open", "Открытая", "Open"), o("closed", "Закрытая", "Closed")] },
      { id: "weight", kind: "chips", w: 2, ru: "Вес в наличии", en: "Available weight", opts: [
        ANY, o("300", "Light 300", "Light 300"), o("400", "Regular 400", "Regular 400"),
        o("500", "Medium 500", "Medium 500"), o("700", "Bold 700", "Bold 700")
      ] },
      { id: "serifs", kind: "chips", w: 2, ru: "Наличие засечек", en: "Serifs", opts: [
        ANY, o("yes", "С засечками", "With serifs"), o("no", "Без засечек", "Without serifs")
      ] }
    ]
  },
  {
    id: "tech",
    ru: "Техническая гибкость",
    en: "Technical flexibility",
    items: [
      { id: "variants", kind: "multi", w: 2, ru: "Начертания", en: "Variants", opts: [
        o("italic", "Курсив", "Italic"), o("range", "5+ весов (100–900)", "5+ weights (100–900)")
      ] },
      { id: "axes", kind: "multi", w: 3, ru: "Вариативные оси", en: "Variable axes",
        hint: ["Оси выводятся из вариативности и родственных семейств.", "Axes are derived from variability and sibling families."],
        opts: [o("wght", "wght", "wght"), o("wdth", "wdth", "wdth"), o("opsz", "opsz", "opsz"),
               o("slnt", "slnt", "slnt"), o("ital", "ital", "ital")] },
      { id: "subsets", kind: "multi", w: 4, ru: "Языки / алфавиты", en: "Languages / subsets", opts: [
        o("latin", "Latin", "Latin"), o("cyrillic", "Cyrillic", "Cyrillic"),
        o("latin-ext", "Latin Extended", "Latin Extended"), o("cyrillic-ext", "Cyrillic Extended", "Cyrillic Extended")
      ] },
      { id: "alternates", kind: "multi", w: 1, ru: "Alternate glyphs", en: "Alternate glyphs", opts: [
        o("liga", "Лигатуры", "Ligatures"), o("tnum", "Табличные цифры", "Tabular figures")
      ] },
      { id: "widths", kind: "chips", w: 2, ru: "Несколько ширин", en: "Multiple widths", opts: [
        ANY, o("multiple", "Есть в каталоге", "Available"), o("single", "Одна ширина", "Single width")
      ] },
      { id: "optical", kind: "chips", w: 2, ru: "Оптические размеры", en: "Optical sizes", opts: [
        ANY, o("yes", "Есть", "Yes"), o("no", "Нет", "No")
      ] }
    ]
  },
  {
    id: "mood",
    ru: "Характер и настроение",
    en: "Character & mood",
    items: [
      { id: "mood", kind: "multi", w: 3, ru: "Настроение / эмоция", en: "Mood / emotion", opts: [
        o("neutral", "Нейтральное", "Neutral"), o("business", "Деловое", "Business"),
        o("friendly", "Дружелюбное", "Friendly"), o("strict", "Строгое", "Strict"),
        o("expressive", "Экспрессивное", "Expressive"), o("historic", "Историческое", "Historic")
      ] },
      { id: "tags", kind: "text", w: 2, ru: "Дизайн-теги", en: "Design tags",
        hint: ["Например: humanist, editorial, ui, condensed.", "For example: humanist, editorial, ui, condensed."] },
      { id: "era", kind: "chips", w: 2, ru: "Современность", en: "Era", opts: [
        ANY, o("vintage", "Винтажный", "Vintage"), o("modern", "Современный", "Modern"),
        o("timeless", "Вне времени", "Timeless")
      ] },
      { id: "accentness", kind: "chips", w: 3, ru: "Акцидентность", en: "Accent level", opts: [
        ANY, o("workhorse", "Рабочая лошадка", "Workhorse"), o("noticeable", "Заметный", "Noticeable")
      ] }
    ]
  },
  {
    id: "pair",
    ru: "Совместимость в стеке",
    en: "Stack compatibility",
    items: [
      { id: "role", kind: "chips", w: 0, stack: true, ru: "Роль в паре", en: "Role in the pair", opts: [
        o("accent", "Заголовочный / акцентный", "Heading / accent"), o("text", "Основной / вспомогательный", "Body / support")
      ] },
      { id: "pairContrast", kind: "chips", w: 0, stack: true, ru: "Контраст с парным", en: "Contrast with the partner", opts: [
        ANY, o("calm", "Спокойный", "Calm"), o("balanced", "Сбалансированный", "Balanced"),
        o("contrasty", "Контрастный", "Contrasty")
      ] },
      { id: "harmony", kind: "chips", w: 2, ru: "Гармония с парным", en: "Harmony with the partner",
        hint: ["Сравнение с зафиксированным в поиске шрифтом.", "Compared with the font locked in the search bar."],
        opts: [ANY, o("xheight", "Общий x-height", "Shared x-height"), o("rhythm", "Общий ритм", "Shared rhythm")] },
      { id: "scenario", kind: "chips", w: 0, stack: true, ru: "Сценарий стека", en: "Stack scenario", opts: [
        o("landing", "Лендинг", "Landing"), o("longread", "Лонгрид", "Longread"),
        o("dashboard", "Дашборд", "Dashboard"), o("poster", "Постер", "Poster")
      ] }
    ]
  },
  {
    id: "practice",
    ru: "Практические и контекстные",
    en: "Practical & contextual",
    items: [
      { id: "designer", kind: "text", w: 2, ru: "Дизайнер / foundry", en: "Designer / foundry" },
      { id: "license", kind: "chips", w: 3, ru: "Лицензия", en: "License", opts: [
        ANY, o("OFL-1.1", "OFL", "OFL"), o("Apache-2.0", "Apache", "Apache")
      ] },
      { id: "added", kind: "chips", w: 2, ru: "Дата добавления", en: "Date added", opts: [
        ANY, o("fresh", "2021+", "2021+"), o("recent", "2015–2020", "2015–2020"), o("classic", "до 2015", "before 2015")
      ] },
      { id: "popularity", kind: "chips", w: 3, ru: "Популярность", en: "Popularity", opts: [
        ANY, o("high", "Высокая", "High"), o("medium", "Средняя", "Medium"), o("low", "Нишевая", "Niche")
      ] },
      { id: "trending", kind: "toggle", w: 2, ru: "Тренд сейчас", en: "Trending now" },
      { id: "filesize", kind: "chips", w: 2, ru: "Размер файлов", en: "File size", opts: [
        ANY, o("light", "Лёгкий", "Light"), o("medium", "Средний", "Medium"), o("heavy", "Тяжёлый", "Heavy")
      ] }
    ]
  }
];

export type Values = Record<string, string | string[] | boolean>;

export function defaultValues(): Values {
  const v: Values = {};
  for (const cat of CATEGORIES) {
    for (const c of cat.items) {
      v[c.id] = c.kind === "multi" ? [] : c.kind === "toggle" ? false : c.kind === "text" ? "" : (c.opts?.[0]?.v ?? "any");
    }
  }
  return v;
}

export function activeCount(cat: CritCategory, v: Values): number {
  let n = 0;
  for (const c of cat.items) {
    const val = v[c.id];
    if (c.kind === "multi") n += (val as string[]).length ? 1 : 0;
    else if (c.kind === "toggle") n += val ? 1 : 0;
    else if (c.kind === "text") n += String(val).trim() ? 1 : 0;
    else if (!c.stack && val !== "any") n += 1;
  }
  return n;
}

/* ------------------------------------------------------------------ *
 * Derived traits. The catalogue is audited in CI; where a metric is not
 * audited yet we fall back to tags / name / category and mark it unknown.
 * ------------------------------------------------------------------ */

export interface Traits {
  cls: string[];
  stroke: "sans" | "serif" | "slab" | "unknown";
  xh: number;
  contrast: "low" | "moderate" | "high" | "unknown";
  width: "narrow" | "normal" | "wide";
  aperture: "open" | "closed" | "unknown";
  mood: string[];
  era: "vintage" | "modern" | "timeless";
  accentness: "workhorse" | "noticeable";
  axes: string[];
  subsets: string[];
  sizeKb: number | null;
  year: number | null;
  trending: boolean;
  multipleWidths: boolean;
  optical: boolean;
  audited: boolean;
}

/* Root names are needed for every pair of cards during a run — memoised so a
   full sweep is O(n) regex work instead of O(n²). */
const rootCache = new Map<string, string>();
function rootName(name: string): string {
  const hit = rootCache.get(name);
  if (hit !== undefined) return hit;
  const root = name
    .toLowerCase()
    .replace(/\b(condensed|narrow|wide|expanded|extra|semi|display|text|sc)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
  rootCache.set(name, root);
  return root;
}

export function traitsOf(f: FontCard, catalog: FontCard[]): Traits {
  const m = f.metrics;
  const pan = m.panose ?? [];
  const audited = pan.length >= 10 && pan.some((n) => n > 0);
  const tags = f.tags.map((t) => t.toLowerCase());
  const name = f.name.toLowerCase();
  const has = (...keys: string[]) => keys.some((k) => tags.includes(k) || name.includes(k));

  const stroke: Traits["stroke"] =
    has("slab") ? "slab" :
    f.category === "SERIF" ? "serif" :
    f.category === "SANS_SERIF" || f.category === "MONOSPACE" ? "sans" :
    has("serif") ? "serif" : "unknown";

  const cls = new Set<string>();
  if (has("humanist")) cls.add("humanist");
  if (has("grotesque", "neo-grotesque")) cls.add("grotesque");
  if (has("geometric")) cls.add("geometric");
  if (has("transitional")) cls.add("transitional");
  if (has("old-style", "oldstyle", "garalde")) cls.add("oldstyle");
  if (has("didone", "modern-serif")) cls.add("didone");
  if (has("slab")) cls.add("slab");
  if (f.category === "MONOSPACE") cls.add("mono");
  if (f.category === "DISPLAY") cls.add("decorative");
  if (f.category === "HANDWRITING") cls.add("script");
  if (audited && !cls.size) {
    if (pan[1] === 11 || pan[1] === 13) cls.add("grotesque");
    if (pan[1] === 12 || pan[1] === 14) cls.add("humanist");
    if (pan[1] === 15) cls.add("geometric");
    if (pan[1] >= 2 && pan[1] <= 10) cls.add(pan[4] >= 7 ? "didone" : "transitional");
  }

  const xh = m.upm > 0 ? m.xhCyrl / m.upm : 0.5;

  const contrast: Traits["contrast"] = audited && pan[4] > 0
    ? (pan[4] <= 3 ? "low" : pan[4] <= 6 ? "moderate" : "high")
    : (has("didone", "high-contrast") ? "high" : has("slab", "mono") ? "low" : "unknown");

  const width: Traits["width"] =
    f.flags.condensed || has("condensed", "narrow") || m.widthClass <= 4 ? "narrow" :
    has("expanded", "wide") || m.widthClass >= 6 ? "wide" : "normal";

  const aperture: Traits["aperture"] = audited
    ? (pan[1] === 11 || pan[1] === 12 || pan[7] === 2 ? "open" : "closed")
    : (has("humanist", "ui") || (stroke === "sans" && xh >= 0.52) ? "open" : "unknown");

  const mood = new Set<string>();
  if (f.tone.includes("strict")) mood.add("strict");
  if (f.tone.includes("friendly")) mood.add("friendly");
  if (f.tone.includes("premium")) mood.add("business");
  if (f.tone.includes("technical") || f.category === "MONOSPACE") mood.add("strict");
  if (has("neutral", "ui") || (f.category === "SANS_SERIF" && !has("display"))) mood.add("neutral");
  if (f.category === "DISPLAY" || f.category === "HANDWRITING" || has("high-contrast", "editorial")) mood.add("expressive");
  if (f.category === "HANDWRITING" || has("rounded")) mood.add("friendly");
  if (cls.has("oldstyle") || cls.has("didone") || has("editorial")) mood.add("historic");
  if (f.category === "SERIF" && f.tone.includes("premium")) mood.add("business");
  if (!mood.size) mood.add("neutral");

  const era: Traits["era"] =
    cls.has("oldstyle") || cls.has("didone") || cls.has("slab") || has("vintage") ? "vintage" :
    cls.has("transitional") || cls.has("humanist") ? "timeless" :
    f.variable || cls.has("geometric") || cls.has("grotesque") ? "modern" : "timeless";

  const accentness: Traits["accentness"] =
    f.category === "DISPLAY" || f.category === "HANDWRITING" || f.flags.capsOnly || contrast === "high"
      ? "noticeable" : "workhorse";

  const root = rootName(f.name);
  const siblings = catalog.filter((c) => c.slug !== f.slug && rootName(c.name) === root);
  const multipleWidths = siblings.some((c) => /condensed|narrow|wide|expanded/i.test(c.name)) || width !== "normal";
  const optical = siblings.some((c) => /display|text/i.test(c.name)) || /flex/i.test(name);

  const axes: string[] = [];
  if (f.variable) {
    axes.push("wght");
    if (multipleWidths) axes.push("wdth");
    if (optical) axes.push("opsz");
    if (f.italic) { axes.push("ital"); axes.push("slnt"); }
  }

  const subsets: string[] = [];
  if (f.coverage.latin_core >= 0.999) subsets.push("latin");
  if (f.coverage.ru_core >= 0.999) subsets.push("cyrillic");
  if (f.coverage.latin_extended >= 0.9) subsets.push("latin-ext");
  if (f.coverage.extended >= 0.9) subsets.push("cyrillic-ext");
  for (const k of Object.keys(f.unicodeRanges ?? {})) if (!subsets.includes(k)) subsets.push(k);

  const sizes = (f as unknown as { sizes?: Record<string, Record<string, number>> }).sizes;
  let sizeKb: number | null = null;
  if (sizes) {
    let bytes = 0;
    for (const set of Object.values(sizes)) for (const b of Object.values(set)) bytes += b;
    sizeKb = Math.round(bytes / 1024);
  }

  const year = f.dateAdded ? Number(f.dateAdded.slice(0, 4)) : null;
  const pop = f.popularity ?? 0.5;
  const trending = pop >= 0.6 && (f.variable || (year !== null && year >= 2019));

  return {
    cls: [...cls], stroke, xh, contrast, width, aperture,
    mood: [...mood], era, accentness, axes, subsets, sizeKb, year,
    trending, multipleWidths, optical, audited
  };
}

/* ------------------------------------------------------------------ *
 * Matching
 * ------------------------------------------------------------------ */

export interface PickResult { font: FontCard; traits: Traits; score: number; notes: string[] }

const str = (v: Values, id: string) => String(v[id] ?? "any");
const arr = (v: Values, id: string) => (v[id] as string[]) ?? [];

function evaluate(f: FontCard, v: Values, catalog: FontCard[]): PickResult | null {
  const tr = traitsOf(f, catalog);
  let sum = 0;
  let weight = 0;
  const notes: string[] = [];
  const add = (w: number, ok: number, note?: string) => {
    if (w <= 0) return;
    sum += w * ok;
    weight += w;
    if (ok >= 0.99 && note) notes.push(note);
  };

  /* --- hard gates --- */
  const fam = arr(v, "family");
  if (fam.length && !fam.includes(f.category)) return null;
  const stroke = str(v, "stroke");
  if (stroke !== "any" && tr.stroke !== stroke) return null;
  const style = str(v, "style");
  if (style === "italic" && !f.italic) return null;
  if (style === "script" && f.category !== "HANDWRITING") return null;
  if (style === "normal" && f.category === "HANDWRITING") return null;
  const subs = arr(v, "subsets");
  if (subs.length && !subs.every((s) => tr.subsets.includes(s))) return null;
  const lic = str(v, "license");
  if (lic !== "any" && (f.license ?? "") !== lic) return null;
  const designer = String(v.designer ?? "").trim().toLowerCase();
  if (designer && !(f.designer ?? "").toLowerCase().includes(designer)) return null;
  const variants = arr(v, "variants");
  if (variants.includes("italic") && !f.italic) return null;
  if (variants.includes("range") && f.weights.length < 5) return null;
  const alts = arr(v, "alternates");
  if (alts.includes("liga") && !f.quality.ligatures) return null;
  if (alts.includes("tnum") && !f.metrics.tnum) return null;
  const axes = arr(v, "axes");
  if (axes.length && !axes.every((a) => tr.axes.includes(a))) return null;
  const wt = str(v, "weight");
  if (wt !== "any" && !f.weights.includes(Number(wt))) return null;
  const serifs = str(v, "serifs");
  if (serifs === "yes" && tr.stroke === "sans") return null;
  if (serifs === "no" && (tr.stroke === "serif" || tr.stroke === "slab")) return null;
  const added = str(v, "added");
  if (added !== "any") {
    if (tr.year === null) return null;
    if (added === "fresh" && tr.year < 2021) return null;
    if (added === "recent" && (tr.year < 2015 || tr.year > 2020)) return null;
    if (added === "classic" && tr.year >= 2015) return null;
  }
  const fs = str(v, "filesize");
  if (fs !== "any") {
    if (tr.sizeKb === null) return null;
    if (fs === "light" && tr.sizeKb > 60) return null;
    if (fs === "medium" && (tr.sizeKb <= 60 || tr.sizeKb > 160)) return null;
    if (fs === "heavy" && tr.sizeKb <= 160) return null;
  }
  if (v.trending && !tr.trending) return null;
  const widths = str(v, "widths");
  if (widths === "multiple" && !tr.multipleWidths) return null;
  if (widths === "single" && tr.multipleWidths) return null;
  const optical = str(v, "optical");
  if (optical === "yes" && !tr.optical) return null;
  if (optical === "no" && tr.optical) return null;

  /* --- graded preferences --- */
  const purpose = str(v, "purpose");
  if (purpose !== "any") {
    const ok =
      purpose === "headings" ? (tr.accentness === "noticeable" || f.weights.includes(700) ? 1 : 0.35) :
      purpose === "body" ? (tr.accentness === "workhorse" && tr.xh >= 0.48 && f.weights.includes(400) ? 1 : 0.25) :
      purpose === "display" ? (f.category === "DISPLAY" || f.category === "HANDWRITING" ? 1 : 0.2) :
      (f.tags.includes("ui") || (f.category === "SANS_SERIF" && tr.mood.includes("neutral")) ? 1 : 0.4);
    add(3, ok, tx("Подходит по назначению", "Fits the purpose"));
  }
  const cls = arr(v, "class");
  if (cls.length) add(2, cls.some((c) => tr.cls.includes(c)) ? 1 : 0.15, tx("Совпала классификация", "Classification matches"));
  const xh = str(v, "xheight");
  if (xh !== "any") {
    const ok = xh === "high" ? (tr.xh >= 0.52 ? 1 : 0.3) : xh === "medium" ? (tr.xh >= 0.48 && tr.xh < 0.52 ? 1 : 0.4) : (tr.xh < 0.48 ? 1 : 0.35);
    add(3, ok, tx("Подходящий x-height", "Suitable x-height"));
  }
  const con = str(v, "contrast");
  if (con !== "any") add(3, tr.contrast === con ? 1 : tr.contrast === "unknown" ? 0.5 : 0.2, tx("Контраст штрихов как нужно", "Stroke contrast as requested"));
  const wid = str(v, "width");
  if (wid !== "any") add(2, tr.width === wid ? 1 : 0.2, tx("Ширина как нужно", "Width as requested"));
  const ap = str(v, "aperture");
  if (ap !== "any") add(2, tr.aperture === ap ? 1 : tr.aperture === "unknown" ? 0.5 : 0.25);
  const moods = arr(v, "mood");
  if (moods.length) add(3, moods.filter((m) => tr.mood.includes(m)).length / moods.length, tx("Совпало настроение", "Mood matches"));
  const tagQuery = String(v.tags ?? "").trim().toLowerCase();
  if (tagQuery) {
    const hay = `${f.tags.join(" ")} ${f.name} ${f.designer ?? ""}`.toLowerCase();
    add(2, tagQuery.split(/[\s,]+/).filter(Boolean).some((q) => hay.includes(q)) ? 1 : 0.1);
  }
  const era = str(v, "era");
  if (era !== "any") add(2, tr.era === era ? 1 : 0.3);
  const acc = str(v, "accentness");
  if (acc !== "any") add(3, tr.accentness === acc ? 1 : 0.2, tx("Акцидентность как нужно", "Accent level as requested"));
  const pop = str(v, "popularity");
  if (pop !== "any") {
    const p = f.popularity ?? 0.5;
    const ok = pop === "high" ? (p >= 0.7 ? 1 : 0.3) : pop === "medium" ? (p >= 0.35 && p < 0.7 ? 1 : 0.4) : (p < 0.35 ? 1 : 0.35);
    add(3, ok, tx("Проверенность как нужно", "Popularity as requested"));
  }
  const harmony = str(v, "harmony");
  const ref = appState.locked;
  if (harmony !== "any" && ref && ref.slug !== f.slug) {
    const refTr = traitsOf(ref, catalog);
    const ok = harmony === "xheight"
      ? Math.max(0, 1 - Math.abs(tr.xh - refTr.xh) / 0.08)
      : Math.max(0, 1 - Math.abs(f.metrics.rhythm - ref.metrics.rhythm) / 0.12);
    add(2, ok, tx("Гармонирует с парным", "Harmonises with the partner"));
  }

  /* Base quality keeps the ranking sane when nothing is selected. */
  const base = 0.45 * (f.popularity ?? 0.5) + 0.3 * f.quality.cyrQuality + 0.25 * f.quality.latnQuality;
  const total = weight > 0 ? (sum / weight) * 0.82 + base * 0.18 : base;
  return { font: f, traits: tr, score: Math.round(total * 100), notes: notes.slice(0, 4) };
}

/* ------------------------------------------------------------------ *
 * Picker state
 * ------------------------------------------------------------------ */

export interface Origin { x: number; y: number; w: number; h: number }

export const picker = $state<{
  open: boolean;
  origin: Origin | null;
  values: Values;
  openCat: string | null;
  searched: boolean;
  running: boolean;
  /** EVERY match, best first. The window shows the top one plus the next 8. */
  candidates: PickResult[];
  result: PickResult | null;
  total: number;
  showAll: boolean;
}>({
  open: false,
  origin: null,
  values: defaultValues(),
  openCat: CATEGORIES[0].id,
  searched: false,
  running: false,
  candidates: [],
  result: null,
  total: 0,
  showAll: false
});

export function openPicker(origin: Origin | null = null) {
  picker.origin = origin;
  picker.open = true;
  appState.savedOpen = false;
  appState.compareOpen = false;
  appState.apiOpen = false;
}

export function closePicker() {
  picker.open = false;
}

export function toggleCategory(id: string) {
  picker.openCat = picker.openCat === id ? null : id;
}

export function toggleShowAll() {
  picker.showAll = !picker.showAll;
}

export function resetCriteria() {
  picker.values = defaultValues();
  picker.searched = false;
  picker.result = null;
  picker.candidates = [];
  picker.total = 0;
  picker.showAll = false;
}

export function runPick() {
  if (appState.catalogStatus !== "ready") {
    picker.running = false;
    return;
  }
  picker.running = true;
  const v = picker.values;
  const catalog = appState.catalog;
  const out: PickResult[] = [];
  for (const f of catalog) {
    const r = evaluate(f, v, catalog);
    if (r) out.push(r);
  }
  out.sort((a, b) => b.score - a.score || (b.font.popularity ?? 0) - (a.font.popularity ?? 0) || a.font.name.localeCompare(b.font.name));
  picker.total = out.length;
  picker.candidates = out;
  picker.result = out[0] ?? null;
  picker.searched = true;
  picker.showAll = false;
  picker.running = false;
}

export function chooseCandidate(slug: string) {
  const found = picker.candidates.find((c) => c.font.slug === slug);
  if (found) picker.result = found;
}

/* ------------------------------------------------------------------ *
 * Stack for the picked font — same engine as the results screen.
 * ------------------------------------------------------------------ */

export function stackSettings() {
  const v = picker.values;
  const pc = str(v, "pairContrast");
  return {
    role: (str(v, "role") === "text" ? "text" : "accent") as "accent" | "text",
    scenario: str(v, "scenario") as Scenario,
    contrast: (pc === "any" ? "balanced" : pc) as ContrastPreset,
    tone: appState.tone as Tone
  };
}

export function bestStackFor(font: FontCard): Match | null {
  const s = stackSettings();
  const focus = appState.langFocus;
  if (!passesFocusGates(font, focus)) return null;
  let best: Match | null = null;
  for (const cand of appState.catalog) {
    if (cand.slug === font.slug) continue;
    const [accent, body] = s.role === "accent" ? [font, cand] : [cand, font];
    if (!passesFocusGates(accent, focus) || !passesFocusGates(body, focus)) continue;
    if (!passesTextItalicGate(body, focus, s.scenario)) continue;
    const cc = contrastClass(accent, body);
    if (s.contrast === "contrasty" && cc < 0.8) continue;
    if (s.contrast === "calm" && cc > 0.9) continue;
    let plan = buildTierPlan(accent, body, s.scenario);
    if (!plan) continue;
    let curated = false;
    let adaptation = false;
    const entry = findCurated(appState.curated, accent.slug, body.slug);
    if (entry) {
      const hyd = hydrateCuratedPlan(entry, accent, body);
      if (hyd) { plan = hyd.plan; curated = true; adaptation = hyd.adapted; }
    }
    let sc = scorePair(accent, body, plan, {
      scenario: s.scenario, tone: s.tone, contrast: s.contrast, langFocus: focus, fullCoverage: appState.fullCoverage
    }, s.role);
    if (curated) sc = Math.max(sc, CURATED_OVERRIDE_SCORE);
    sc = Math.round(sc);
    if (sc < FAIR_MIN || (best && sc <= best.score)) continue;
    const notes = pairNotes(accent, body, focus);
    best = {
      rank: 1,
      font: body.name,
      slug: body.slug,
      score: sc,
      tier: sc >= PERFECT_MIN ? "perfect" : "fair",
      label_ru: sc >= PERFECT_MIN ? "Идеально" : "Средне",
      label_en: sc >= PERFECT_MIN ? "Perfect" : "Fair",
      curated,
      adaptation,
      reasons_ru: reasons(plan, "ru", focus, notes),
      reasons_en: reasons(plan, "en", focus, notes),
      coverage: body.coverage,
      quality: body.quality,
      tier_plan: plan,
      css: { import: buildCssImport(accent, body, plan), ...buildCssStacks(accent, body, plan) }
    };
  }
  return best;
}

/** "Подобрать стек шрифту" — hand the font over to the results screen. */
export function openStackFor(font: FontCard) {
  const s = stackSettings();
  appState.role = s.role;
  appState.scenario = s.scenario;
  appState.contrast = s.contrast;
  closePicker();
  commitQuery(font.name);
}

export function savePicked(font: FontCard) {
  const stack = bestStackFor(font);
  if (!stack) {
    showToast(tx("Стек не собран — смягчите фильтры", "No stack found — relax the filters"));
    return;
  }
  if (isSaved(stack)) {
    showToast(tx("Уже в сохранённых", "Already saved"));
    return;
  }
  toggleSave(stack);
}

function criteriaSummary(): string {
  const lines: string[] = [];
  const v = picker.values;
  for (const cat of CATEGORIES) {
    for (const c of cat.items) {
      const val = v[c.id];
      const label = localeState.current === "ru" ? c.ru : c.en;
      if (c.kind === "multi") {
        const list = val as string[];
        if (!list.length) continue;
        const names = list.map((x) => {
          const opt = c.opts?.find((z) => z.v === x);
          return opt ? (localeState.current === "ru" ? opt.ru : opt.en) : x;
        });
        lines.push(`- ${label}: ${names.join(", ")}`);
      } else if (c.kind === "toggle") {
        if (val) lines.push(`- ${label}: ${tx("да", "yes")}`);
      } else if (c.kind === "text") {
        if (String(val).trim()) lines.push(`- ${label}: ${String(val).trim()}`);
      } else if (val !== "any") {
        const opt = c.opts?.find((z) => z.v === val);
        lines.push(`- ${label}: ${opt ? (localeState.current === "ru" ? opt.ru : opt.en) : val}`);
      }
    }
  }
  return lines.length ? lines.join("\n") : tx("- Без фильтров", "- No filters");
}

export function downloadPicked(font: FontCard) {
  const stack = bestStackFor(font);
  const head = [
    `# ${font.name}`,
    "",
    `${tx("Подобрано по критериям", "Matched by criteria")} · ${new Date().toISOString().slice(0, 10)}`,
    "",
    `## ${tx("Критерии", "Criteria")}`,
    criteriaSummary(),
    ""
  ].join("\n");
  const body = stack
    ? systemsToMarkdown([stack], localeState.current)
    : tx("_Стек не собран: смягчите критерии совместимости._", "_No stack built: relax the compatibility criteria._");
  downloadMarkdown(`${head}\n${body}`, `skalix-${font.slug}`);
  showToast(tx("Markdown скачан", "Markdown downloaded"));
}