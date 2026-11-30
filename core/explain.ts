import type { LangFocus, TierPlan } from "./types";

const SCEN_LABEL_RU: Record<string, string> = {
  landing: "Лендинг",
  longread: "Лонгрид",
  dashboard: "Дашборд",
  poster: "Постер"
};

export function reasons(
  plan: TierPlan,
  lang: "ru" | "en",
  focus: LangFocus,
  notes: { contrast: boolean; extended: boolean; quality: boolean }
): string[] {
  const ru: string[] = [];
  if (notes.contrast) ru.push("Сильный контраст пары (акцент × текст)");
  if (notes.extended) ru.push("Оба шрифта покрывают ё, ₽, №");
  if (focus === "ru") ru.push("RU-фокус: кириллица выверена, kern RU");
  else if (focus === "en") ru.push("EN-фокус: расширенная латиница");
  else if (notes.quality) ru.push("Сбалансированная кириллица и латиница");
  if (plan.bridge.alt) ru.push("H3: акцентный semibold или body bold");
  else if (plan.bridge.variant === "accent") ru.push("H3 набран акцентом semibold");
  else ru.push("H3 набран body bold");
  if (plan.subhead.snaps.length > 0) {
    const s = plan.subhead.snaps[0];
    ru.push(`Subhead: ${s.requested} → ${s.actual} (ближайший вес)`);
  }

  const en: string[] = [];
  if (notes.contrast) en.push("Strong pair contrast (accent × text)");
  if (notes.extended) en.push("Both cover ё, ₽, №");
  if (focus === "ru") en.push("RU focus: tuned Cyrillic, RU kerning");
  else if (focus === "en") en.push("EN focus: extended Latin");
  else if (notes.quality) en.push("Balanced Cyrillic & Latin");
  if (plan.bridge.alt) en.push("H3: accent semibold or body bold");
  else if (plan.bridge.variant === "accent") en.push("H3 set in accent semibold");
  else en.push("H3 set in body bold");
  if (plan.subhead.snaps.length > 0) {
    const s = plan.subhead.snaps[0];
    en.push(`Subhead: ${s.requested} → ${s.actual} (nearest weight)`);
  }
  return lang === "ru" ? ru : en;
}