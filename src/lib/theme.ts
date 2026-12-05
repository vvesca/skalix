export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function themeColors(): { fg: string; bg: string } {
  const fg = cssVar("--ink") || "#0D1220";
  const bg = cssVar("--bg") || "#F5F7FA";
  return { fg, bg };
}