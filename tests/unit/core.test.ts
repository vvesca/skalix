import { describe, it, expect } from "vitest";
import { contrastClass, metricContrast, pairNotes } from "../../core/scoring";
import { buildTierPlan } from "../../core/tiers";
import { findCurated, hydrateCuratedPlan, type CuratedEntry } from "../../core/curated";
import { buildCssImport } from "../../core/css";
import type { FontCard } from "../../core/types";

function mk(over: Partial<FontCard>): FontCard {
  return {
    slug: "test",
    name: "Test",
    category: "SANS_SERIF",
    weights: [400, 700],
    italic: true,
    variable: false,
    flags: { singleWeight: false, capsOnly: false, condensed: false },
    metrics: {
      upm: 1000, xhCyrl: 500, capCyrl: 700, xhLatn: 500, widthClass: 5,
      panose: [], rhythm: 0.9, kernCyrl: true, kernLatn: true, tnum: true
    },
    quality: { cyrQuality: 0.85, latnQuality: 0.9, ligatures: true },
    coverage: {
      ru_core: 1, latin_core: 1, extended: 0.96,
      latin_extended: 0.98, italic_ru: 1, missing: []
    },
    tags: [],
    tone: ["modern"],
    unicodeRanges: {},
    ...over
  };
}

describe("scoring fixes", () => {
  it("monospace maps to the mono contrast key", () => {
    const mono = mk({ category: "MONOSPACE" });
    const sans = mk({ category: "SANS_SERIF" });
    expect(contrastClass(mono, sans)).toBe(0.8);
  });

  it("x-height is normalised by UPM before comparison", () => {
    const lato = mk({ metrics: { ...mk({}).metrics, upm: 2000, xhCyrl: 1010 } });
    const playfair = mk({ category: "SERIF", metrics: { ...mk({}).metrics, upm: 1000, xhCyrl: 480 } });
    // 0.505 vs 0.480 → delta ≈ 0.05 → 0.6, NOT 0 (raw-unit bug).
    expect(metricContrast(lato, playfair, "ru")).toBeCloseTo(0.6, 5);
  });

  it("pairNotes reports extended coverage honestly", () => {
    const a = mk({});
    const b = mk({ coverage: { ...mk({}).coverage, extended: 0.9 } });
    expect(pairNotes(a, b, "ru").extended).toBe(false);
  });
});

describe("tier plan guards", () => {
  it("returns null for empty weight lists", () => {
    expect(buildTierPlan(mk({ weights: [] }), mk({}), "landing")).toBeNull();
    expect(buildTierPlan(mk({}), mk({ weights: [] }), "landing")).toBeNull();
  });
});

describe("curated override", () => {
  const entry: CuratedEntry = {
    id: "x", accent: "a", body: "b",
    tier_plan: {
      display: { slug: "a", weight: 650 },
      bridge: { variant: "accent", slug: "a", weight: 600 },
      subhead: { slug: "b", weight: 700 },
      body: { slug: "b", weight: 400 }
    }
  };
  const accent = mk({ slug: "a", name: "A", category: "SERIF", weights: [400, 600, 700] });
  const body = mk({ slug: "b", name: "B", weights: [400, 700] });

  it("finds the entry by pair", () => {
    expect(findCurated([entry], "a", "b")?.id).toBe("x");
    expect(findCurated([entry], "b", "a")).toBeNull();
  });

  it("snaps unavailable weights and marks adaptation (I8)", () => {
    const hyd = hydrateCuratedPlan(entry, accent, body)!;
    expect(hyd.plan.display.weight).toBe(700);
    expect(hyd.plan.display.snaps).toEqual([{ requested: 650, actual: 700 }]);
    expect(hyd.adapted).toBe(true);
    expect(hyd.plan.body.weight).toBe(400);
  });
});

describe("css import", () => {
  it("contains sorted unique weights per family", () => {
    const accent = mk({ slug: "a", name: "Playfair Display", category: "SERIF", weights: [400, 600, 700] });
    const body = mk({ slug: "b", name: "Lato", weights: [400, 700] });
    const plan = buildTierPlan(accent, body, "landing")!;
    const url = buildCssImport(accent, body, plan);
    expect(url).toContain("family=Playfair+Display:wght@");
    expect(url).toContain("family=Lato:wght@400;700");
    expect(url).toContain("display=swap");
  });
});