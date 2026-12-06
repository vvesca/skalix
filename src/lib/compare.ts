import type { FontCard, Match } from "$core/types";

export type CompareStatus = "ok" | "mid" | "warn" | "na";

export interface CompareCell {
  status: CompareStatus;
  value: string;
}

export interface CompareRow {
  id: string;
  label: string;
  cells: CompareCell[];
}

export interface CompareGroup {
  id: string;
  title: string;
  rows: CompareRow[];
}

export interface XHeightResult {
  /** Real rendered x-height in px at 100px font size (Canvas measureText). */
  a: number;
  b: number;
  /** Divergence in percent: |a − b| / max(a, b) × 100. */
  diff: number;
}

export interface CompareInput {
  match: Match;
  accent: FontCard | null;
  body: FontCard | null;
  /** Measured in-browser line-width divergence on real words (0..1), null while pending. */
  widthDiff: number | null;
  /** Measured in-browser x-height comparison, null while pending. */
  xHeight: XHeightResult | null;
}

type L = "ru" | "en";

const pick = (l: L, ru: string, en: string) => (l === "ru" ? ru : en);

/* ---------- 1. Shared skeleton / roots ---------- */

function skeletonOf(f: FontCard): { id: string; ru: string; en: string } {
  const t = f.tags;
  if (f.category === "HANDWRITING" || t.includes("humanist"))
    return { id: "pen", ru: "Перо (гуманистический)", en: "Pen (humanist)" };
  if (f.category === "SERIF" && (t.includes("transitional") || t.includes("text") || t.includes("old-style")))
    return { id: "pen", ru: "Перо (антиква)", en: "Pen (serif)" };
  if (t.includes("didone") || t.includes("high-contrast"))
    return { id: "rational", ru: "Рациональный (дидон)", en: "Rational (didone)" };
  if (t.includes("geometric"))
    return { id: "geometric", ru: "Циркуль (геометрический)", en: "Compass (geometric)" };
  if (f.category === "MONOSPACE")
    return { id: "mono", ru: "Технический (моно)", en: "Technical (mono)" };
  if (t.includes("grotesque"))
    return { id: "grotesque", ru: "Гротеск", en: "Grotesque" };
  if (f.category === "DISPLAY")
    return { id: "display", ru: "Акциденция", en: "Display" };
  if (f.category === "SERIF")
    return { id: "pen", ru: "Перо (антиква)", en: "Pen (serif)" };
  return { id: "grotesque", ru: "Гротеск", en: "Grotesque" };
}

function eraOf(f: FontCard): { id: string; ru: string; en: string } {
  const t = f.tags;
  if (t.includes("didone") || t.includes("high-contrast"))
    return { id: "classicism", ru: "Классицизм (≈1800)", en: "Classicism (≈1800)" };
  if (t.includes("transitional"))
    return { id: "transitional", ru: "Переходная антиква (XVIII в.)", en: "Transitional (18th c.)" };
  if (t.includes("geometric"))
    return { id: "bauhaus", ru: "Модернизм 1920-х", en: "1920s modernism" };
  if (t.includes("humanist") || f.category === "HANDWRITING")
    return { id: "humanist", ru: "Гуманистическая традиция", en: "Humanist tradition" };
  if (f.category === "MONOSPACE")
    return { id: "digital", ru: "Цифровая эпоха", en: "Digital era" };
  if (t.includes("grotesque"))
    return { id: "grotesque", ru: "Гротеск XIX–XX вв.", en: "19–20th c. grotesque" };
  if (f.category === "DISPLAY")
    return { id: "poster", ru: "Акциденция XIX в.", en: "19th c. display" };
  if (f.category === "SERIF")
    return { id: "transitional", ru: "Переходная антиква (XVIII в.)", en: "Transitional (18th c.)" };
  return { id: "grotesque", ru: "Гротеск XIX–XX вв.", en: "19–20th c. grotesque" };
}

/* ---------- 2. Superfamily ---------- */

const GENERIC_WORDS = new Set([
  "sans", "serif", "slab", "mono", "monospace", "grotesk", "grotesque",
  "text", "display", "condensed", "expanded", "rounded", "sc", "neue",
  "pro", "cyrillic", "latin", "variable"
]);

function familyRoot(f: FontCard): string {
  return f.name
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((w) => w && !GENERIC_WORDS.has(w) && !/^\d+$/.test(w))
    .join(" ");
}

