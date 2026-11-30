import type { FontCard, Scenario, TierPlan } from "./types";
import { pickDisplayWeight, snapHeading } from "./snap";
import { chooseBridge } from "./bridge";

export function buildTierPlan(
  accent: FontCard,
  body: FontCard,
  scenario: Scenario
): TierPlan | null {
  const display = pickDisplayWeight(accent.weights);
  if (!display) return null;

  const subhead = snapHeading(body.weights, 600, 500);
  if (!subhead) return null;

  if (!body.weights.includes(400)) return null;

  const bridge = chooseBridge(accent, body, scenario);
  if (!bridge) return null;

  if (subhead.weight <= 400) return null;

  return {
    display: {
      slug: accent.slug,
      font: accent.name,
      weight: display.weight,
      snaps: display.snaps
    },
    bridge,
    subhead: {
      slug: body.slug,
      font: body.name,
      weight: subhead.weight,
      snaps: subhead.snaps
    },
    body: {
      slug: body.slug,
      font: body.name,
      weight: 400
    }
  };
}