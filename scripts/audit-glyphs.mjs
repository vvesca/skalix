import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const dir = resolve("public/data/fonts");
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));

const CATEGORIES = new Set(["SERIF", "SANS_SERIF", "DISPLAY", "MONOSPACE", "HANDWRITING"]);
const COVERAGE_KEYS = ["ru_core", "latin_core", "extended", "latin_extended", "italic_ru"];

function validate(card) {
  if (!card?.slug || !card?.name) return "missing slug/name";
  if (!CATEGORIES.has(card.category)) return `bad category: ${card.category}`;
  if (!Array.isArray(card.weights) || !card.weights.length) return "no weights";
  if (card.weights.some((w) => !Number.isInteger(w) || w < 100 || w > 900)) return "bad weights";
  if (!card.metrics || !(card.metrics.upm > 0)) return "bad metrics.upm";
  if (!card.coverage) return "no coverage";
  for (const k of COVERAGE_KEYS) {
    const v = card.coverage[k];
    if (typeof v !== "number" || v < 0 || v > 1) return `bad coverage.${k}`;
  }
  if (!card.quality || typeof card.quality.cyrQuality !== "number") return "bad quality";
  return null;
}

const keep = [];
const quarantine = [];
for (const f of files) {
  const slug = f.replace(/\.json$/, "");
  try {
    const card = JSON.parse(readFileSync(resolve(dir, f), "utf8"));
    const reason = validate(card);
    if (reason) quarantine.push({ slug, reason });
    else keep.push(slug);
  } catch (e) {
    quarantine.push({ slug, reason: `invalid JSON: ${e.message}` });
  }
}

writeFileSync(
  resolve("public/data/audit.json"),
  JSON.stringify({ generated_at: new Date().toISOString(), keep, quarantine }, null, 2)
);
console.log(`[audit-glyphs] keep: ${keep.length}, quarantine: ${quarantine.length}`);
if (!keep.length) {
  console.error("[audit-glyphs] No valid font cards.");
  process.exit(1);
}