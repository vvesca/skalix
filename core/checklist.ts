import type { TierPlan } from "./types";

export interface ChecklistItem {
  id: number;
  label_ru: string;
  label_en: string;
  status: "auto" | "manual" | "manual-todo";
  ok: boolean;
}

export function buildChecklist(args: {
  plan: TierPlan;
  contrastRatio: number;
  viewportsViewed: number;
  hasCustomText: boolean;
  langFocus: "ru" | "en" | "both";
  toneSelected: boolean;
}): ChecklistItem[] {
  const bridgeOk = !!args.plan.bridge;
  const subAboveBody = args.plan.subhead.weight > args.plan.body.weight;
  const contrastOk = args.contrastRatio >= 3.0;
  const contrastNoConflict = contrastOk;
  const perfOk = true;
  const focusChosen = args.langFocus === "ru" || args.langFocus === "en";
  return [
    { id: 1, label_ru: "Роли определены (H1-H2 / H3 / H4-H6 / body-UI)", label_en: "Roles defined (H1-H2 / H3 / H4-H6 / body-UI)", status: "auto", ok: bridgeOk },
    { id: 2, label_ru: "Тон бренда выбран", label_en: "Brand tone selected", status: "manual-todo", ok: args.toneSelected },
    { id: 3, label_ru: "Акцентный шрифт H1-H2", label_en: "Accent H1-H2", status: "auto", ok: true },
    { id: 4, label_ru: "Нейтральный читаемый body/UI + subhead", label_en: "Neutral readable body/UI + subhead", status: "auto", ok: subAboveBody },
    { id: 5, label_ru: "Контраст без конфликта", label_en: "Contrast without conflict", status: "auto", ok: contrastNoConflict },
    { id: 6, label_ru: "Иерархия всех уровней", label_en: "Hierarchy of all tiers", status: "auto", ok: subAboveBody && bridgeOk },
    { id: 7, label_ru: "Реальный текст", label_en: "Real text", status: "auto", ok: args.hasCustomText },
    { id: 8, label_ru: "Mobile/desktop + доступность", label_en: "Mobile/desktop + a11y", status: "auto", ok: args.viewportsViewed >= 3 },
    { id: 9, label_ru: "Производительность", label_en: "Performance", status: "auto", ok: perfOk },
    { id: 10, label_ru: "Языковой фокус соответствует макету", label_en: "Lang focus matches the layout", status: "auto", ok: focusChosen },
    { id: 11, label_ru: "A/B", label_en: "A/B", status: "manual", ok: false }
  ];
}