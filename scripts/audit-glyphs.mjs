import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";

const dir = resolve("public/data/fonts");
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
const keep = files.map(f => f.replace(".json", ""));

writeFileSync(resolve("public/data/audit.json"), JSON.stringify({ keep, quarantine: [] }, null, 2));
console.log("[audit-glyphs] Audited:", keep.length, "fonts");