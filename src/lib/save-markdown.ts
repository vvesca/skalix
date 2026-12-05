import type { Match } from "$core/types";

export function systemsToMarkdown(matches: Match[], locale: "ru" | "en" = "en"): string {
  const lines: string[] = [];
  lines.push("# Skalix — saved systems");
  lines.push("");
  lines.push(`_${new Date().toISOString().slice(0, 10)} · ${matches.length} system(s)_`);
  lines.push("");
  for (const m of matches) {
    const a = m.tier_plan.display;
    const b = m.tier_plan.body;
    const label = locale === "ru" ? m.label_ru : m.label_en;
    lines.push(`## ${a.font} × ${b.font} — ${m.score} (${label}${m.curated ? ", curated" : ""})`);
    lines.push("");
    lines.push(`- H1–H2: ${a.font} ${a.weight}`);
    lines.push(`- H3: ${m.tier_plan.bridge.font} ${m.tier_plan.bridge.weight} (${m.tier_plan.bridge.variant})`);
    lines.push(`- H4–H6: ${m.tier_plan.subhead.font} ${m.tier_plan.subhead.weight}`);
    lines.push(`- body/UI: ${b.font} ${b.weight}`);
    lines.push("");
    const reasons = locale === "ru" ? m.reasons_ru : m.reasons_en;
    for (const r of reasons.slice(0, 3)) lines.push(`> ${r}`);
    if (reasons.length) lines.push("");
    lines.push("```");
    lines.push(m.css.import);
    lines.push("```");
    lines.push("");
  }
  return lines.join("\n");
}