// Somali for the course lessons: every L("…") sentence and every text shown through L.v() should have a translation
// in src/i18n/locales/so/lessons/<course>.json, with the same <N> tags as the English.
//   node scripts/check-lessons.mjs            → report
//   node scripts/check-lessons.mjs --todo     → also write the missing texts to scripts/lessons-todo.json
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { parse } from "@babel/parser";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const COURSES = { "JavaScript course": "javascript", "Nodejs course": "nodejs", "React Native course": "react-native", "React js Course": "reactjs" };
const norm = (s) => s.replace(/\s+/g, " ").trim();
const words = (s) => /[A-Za-z]{2,}/.test(s);
const looksLikeCode = (s) => /[{};=<>]|=>|\(\)|^\s*(npm|npx|cd|git|node|yarn|import|export|const|let|function|return)\b|\n|^[\w./-]+$|\.\w+\(/.test(s);
const tagsOf = (s) => [...s.matchAll(/<(\/?)(\d+)(\/?)>/g)].map((m) => m[0]).sort().join(" ");

// Walks any babel node
const walk = (node, visit, parent = null) => {
    if (!node || typeof node.type !== "string") return;
    if (visit(node, parent) === false) return;
    for (const key of Object.keys(node)) {
        if (key === "loc" || key === "start" || key === "end" || key === "extra") continue;
        const v = node[key];
        if (Array.isArray(v)) v.forEach((c) => walk(c, visit, node));
        else if (v && typeof v.type === "string") walk(v, visit, node);
    }
};
const isCodeEl = (el) => {
    const name = el.openingElement?.name?.name;
    const cls = el.openingElement?.attributes?.find((a) => a.name?.name === "className")?.value?.value || "";
    return ["code", "pre", "kbd", "samp", "var"].includes(name) || /\bfont-mono\b/.test(cls);
};

let missingTotal = 0, badTotal = 0, total = 0;
const todo = {};
for (const [dir, course] of Object.entries(COURSES)) {
    const dictFile = path.join(ROOT, "src/i18n/locales/so/lessons", `${course}.json`);
    const so = JSON.parse(fs.readFileSync(dictFile, "utf8"));
    const needed = new Map(); // key → file
    const lessonDir = path.join(ROOT, "src/pages/Courses", dir, "Lessons");
    for (const file of fs.readdirSync(lessonDir).filter((f) => f.endsWith(".jsx"))) {
        const ast = parse(fs.readFileSync(path.join(lessonDir, file), "utf8"), { sourceType: "module", plugins: ["jsx"] });
        walk(ast.program, (node, parent) => {
            if (node.type === "JSXElement" && isCodeEl(node)) return false;
            // L("sentence", …) and L.v("text")
            if (node.type === "CallExpression" && node.arguments[0]?.type === "StringLiteral" &&
                ((node.callee.type === "Identifier" && node.callee.name === "L") || (node.callee.type === "MemberExpression" && node.callee.object.name === "L"))) {
                const key = norm(node.arguments[0].value);
                if (words(key)) needed.set(key, file);
            }
            // texts chosen in L.v(…): L.v(copied ? "✓ Copied!" : "Copy")
            if (node.type === "CallExpression" && node.callee.type === "MemberExpression" && node.callee.object.name === "L" && node.arguments[0]?.type !== "StringLiteral") {
                // only the texts that can be shown (not the condition: copied === "switch-example")
                const shown = (e) => e?.type === "ConditionalExpression" ? [...shown(e.consequent), ...shown(e.alternate)]
                    : e?.type === "LogicalExpression" ? shown(e.right) : e?.type === "StringLiteral" ? [e.value] : [];
                for (const text of shown(node.arguments[0])) if (words(text)) needed.set(norm(text), file);
            }
            // data strings that may be shown through L.v(item): phrases anywhere, single words in lists
            if (node.type === "StringLiteral" && parent && !["ImportDeclaration", "JSXAttribute", "CallExpression"].includes(parent.type)) {
                const s = norm(node.value);
                const listWord = parent.type === "ArrayExpression" && /^[A-Z][A-Za-z]+$/.test(s);
                if (words(s) && (listWord || (s.includes(" ") && !looksLikeCode(node.value)))) needed.set(s, file);
            }
        });
    }
    const missing = [...needed].filter(([k]) => so[k] === undefined);
    const bad = [...needed].filter(([k]) => so[k] !== undefined && tagsOf(k) !== tagsOf(so[k]));
    const unused = Object.keys(so).filter((k) => !needed.has(k));
    total += needed.size; missingTotal += missing.length; badTotal += bad.length;
    console.log(`${course}: ${needed.size} texts, ${missing.length} missing, ${bad.length} with different tags, ${unused.length} unused`);
    for (const [k, f] of bad) console.log(`  tags differ (${f}): ${JSON.stringify(k)}\n    → ${JSON.stringify(so[k])}`);
    if (missing.length) todo[course] = Object.fromEntries(missing.map(([k, f]) => [k, f]));
}
console.log(`\n${total} lesson texts, ${missingTotal} missing, ${badTotal} with different tags`);
if (process.argv.includes("--todo")) fs.writeFileSync(path.join(ROOT, "scripts/lessons-todo.json"), JSON.stringify(todo, null, 2));
process.exit(missingTotal || badTotal ? 1 : 0);
