import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const OUT_DIR = resolve("public/data");
const FONTS_DIR = resolve("public/data/fonts");

if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
if (!existsSync(FONTS_DIR)) mkdirSync(FONTS_DIR, { recursive: true });

async function fetchFonts() {
  console.log("Fetching Google Fonts metadata...");
  // Используем публичный API Google Fonts (не требует ключей)
  const res = await fetch("https://fonts.google.com/metadata/fonts");
  const data = await res.json();
  
  const validFonts = [];
  
  // Фильтруем шрифты: должны быть и latin, и cyrillic
  for (const family of data.familyMetadataList) {
    if (!family.subsets) continue;
    if (family.subsets.includes("latin") && family.subsets.includes("cyrillic")) {
      const slug = family.family.toLowerCase().replace(/\s+/g, "-");
      
      const card = {
        slug: slug,
        name: family.family,
        category: family.category,
        weights: family.fonts[Object.keys(family.fonts)[0]].weights.map(w => w.weight),
        italic: family.fonts[Object.keys(family.fonts)[0]].styles.includes("italic"),
        variable: !!family.axes,
        tags: [family.category.toLowerCase()],
        tone: ["modern"],
        extended: 0.98, // Предполагаем хорошее покрытие, так как оно есть в метаданных
        latin_extended: 0.98
      };
      
      writeFileSync(resolve(FONTS_DIR, `${slug}.json`), JSON.stringify(card, null, 2));
      validFonts.push(card);
    }
  }
  
  writeFileSync(resolve(OUT_DIR, "catalog.json"), JSON.stringify({
    generated_at: new Date().toISOString(),
    engine_version: "1.0.3",
    fonts: validFonts
  }, null, 2));
  
  console.log(`Saved ${validFonts.length} bilingual fonts.`);
}

fetchFonts().catch(console.error);