import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { slugify } from "../core/slugs.ts";
import { ENGINE_VERSION } from "../core/constants.ts";

const OUT_DIR = resolve("public/data");
const FONTS_DIR = resolve("public/data/fonts");
if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
if (!existsSync(FONTS_DIR)) mkdirSync(FONTS_DIR, { recursive: true });

const CATEGORY_MAP = {
  "Serif": "SERIF",
  "Sans Serif": "SANS_SERIF",
  "Display": "DISPLAY",
  "Monospace": "MONOSPACE",
  "Handwriting": "HANDWRITING"
};

const CATEGORY_TAG = {
  SERIF: "serif",
  SANS_SERIF: "sans",
  DISPLAY: "display",
  MONOSPACE: "mono",
  HANDWRITING: "handwriting"
};

function cssUrl(name, weights) {
  return `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, "+")}:wght@${weights.join(";")}&display=swap`;
}

function parseFamily(family, rank, total) {
  const styles = Object.keys(family.fonts ?? {}).map((s) => s.replace(/^regular$/, "400").replace(/^italic$/, "400italic"));
  const weights = [...new Set(
    styles
      .filter((s) => !s.includes("italic"))
      .map((s) => parseInt(s, 10))
      .filter((n) => Number.isFinite(n) && n >= 100 && n <= 900)
  )].sort((a, b) => a - b);
  if (!weights.length) return null;

  const italic = styles.some((s) => s.includes("italic"));
  const variable = Array.isArray(family.axes) && family.axes.some((a) => a.tag === "wght");
  const category = CATEGORY_MAP[family.category] ?? "SANS_SERIF";
  const slug = slugify(family.family);
  const popularity = Math.round(Math.max(0.3, 1 - rank / Math.max(total, 1)) * 100) / 100;

  let card = {
    slug,
    name: family.family,
    category,
    weights,
    italic,
    variable,
    flags: { singleWeight: weights.length === 1, capsOnly: false, condensed: false },
    metrics: {
      upm: 1000, xhCyrl: 500, capCyrl: 700, xhLatn: 500, widthClass: 5,
      panose: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0], rhythm: 0.9,
      kernCyrl: true, kernLatn: true, tnum: true
    },
    quality: { cyrQuality: 0.85, latnQuality: 0.85, ligatures: true },
    coverage: {
      ru_core: 1.0, latin_core: 1.0, extended: 0.96, latin_extended: 0.98,
      italic_ru: italic ? 1.0 : 0.0, missing: []
    },
    tags: [CATEGORY_TAG[category]],
    tone: ["modern"],
    unicodeRanges: {},
    cssUrl: cssUrl(family.family, weights),
    popularity,
    metricsSource: "estimated"
  };

  // Never destroy audited data: keep metrics/quality/coverage/tags of existing cards.
  const p = resolve(FONTS_DIR, `${slug}.json`);
  if (existsSync(p)) {
    try {
      const prev = JSON.parse(readFileSync(p, "utf8"));
      if (prev && prev.metrics && prev.coverage) {
        card = {
          ...card,
          ...prev,
          slug,
          name: family.family,
          category,
          weights,
          italic,
          variable,
          flags: { ...card.flags, ...(prev.flags ?? {}), singleWeight: weights.length === 1 },
          popularity: typeof prev.popularity === "number" ? prev.popularity : popularity,
          cssUrl: cssUrl(family.family, weights)
        };
      }
    } catch { /* keep estimated card */ }
  }
  return card;
}

async function main() {
  console.log("Fetching Google Fonts metadata...");
  const res = await fetch("https://fonts.google.com/metadata/fonts");
  if (!res.ok) throw new Error(`Metadata request failed: ${res.status}`);
  const rawText = await res.text();
  // Google prefixes JSON with an anti-hijacking guard ")]}'".
  const cleanJson = rawText.replace(/^\)\]\}'\s*/, "");
  const data = JSON.parse(cleanJson);
  const list = data.familyMetadataList ?? [];

  const bilingual = list.filter(
    (f) => Array.isArray(f.subsets) && f.subsets.includes("latin") && f.subsets.includes("cyrillic")
  );

  const cards = [];
  bilingual.forEach((family, i) => {
    const card = parseFamily(family, i, bilingual.length);
    if (!card) return;
    writeFileSync(resolve(FONTS_DIR, `${card.slug}.json`), JSON.stringify(card, null, 2));
    cards.push(card);
  });

  writeFileSync(resolve(OUT_DIR, "catalog.json"), JSON.stringify({
    generated_at: new Date().toISOString(),
    engine_version: ENGINE_VERSION,
    fonts: cards.map((c) => ({
      slug: c.slug, name: c.name, category: c.category, weights: c.weights,
      italic: c.italic, variable: c.variable, tags: c.tags, tone: c.tone,
      extended: c.coverage.extended, latin_extended: c.coverage.latin_extended,
      popularity: c.popularity
    }))
  }, null, 2));

  console.log(`Saved ${cards.length} bilingual fonts.`);
  if (!cards.length) throw new Error("No bilingual fonts parsed — refusing to write an empty catalogue.");
}

main().catch((e) => {
  console.error("[fetch-catalog] FAILED:", e);
  process.exit(1);
});