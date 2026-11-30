import type { Match } from "$core/types";
import { contrastRatio, wcagBadge } from "$core/contrast";
import { perfSummary } from "$core/perf";

export function badgeForMatch(match: Match) {
  return {
    label: match.label_en,
    tone: match.tier === "perfect" ? "mint" : "amber"
  };
}

export function contrastFor(fg = "#0D1220", bg = "#F5F7FA") {
  const ratio = contrastRatio(fg, bg);
  return { ratio, badge: wcagBadge(ratio) };
}

export function perfFor(match: Match, fonts: Record<string, any>) {
  return perfSummary(match.tier_plan, fonts);
}