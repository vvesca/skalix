import ru from "../../locales/ru.json";
import en from "../../locales/en.json";

type Locale = "ru" | "en";

const STORAGE_KEY = "skalix.lang";
const dict = { ru, en } as const;

function detect(): Locale {
  const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
  if (saved === "ru" || saved === "en") return saved;
  const nav = (navigator.language || "").toLowerCase();
  return nav.startsWith("ru") ? "ru" : "en";
}

export const localeState = $state<{ current: Locale }>({ current: detect() });

export function setLocale(l: Locale) {
  localeState.current = l;
  localStorage.setItem(STORAGE_KEY, l);
  document.documentElement.lang = l;
}

export function t(key: string): string {
  const parts = key.split(".");
  let cur: any = dict[localeState.current];
  for (const part of parts) {
    if (cur == null) return key;
    cur = cur[part];
  }
  return typeof cur === "string" ? cur : key;
}

/**
 * Inline bilingual label. Used by the criteria picker and the scale calculator,
 * whose vocabulary is data (dozens of typographic terms) and lives next to the
 * engine instead of bloating the shared locale files.
 */
export function tx(ruLabel: string, enLabel: string): string {
  return localeState.current === "ru" ? ruLabel : enLabel;
}