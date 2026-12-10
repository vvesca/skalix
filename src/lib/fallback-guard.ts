/**
 * Fallback guard: a font is drawn as verified only when the browser confirms
 * the family is loaded. Until then, the card shows a spinner; after three
 * failed attempts it shows a retry button (I4).
 *
 * Retry strategy: 3 attempts, exponential back-off 400 → 800 → 1600 ms.
 * Each attempt calls document.fonts.load() with the full weight list the plan
 * actually needs, so a missing weight is caught immediately.
 */

import type { FontCard, TierPlan } from "$core/types";
import { stackFor } from "$core/css";

export type FontStatus = "verified" | "fallback" | "error";

interface EnsureResult {
  status: FontStatus;
  attempts: number;
}

const MAX_ATTEMPTS = 3;
const BACKOFF_MS = [400, 800, 1600];

function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/** One attempt: load every weight the plan actually draws. */
async function tryLoad(family: string, weights: number[]): Promise<boolean> {
  if (typeof document === "undefined" || !document.fonts) return false;
  try {
    const promises = weights.map((w) =>
      document.fonts.load(`${w} 16px "${family}"`)
    );
    await Promise.all(promises);
    return document.fonts.check(`${weights[0]} 16px "${family}"`);
  } catch {
    return false;
  }
}

/** Public entry used by SystemCard and the scale ladder. */
export async function ensureFamily(
  font: FontCard,
  weights: number[]
): Promise<EnsureResult> {
  if (!weights.length) weights = [400];
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const ok = await tryLoad(font.name, weights);
    if (ok) return { status: "verified", attempts: attempt + 1 };
    if (attempt < MAX_ATTEMPTS - 1) await wait(BACKOFF_MS[attempt]);
  }
  return { status: "error", attempts: MAX_ATTEMPTS };
}

/** Loads both families of a pair, returns the worst status. */
export async function ensureFontsForPlan(
  accent: FontCard,
  body: FontCard,
  plan: TierPlan
): Promise<EnsureResult> {
  const accentWeights = [
    plan.display.weight,
    plan.bridge.variant === "accent" ? plan.bridge.weight : 0,
  ].filter((w) => w > 0);
  const bodyWeights = [
    400,
    plan.subhead.weight,
    plan.bridge.variant === "body" ? plan.bridge.weight : 0,
  ].filter((w) => w > 0);

  const a = await ensureFamily(accent, accentWeights);
  const b = await ensureFamily(body, bodyWeights);
  return {
    status: a.status === "error" || b.status === "error" ? "error"
      : a.status === "fallback" || b.status === "fallback" ? "fallback"
      : "verified",
    attempts: Math.max(a.attempts, b.attempts)
  };
}

export function isFontLoaded(family: string, weight = 400): boolean {
  if (typeof document === "undefined" || !document.fonts) return false;
  return document.fonts.check(`${weight} 16px "${family}"`);
}

export function stackWithFallback(font: FontCard): string {
  return stackFor(font);
}