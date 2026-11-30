import type { BridgeVariant, FontCard, Scenario, TierLevelBridge } from "./types";
import { snapHeading } from "./snap";

function hasWeightIn(f: FontCard, lo: number, hi: number): boolean {
  return f.weights.some((w) => w >= lo && w <= hi);
}

export function chooseBridge(
  accent: FontCard,
  body: FontCard,
  scenario: Scenario
): TierLevelBridge | null {
  const accentUsable =
    hasWeightIn(accent, 500, 700) ||
    (accent.category === "SERIF" && !accent.flags.capsOnly && !accent.flags.condensed);
  const bodyUsable = hasWeightIn(body, 600, 800);

  const options: Array<{
    variant: BridgeVariant;
    font: FontCard;
    weight: number;
  }> = [];

  if (accentUsable) {
    const snapped = snapHeading(accent.weights, 600, 500);
    if (snapped) {
      options.push({ variant: "accent", font: accent, weight: snapped.weight });
    }
  }
  if (bodyUsable) {
    const snapped = snapHeading(body.weights, 700, 600);
    if (snapped) {
      options.push({ variant: "body", font: body, weight: snapped.weight });
    }
  }
  if (options.length === 0) return null;

  let primaryVariant: BridgeVariant;
  if (accent.flags.capsOnly || accent.category === "DISPLAY" || accent.category === "HANDWRITING") {
    primaryVariant = "body";
  } else if (scenario === "longread") {
    primaryVariant = "body";
  } else if (scenario === "poster" && accentUsable) {
    primaryVariant = "accent";
  } else {
    primaryVariant = accentUsable ? "accent" : "body";
  }

  const primary = options.find((o) => o.variant === primaryVariant) ?? options[0];
  const alt = options.find((o) => o.variant !== primary.variant);

  const primarySnap = snapHeading(primary.font.weights, primary.weight, 400) ?? {
    weight: primary.weight,
    snaps: []
  };

  const level: TierLevelBridge = {
    slug: primary.font.slug,
    font: primary.font.name,
    weight: primarySnap.weight,
    variant: primary.variant,
    snaps: primarySnap.snaps
  };
  if (alt) {
    const altSnap = snapHeading(alt.font.weights, alt.weight, 400) ?? {
      weight: alt.weight,
      snaps: []
    };
    level.alt = {
      slug: alt.font.slug,
      font: alt.font.name,
      weight: altSnap.weight,
      variant: alt.variant
    };
  }
  return level;
}