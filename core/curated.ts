import type { BridgeVariant, FontCard, TierPlan } from "./types";
import { nearestWeight } from "./snap";

export interface CuratedTierWeight {
  slug: string;
  weight: number;
}

export interface CuratedEntry {
  id: string;
  accent: string;
  body: string;
  adaptation?: boolean;
  tier_plan: {
    display: CuratedTierWeight;
    bridge: {
      variant: BridgeVariant;
      slug: string;
      weight: number;
      alt?: { variant: BridgeVariant; slug: string; weight: number };
    };
    subhead: CuratedTierWeight;
    body: CuratedTierWeight;
  };
}

export function findCurated(
  entries: CuratedEntry[] | null | undefined,
  accentSlug: string,
  bodySlug: string
): CuratedEntry | null {
  return entries?.find((e) => e.accent === accentSlug && e.body === bodySlug) ?? null;
}

/**
 * Hydrate the authoritative curated tier_plan with font names.
 * Weights are snapped to what actually exists in the font (I8);
 * any snap marks the system as adapted.
 */
export function hydrateCuratedPlan(
  entry: CuratedEntry,
  accent: FontCard,
  body: FontCard
): { plan: TierPlan; adapted: boolean } | null {
  const bySlug = (slug: string): FontCard | null =>
    slug === accent.slug ? accent : slug === body.slug ? body : null;

  const fix = (slug: string, weight: number) => {
    const f = bySlug(slug);
    if (!f || !f.weights.length) return null;
    if (f.weights.includes(weight)) return { f, weight, snaps: [] as { requested: number; actual: number }[] };
    const n = nearestWeight(f.weights, weight);
    return { f, weight: n.weight, snaps: n.snaps };
  };

  const tp = entry.tier_plan;
  const display = fix(tp.display.slug, tp.display.weight);
  const subhead = fix(tp.subhead.slug, tp.subhead.weight);
  const bridge = fix(tp.bridge.slug, tp.bridge.weight);
  if (!display || !subhead || !bridge) return null;
  if (!body.weights.includes(400)) return null;
  if (subhead.weight <= 400) return null;

  const alt = tp.bridge.alt ? fix(tp.bridge.alt.slug, tp.bridge.alt.weight) : null;
  const adapted =
    entry.adaptation === true ||
    display.snaps.length > 0 ||
    subhead.snaps.length > 0 ||
    bridge.snaps.length > 0 ||
    (alt?.snaps.length ?? 0) > 0;

  const plan: TierPlan = {
    display: { slug: display.f.slug, font: display.f.name, weight: display.weight, snaps: display.snaps },
    bridge: {
      slug: bridge.f.slug,
      font: bridge.f.name,
      weight: bridge.weight,
      variant: tp.bridge.variant,
      snaps: bridge.snaps,
      ...(alt && tp.bridge.alt
        ? { alt: { slug: alt.f.slug, font: alt.f.name, weight: alt.weight, variant: tp.bridge.alt.variant } }
        : {})
    },
    subhead: { slug: subhead.f.slug, font: subhead.f.name, weight: subhead.weight, snaps: subhead.snaps },
    body: { slug: body.slug, font: body.name, weight: 400 }
  };
  return { plan, adapted };
}