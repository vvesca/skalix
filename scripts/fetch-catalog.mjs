import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const OUT_DIR = resolve("public/data");
const FONTS_DIR = resolve("public/data/fonts");

if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
if (!existsSync(FONTS_DIR)) mkdirSync(FONTS_DIR, { recursive: true });

async function fetchFonts() {
  console.log("Fetching Google Fonts metadata...");
  const res = await fetch("https://fonts.google.com/metadata/fonts");
  const rawText = await res.text();
  
  // Google Fonts возвращает JSON с защитным префиксом ")]}'", который ломает JSON.parse
  const cleanJson = rawText.replace(/^\)\]\}'\n/, "");
  const data = JSON.parse(cleanJson);
  
  const validFonts = [];
  
  for (const family of data.familyMetadataList) {
    if (!family.subsets) continue;
    
    // Ищем шрифты, которые поддерживают И латиницу, И кириллицу
    if (family.subsets.includes("latin") && family.subsets.includes("cyrillic")) {
      const slug = family.family.toLowerCase().replace(/\s+/g, "-");
      
      const availableWeights = family.fonts[Object.keys(family.fonts)[0]].weights.map(w => w.weight);
      const hasItalic = family.fonts[Object.keys(family.fonts)[0]].styles.includes("italic");

      // Формируем правильную структуру, которую ожидает core/index.ts
      const card = {
        slug: slug,
        name: family.family,
        category: family.category || "SANS_SERIF",
        weights: availableWeights,
        italic: hasItalic,
        variable: !!family.axes,
        flags: { 
          singleWeight: availableWeights.length === 1, 
          capsOnly: false, 
          condensed: false 
        },
        metrics: {
          upm: 1000,
          xhCyrl: 500,
          capCyrl: 700,
          xhLatn: 500,
          widthClass: 4,
          panose: [2,0,0,0,0,0,0,0,0,0],
          rhythm: 0.9,
          kernCyrl: true,
          kernLatn: true,
          tnum: true
        },
        quality: { cyrQuality: 0.85, latnQuality: 0.85, ligatures: true },
        coverage: { 
          ru_core: 1.0, 
          latin_core: 1.0, 
          extended: 0.98, 
          latin_extended: 0.98, 
          italic_ru: hasItalic ? 1.0 : 0.0, 
          missing: [] 
        },
        tags: [family.category?.toLowerCase() || "sans-serif"],
        tone: ["modern"],
        unicodeRanges: {}
      };
      
      writeFileSync(resolve(FONTS_DIR, `${slug}.json`), JSON.stringify(card, null, 2));
      validFonts.push(card);
    }
  }
  
  writeFileSync(resolve(OUT_DIR, "catalog.json"), JSON.stringify({
    generated_at: new Date().toISOString(),
    engine_version: "1.0.4",
    fonts: validFonts
  }, null, 2));
  
  console.log(`Saved ${validFonts.length} bilingual fonts.`);
}

fetchFonts().catch(console.error);