import type { TierPlan } from "./types";

export function perfSummary(plan: TierPlan, fonts: Record<string, any>) {
  const familySet = new Set<string>();
  const weightSet = new Set<string>();
  const record = (slug: string, weight: number) => {
    familySet.add(slug);
    weightSet.add(`${slug}:${weight}`);
  };
  record(plan.display.slug, plan.display.weight);
  record(plan.bridge.slug, plan.bridge.weight);
  record(plan.subhead.slug, plan.subhead.weight);
  record(plan.body.slug, plan.body.weight);

  let sizeKb = 0;
  for (const slug of familySet) {
    const f = fonts[slug];
    if (!f) continue;
    for (const w of weightSet) {
      if (!w.startsWith(slug + ":")) continue;
      const weight = Number(w.split(":")[1]);
      const sizes = f.sizes ?? {};
      const cyr = sizes.cyrillic?.[String(weight)] ?? 0;
      const lat = sizes.latin?.[String(weight)] ?? 0;
      sizeKb += (cyr + lat) / 1024;
    }
  }
  return {
    families: familySet.size,
    weights: weightSet.size,
    sizeKb: Math.round(sizeKb),
    warn: weightSet.size > 4
  };
}