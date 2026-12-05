export type Theme = "light" | "dark";

export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function themeColors(): { fg: string; bg: string } {
  const fg = cssVar("--ink") || "#101014";
  const bg = cssVar("--bg") || "#FFFFFF";
  return { fg, bg };
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

/** Theme switch with a whole-page crossfade where supported; instant otherwise. */
export function applyThemeSmooth(theme: Theme) {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (typeof doc.startViewTransition === "function" && !reduce) {
    doc.startViewTransition(() => applyTheme(theme));
  } else {
    applyTheme(theme);
  }
}