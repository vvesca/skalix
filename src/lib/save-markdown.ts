import type { Match } from "$core/types";

export function systemsToMarkdown(matches: Match[], includeTexts = false): string {
  const lines: string[] = [];
  lines.push("# Skalix — saved systems");
  lines.push("");
  for (const m of matches) {
    const a = m.tier_plan.display;
    const b = m.tier_plan.body;
    lines.push(`## ${a.font} × ${b.font} (${m.score}, ${m.label_en})`);
    lines.push("");
    lines.push(`- display: ${a.font} ${a.weight}`);
    lines.push(`- bridge: ${m.tier_plan.bridge.font} ${m.tier_plan.bridge.weight} (${m.tier_plan.bridge.variant})`);
    lines.push(`- subhead: ${m.tier_plan.subhead.font} ${m.tier_plan.subhead.weight}`);
    lines.push(`- body: ${b.font} ${b.weight}`);
    lines.push("");
    if (includeTexts) {
      lines.push("> Sample texts are included; edit before publishing.");
      lines.push("");
    }
  }
  return lines.join("\n");
}