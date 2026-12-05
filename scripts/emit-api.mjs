#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ENGINE_VERSION, TIER_FORMAT, PERFECT_MIN, FAIR_MIN } from "../core/constants.ts";

const catalog = JSON.parse(readFileSync(resolve("public/data/catalog.json"), "utf8"));
const apiDir = resolve("public/data/api/v1");
if (!existsSync(apiDir)) mkdirSync(apiDir, { recursive: true });

const index = {
  engine_version: ENGINE_VERSION,
  generated_at: new Date().toISOString(),
  thresholds: { perfect: PERFECT_MIN, fair: FAIR_MIN },
  labels: {
    perfect: { ru: "Идеально", en: "Perfect" },
    fair: { ru: "Средне", en: "Fair" }
  },
  tier_format: TIER_FORMAT,
  lang_focus_supported: ["ru", "en", "both"],
  fonts: catalog.fonts.map((f) => f.slug)
};

writeFileSync(resolve(apiDir, "index.json"), JSON.stringify(index, null, 2) + "\n");
console.log("[emit-api] index written");