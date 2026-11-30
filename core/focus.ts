import type { FontCard, LangFocus } from "./types";
import { FOCUS_GATES } from "./constants";

export function passesFocusGates(font: FontCard, focus: LangFocus): boolean {
  if (focus === "both") return true;
  const g = FOCUS_GATES[focus];
  if (focus === "ru") {
    if (font.quality.cyrQuality < (g as any).cyrQualityMin) return false;
    if (font.coverage.extended < (g as any).extendedMin) return false;
  } else if (focus === "en") {
    if (font.quality.latnQuality < (g as any).latnQualityMin) return false;
    if (font.coverage.latin_extended < (g as any).latinExtendedMin) return false;
  }
  return true;
}

export function passesTextItalicGate(font: FontCard, focus: LangFocus, scenario: string): boolean {
  if (scenario !== "longread") return true;
  if (focus === "en") return true;
  if (focus === "ru" || focus === "both") {
    return font.coverage.italic_ru >= 0.999;
  }
  return true;
}