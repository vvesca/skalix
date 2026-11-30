#!/usr/bin/env node
/**
 * Audits glyph coverage. Uses build-time opentype.js in the real pipeline.
 * For the demo it reads data/fonts/*.json and filters fonts with full RU+LATIN core.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";

const dir = resolve("data/fonts");
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
const keep = [];
const quarantine = [];
for (const f of files) {
  const card = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const ok =
    card.coverage?.ru_core >= 1 &&
    card.coverage?.latin_core >= 1;
  (ok ? keep : quarantine).push(card.slug);
}
writeFileSync(resolve("data/audit.json"), JSON.stringify({ keep, quarantine }, null, 2));
console.log("[audit-glyphs] keep:", keep.length, "quarantine:", quarantine.length);