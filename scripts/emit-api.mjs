#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const catalog = JSON.parse(readFileSync(resolve("data/catalog.json"), "utf8"));
const index = {
  engine_version: "3.4.0",
  generated_at: new Date().toISOString(),
  thresholds: { perfect: 78, fair: 55 },
  labels: {
    perfect: { ru: "Идеально", en: "Perfect" },
    fair: { ru: "Средне", en: "Fair" }
  },
  tier_format: "H1-H2 / H3 / H4-H6 / body-UI",
  lang_focus_supported: ["ru", "en", "both"],
  fonts: catalog.fonts.map((f) => f.slug)
};
writeFileSync(resolve("data/api/v1/index.json"), JSON.stringify(index, null, 2) + "\n");
console.log("[emit-api] index written");