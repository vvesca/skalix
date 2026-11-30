#!/usr/bin/env node
/**
 * Fetches Google Fonts METADATA and writes catalog.json (stub for the demo).
 * In production this walks the real google/fonts repo via the Trees API.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const OUT = resolve("data/catalog.json");

const sample = {
  generated_at: new Date().toISOString(),
  engine_version: "3.4.0",
  fonts: [
    {
      slug: "playfair-display", name: "Playfair Display", category: "SERIF",
      weights: [400, 500, 600, 700, 800, 900], italic: true, variable: true,
      tier: "perfect", xhCyrl: 0.48, xhLatn: 0.47,
      tags: ["didone", "high-contrast", "editorial"],
      tone: ["premium", "strict"], pop: 0.9, aliases: ["playfair"],
      flags: { singleWeight: false, capsOnly: false, condensed: false },
      cyrQuality: 0.85, latnQuality: 0.95
    }
  ]
};

writeFileSync(OUT, JSON.stringify(sample, null, 2) + "\n", "utf8");
console.log("[fetch-catalog] wrote", OUT);