/* ---------- Builder ---------- */

const NA = (l: L): CompareCell => ({ status: "na", value: pick(l, "Нет данных", "No data") });

export function buildComparison(inputs: CompareInput[], l: L): CompareGroup[] {
  const cell = (fn: (inp: CompareInput) => CompareCell): CompareCell[] =>
    inputs.map((inp) => (inp.accent && inp.body ? fn(inp) : NA(l)));

  const skeleton = cell(({ accent, body }) => {
    const a = skeletonOf(accent!);
    const b = skeletonOf(body!);
    const value = `${pick(l, a.ru, a.en)} × ${pick(l, b.ru, b.en)}`;
    if (a.id === b.id) return { status: "ok", value };
    const near =
      (a.id === "pen" && b.id === "grotesque") ||
      (a.id === "grotesque" && b.id === "pen") ||
      (a.id === "geometric" && b.id === "rational") ||
      (a.id === "rational" && b.id === "geometric");
    return { status: near ? "mid" : "warn", value };
  });

  const era = cell(({ accent, body }) => {
    const a = eraOf(accent!);
    const b = eraOf(body!);
    const value = `${pick(l, a.ru, a.en)} × ${pick(l, b.ru, b.en)}`;
    if (a.id === b.id) return { status: "ok", value };
    const near =
      (a.id === "humanist" && b.id === "transitional") ||
      (a.id === "transitional" && b.id === "humanist") ||
      (a.id === "grotesque" && b.id === "bauhaus") ||
      (a.id === "bauhaus" && b.id === "grotesque");
    return { status: near ? "mid" : "warn", value };
  });

  const superfamily = cell(({ accent, body }) => {
    const ra = familyRoot(accent!);
    const rb = familyRoot(body!);
    if (ra && ra === rb)
      return { status: "ok", value: pick(l, `Да · ${ra}`, `Yes · ${ra}`) };
    return { status: "na", value: pick(l, "Нет", "No") };
  });

  // Weight per role uses the tier plan only — works even without full cards.
  const strokeWeight: CompareCell[] = inputs.map(({ match }) => {
    const dw = match.tier_plan.display.weight;
    const bw = match.tier_plan.body.weight;
    const delta = dw - bw;
    const value = `${dw} / ${bw}`;
    if (delta >= 200) return { status: "ok", value };
    if (delta < 0)
      return { status: "warn", value: `${value} · ${pick(l, "текст тяжелее", "text heavier")}` };
    return { status: "mid", value: `${value} · ${pick(l, "близкие веса", "close weights")}` };
  });

  const width = cell(({ accent, body }) => {
    const wa = accent!.metrics.widthClass;
    const wb = body!.metrics.widthClass;
    const d = Math.abs(wa - wb);
    const value = `${wa} × ${wb}`;
    if (d === 0) return { status: "ok", value };
    if (d === 1) return { status: "mid", value };
    return { status: "warn", value: `${value} · ${pick(l, "сильное расхождение", "strong mismatch")}` };
  });

  // Δx-height: measured in the browser via Canvas (actualBoundingBoxAscent of "x"
  // at 100px). Green < 5%, yellow 5–10%, red > 10% — per the metric spec.
  const xHeight: CompareCell[] = inputs.map((inp) => {
    const xh = inp.xHeight;
    if (!xh) return { status: "na", value: pick(l, "Измеряем…", "Measuring…") };
    const value = `Δ ${xh.diff.toFixed(1)}% (${Math.round(xh.a)}px / ${Math.round(xh.b)}px)`;
    if (xh.diff < 5) return { status: "ok", value };
    if (xh.diff <= 10) return { status: "mid", value };
    return { status: "warn", value };
  });

  const roleClarity = cell(({ match, accent, body }) => {
    const b = body!;
    const a = accent!;
    const bodyIsText =
      b.weights.includes(400) && !b.flags.capsOnly &&
      b.category !== "DISPLAY" && b.category !== "HANDWRITING";
    const distinct = a.category !== b.category;
    const subOk = match.tier_plan.subhead.weight > match.tier_plan.body.weight;
    if (bodyIsText && distinct && subOk)
      return { status: "ok", value: pick(l, "Чёткие (display × text)", "Clear (display × text)") };
    if (bodyIsText && subOk)
      return { status: "mid", value: pick(l, "Размыты (одна категория)", "Blurred (same category)") };
    return { status: "warn", value: pick(l, "Конфликт ролей", "Role conflict") };
  });

  const tnum = cell(({ body }) =>
    body!.metrics.tnum
      ? { status: "ok", value: pick(l, "Есть (tnum)", "Yes (tnum)") }
      : { status: "warn", value: pick(l, "Нет", "No") }
  );

  const openType = cell(({ accent, body }) => {
    const lig = (accent!.quality.ligatures ? 1 : 0) + (body!.quality.ligatures ? 1 : 0);
    const kern =
      accent!.metrics.kernCyrl && accent!.metrics.kernLatn &&
      body!.metrics.kernCyrl && body!.metrics.kernLatn;
    const value = pick(
      l,
      `Лигатуры ${lig}/2 · кернинг ${kern ? "✓" : "—"}`,
      `Ligatures ${lig}/2 · kerning ${kern ? "✓" : "—"}`
    );
    if (lig === 2 && kern) return { status: "ok", value };
    if (lig > 0 || kern) return { status: "mid", value };
    return { status: "warn", value };
  });

  const kerning = cell(({ accent, body }) => {
    const kern =
      accent!.metrics.kernCyrl && accent!.metrics.kernLatn &&
      body!.metrics.kernCyrl && body!.metrics.kernLatn;
    const d = Math.abs(accent!.metrics.rhythm - body!.metrics.rhythm);
    const value = pick(
      l,
      `Кернинг ${kern ? "✓" : "—"} · Δритма ${d.toFixed(2)}`,
      `Kerning ${kern ? "✓" : "—"} · rhythm Δ${d.toFixed(2)}`
    );
    if (kern && d <= 0.03) return { status: "ok", value };
    if (kern) return { status: "mid", value };
    return { status: "warn", value };
  });

  const realWordDiff: CompareCell[] = inputs.map(({ widthDiff }) => {
    if (widthDiff === null)
      return { status: "na", value: pick(l, "Измеряем…", "Measuring…") };
    const pct = (widthDiff * 100).toFixed(1);
    const value = `Δ ${pct}%`;
    if (widthDiff <= 0.05) return { status: "ok", value };
    if (widthDiff <= 0.12) return { status: "mid", value };
    return { status: "warn", value };
  });

  return [
    {
      id: "roots",
      title: pick(l, "1 · Происхождение и структура", "1 · Roots & structure"),
      rows: [
        { id: "skeleton", label: pick(l, "Общий скелет", "Shared skeleton"), cells: skeleton },
        { id: "era", label: pick(l, "Историческое соответствие", "Era match"), cells: era }
      ]
    },
    {
      id: "superfamily",
      title: pick(l, "2 · Суперсемейство", "2 · Superfamily"),
      rows: [
        { id: "super", label: pick(l, "Одно суперсемейство", "Same superfamily"), cells: superfamily }
      ]
    },
    {
      id: "weight-width",
      title: pick(l, "3 · Вес и ширина в выбранных ролях", "3 · Weight & width per role"),
      rows: [
        { id: "stroke", label: pick(l, "Вес в роли (H1 / body)", "Stroke weight per role (H1 / body)"), cells: strokeWeight },
        { id: "width", label: pick(l, "Совместимость по ширине", "Width compatibility"), cells: width },
        { id: "xheight", label: pick(l, "Разница x-height (Δx)", "X-height difference (Δx)"), cells: xHeight }
      ]
    },
    {
      id: "roles-ot",
      title: pick(l, "4 · Роли и OpenType", "4 · Roles & OpenType"),
      rows: [
        { id: "clarity", label: pick(l, "Чёткость ролей", "Role clarity"), cells: roleClarity },
        { id: "tnum", label: pick(l, "Табличные цифры (body)", "Tabular figures (body)"), cells: tnum },
        { id: "ot", label: pick(l, "OpenType-возможности", "OpenType features"), cells: openType }
      ]
    },
    {
      id: "out-of-box",
      title: pick(l, "5 · Набор «из коробки»", "5 · Out-of-the-box typesetting"),
      rows: [
        { id: "kern", label: pick(l, "Кернинг и трекинг", "Default kerning & tracking"), cells: kerning },
        { id: "diff", label: pick(l, "Дифф на реальных словах", "Real-word diff"), cells: realWordDiff }
      ]
    }
  ];
}