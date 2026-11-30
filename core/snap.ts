import type { Snap } from "./types";

export function snapHeading(
  weights: number[],
  target: number,
  minimum = 500
): { weight: number; snaps: Snap[] } | null {
  const eligible = weights.filter((w) => w >= minimum);
  if (eligible.length === 0) return null;
  let best = eligible[0];
  let bestDist = Math.abs(best - target);
  for (const w of eligible) {
    const d = Math.abs(w - target);
    if (d < bestDist || (d === bestDist && w > best)) {
      best = w;
      bestDist = d;
    }
  }
  const snaps: Snap[] = best === target ? [] : [{ requested: target, actual: best }];
  return { weight: best, snaps };
}

export function nearestWeight(
  weights: number[],
  target: number
): { weight: number; snaps: Snap[] } {
  let best = weights[0];
  let bestDist = Math.abs(best - target);
  for (const w of weights) {
    const d = Math.abs(w - target);
    if (d < bestDist) {
      best = w;
      bestDist = d;
    }
  }
  const snaps: Snap[] = best === target ? [] : [{ requested: target, actual: best }];
  return { weight: best, snaps };
}

export function pickDisplayWeight(weights: number[]): {
  weight: number;
  snaps: Snap[];
} {
  if (weights.length === 1) return { weight: weights[0], snaps: [] };
  const maxW = Math.max(...weights);
  if (maxW < 600) {
    return nearestWeight(weights, maxW);
  }
  return snapHeading(weights, 700, 500) ?? nearestWeight(weights, maxW);
}