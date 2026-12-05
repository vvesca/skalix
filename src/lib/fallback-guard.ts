import type { FontCard, TierPlan } from "$core/types";

export type FontStatus = "verified" | "fallback" | "error";

export interface FontLoadResult {
  status: FontStatus;
  source: "google" | "jsdelivr" | "none";
}

const SAMPLE = "Съешь же ещё Typography ё ₽ № 0123456789";

const linkCache = new Map<string, Promise<boolean>>();
const familyCache = new Map<string, Promise<FontLoadResult>>();

/** Inject a stylesheet once; cached so repeated cards never duplicate links. */
function loadStylesheet(href: string, timeoutMs = 8000): Promise<boolean> {
  const cached = linkCache.get(href);
  if (cached) return cached;
  const p = new Promise<boolean>((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    const timer = setTimeout(() => {
      link.remove();
      resolve(false);
    }, timeoutMs);
    link.onload = () => {
      clearTimeout(timer);
      resolve(true);
    };
    link.onerror = () => {
      clearTimeout(timer);
      link.remove();
      resolve(false);
    };
    document.head.appendChild(link);
  });
  linkCache.set(href, p);
  return p;
}

async function checkWeights(name: string, weights: number[]): Promise<boolean> {
  await document.fonts.ready;
  const checks = await Promise.all(
    weights.map(async (w) => {
      try {
        await document.fonts.load(`${w} 16px "${name}"`, SAMPLE);
      } catch { /* ignore */ }
      return document.fonts.check(`${w} 16px "${name}"`, SAMPLE);
    })
  );
  return checks.every(Boolean);
}

export function ensureFamily(f: FontCard, weights: number[]): Promise<FontLoadResult> {
  const ws = [...new Set(weights)].sort((a, b) => a - b);
  const key = `${f.slug}:${ws.join(",")}`;
  const cached = familyCache.get(key);
  if (cached) return cached;

  const p = (async (): Promise<FontLoadResult> => {
    const url = `https://fonts.googleapis.com/css2?family=${f.name.replace(/ /g, "+")}:wght@${ws.join(";")}&display=swap`;
    const okPrimary = await loadStylesheet(url);
    if (okPrimary && (await checkWeights(f.name, ws))) {
      return { status: "verified", source: "google" };
    }
    // Fontsource CDN fallback — both Cyrillic and Latin subsets (I4).
    let any = false;
    for (const w of ws) {
      for (const subset of ["cyrillic", "latin"]) {
        const href = `https://cdn.jsdelivr.net/fontsource/fonts/${f.slug}@latest/${subset}-${w}-normal.css`;
        any = (await loadStylesheet(href, 6000)) || any;
      }
    }
    if (any && (await checkWeights(f.name, ws))) {
      return { status: "verified", source: "jsdelivr" };
    }
    if (any || okPrimary) return { status: "fallback", source: any ? "jsdelivr" : "google" };
    return { status: "error", source: "none" };
  })();

  familyCache.set(key, p);
  return p;
}

function planWeights(plan: TierPlan, slug: string): number[] {
  const ws: number[] = [];
  if (plan.display.slug === slug) ws.push(plan.display.weight);
  if (plan.bridge.slug === slug) ws.push(plan.bridge.weight);
  if (plan.bridge.alt?.slug === slug) ws.push(plan.bridge.alt.weight);
  if (plan.subhead.slug === slug) ws.push(plan.subhead.weight);
  if (plan.body.slug === slug) ws.push(plan.body.weight);
  return ws;
}

export async function ensureFontsForPlan(
  accent: FontCard,
  body: FontCard,
  plan: TierPlan
): Promise<FontLoadResult> {
  const [a, b] = await Promise.all([
    ensureFamily(accent, planWeights(plan, accent.slug)),
    ensureFamily(body, planWeights(plan, body.slug))
  ]);
  const rank: Record<FontStatus, number> = { verified: 0, fallback: 1, error: 2 };
  const worst = rank[a.status] >= rank[b.status] ? a : b;
  return worst;
}