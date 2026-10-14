// Checks the Somali translations of the Online program.
//   node scripts/check-somali.mjs           list English texts that have no Somali translation yet
//   node scripts/check-somali.mjs --keys    print every text used in the code (one per line)
// Texts are the first argument of t("…") / tr("…") calls (see src/i18n/online.js).
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const DICT = path.join(ROOT, "i18n", "locales", "so", "online.json");
const CALL = /\b(?:t|tr)\(\s*"((?:[^"\\]|\\.)*)"/g;

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : /\.(jsx?|mjs)$/.test(e.name) ? [full] : [];
});

const used = new Map();
for (const file of walk(ROOT)) {
    const source = fs.readFileSync(file, "utf8");
    if (!source.includes("i18n/online.js") && !file.endsWith("online.js")) continue;
    for (const match of source.matchAll(CALL)) {
        const text = JSON.parse(`"${match[1]}"`);
        if (!used.has(text)) used.set(text, path.relative(ROOT, file));
    }
}

if (process.argv.includes("--keys")) {
    for (const text of used.keys()) console.log(text);
    process.exit(0);
}

const so = JSON.parse(fs.readFileSync(DICT, "utf8"));
const missing = [...used].filter(([text]) => !(text in so));
const unused = Object.keys(so).filter((text) => !used.has(text));
const badPlaceholders = [...used.keys()].filter((text) => text in so && JSON.stringify((text.match(/\{\{\w+\}\}/g) || []).sort()) !== JSON.stringify((so[text].match(/\{\{\w+\}\}/g) || []).sort()));

console.log(`${used.size} texts in the code, ${Object.keys(so).length} Somali translations`);
if (missing.length) {
    console.log(`\nMissing Somali (${missing.length}):`);
    for (const [text, file] of missing) console.log(`  ${file}: ${JSON.stringify(text)}`);
}
if (badPlaceholders.length) {
    console.log(`\nPlaceholders differ (${badPlaceholders.length}):`);
    for (const text of badPlaceholders) console.log(`  ${JSON.stringify(text)} → ${JSON.stringify(so[text])}`);
}
// Labels looked up through a variable (t(label), t(course.level), tr(d)) are not found by the search above
if (unused.length) console.log(`\nOnly used through variables, or no longer shown (${unused.length}): ${unused.map((t) => JSON.stringify(t)).join(", ")}`);
process.exit(missing.length || badPlaceholders.length ? 1 : 0);
