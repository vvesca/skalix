import type { Category, FontCard, Match, TierPlan } from "./types";
import { buildHierarchy } from "./hierarchy";

const FALLBACKS: Record<Category, string> = {
  SERIF: 'Georgia, "Times New Roman", serif',
  SANS_SERIF: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  DISPLAY: 'system-ui, "Segoe UI", sans-serif',
  MONOSPACE: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  HANDWRITING: '"Segoe Script", "Comic Sans MS", cursive'
};

export function fallbackFor(category: Category): string {
  return FALLBACKS[category] ?? FALLBACKS.SANS_SERIF;
}

export function stackFor(f: FontCard): string {
  return `"${f.name}", ${fallbackFor(f.category)}`;
}

/** All weights the plan may draw, including the alternate bridge (I8). */
function weightsFor(plan: TierPlan, slug: string): number[] {
  const ws = new Set<number>();
  if (plan.display.slug === slug) ws.add(plan.display.weight);
  if (plan.bridge.slug === slug) ws.add(plan.bridge.weight);
  if (plan.bridge.alt && plan.bridge.alt.slug === slug) ws.add(plan.bridge.alt.weight);
  if (plan.subhead.slug === slug) ws.add(plan.subhead.weight);
  if (plan.body.slug === slug) ws.add(plan.body.weight);
  return [...ws].sort((a, b) => a - b);
}

export function buildCssImport(accent: FontCard, body: FontCard, plan: TierPlan): string {
  const fams = [accent, body].map((f) => {
    const ws = weightsFor(plan, f.slug);
    return `family=${f.name.replace(/ /g, "+")}:wght@${ws.join(";")}`;
  });
  return `https://fonts.googleapis.com/css2?${fams.join("&")}&display=swap`;
}

export function buildCssStacks(accent: FontCard, body: FontCard, plan: TierPlan) {
  const bridgeFont = plan.bridge.slug === accent.slug ? accent : body;
  return {
    display: stackFor(accent),
    bridge: stackFor(bridgeFont),
    subhead: stackFor(body),
    body: stackFor(body)
  };
}

/** Exportable CSS reflecting the current artboard state. */
export function buildCssSnippet(
  match: Match,
  opts?: { h1Size?: number; bodySize?: number; ratio?: "desktop" | "mobile" }
): string {
  const plan = match.tier_plan;
  const steps = buildHierarchy(
    opts?.h1Size ?? 56,
    opts?.bodySize ?? 16,
    { display: plan.display.weight, bridge: plan.bridge.weight, subhead: plan.subhead.weight, body: 400 },
    opts?.ratio ?? "desktop"
  );
  const stackOf = (level: string) =>
    level === "h1" || level === "h2"
      ? match.css.display
      : level === "h3"
        ? match.css.bridge
        : level === "body"
          ? match.css.body
          : match.css.subhead;

  const lines: string[] = [`@import url("${match.css.import}");`, ""];
  for (const s of steps) {
    const sel = s.level === "body" ? "body, button, input" : s.level;
    lines.push(
      `${sel} { font-family: ${stackOf(s.level)}; font-weight: ${s.weight}; ` +
        `font-size: ${Math.round(s.size * 10) / 10}px; line-height: ${s.lineHeight}; ` +
        `letter-spacing: ${s.tracking}em; }`
    );
  }
  return lines.join("\n");
}