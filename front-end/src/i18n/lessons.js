import { createElement, Fragment } from "react";
import { currentLanguage } from "./online.js";

/**
 * Somali / English for the course lessons. Each lesson file has:
 *   import SO from "…/i18n/locales/so/lessons/<course>.json";
 *   const L = lessonText(SO);
 * and every sentence is one call, with its inline elements as numbered tags:
 *   <p>{L("Use <0>if</0> to check a condition.", [(__c) => <code>{__c}</code>])}</p>
 * A part that is a function receives the (translated) words between its tags; any other part (code, an icon,
 * a value) is shown as it is. <N/> marks a part with no words of its own.
 * The Somali text keeps the same tags, wherever Somali word order puts them.
 * Text values shown in JSX ({item}, {step.title}) go through L.v(value).
 * Check the dictionaries with: node scripts/check-lessons.mjs
 */

const norm = (s) => s.replace(/\s+/g, " ").trim();
const TAG = /<(\d+)>([\s\S]*?)<\/\1>|<(\d+)\/>/g;

const reported = new Set();
const missingWarn = (text) => {
    if (import.meta.env?.DEV && !reported.has(text)) {
        reported.add(text);
        console.warn(`[i18n missing] ${JSON.stringify(text)}`);
    }
};

const render = (text, parts) => {
    if (!parts.length) return text;
    const out = [];
    let last = 0, m;
    TAG.lastIndex = 0;
    while ((m = TAG.exec(text))) {
        if (m.index > last) out.push(text.slice(last, m.index));
        const part = parts[Number(m[1] ?? m[3])];
        out.push(typeof part === "function" ? part(m[2] ?? "") : part);
        last = TAG.lastIndex;
    }
    if (last < text.length) out.push(text.slice(last));
    return createElement(Fragment, null, ...out);
};

export const lessonText = (so) => {
    // Somali for a sentence; the English sentence's leading and trailing spaces are kept (JSX can have them)
    const somali = (text) => {
        const key = norm(text);
        if (!key || !/[A-Za-z]{2,}/.test(key)) return text;
        const value = so[key];
        if (value === undefined) {
            missingWarn(key);
            return text;
        }
        return text.match(/^\s*/)[0] + value + text.match(/\s*$/)[0];
    };
    const L = (template, parts = []) => render(currentLanguage() === "so" ? somali(template) : template, parts);
    // A value shown in JSX: known texts are translated, anything else (numbers, elements, code) is unchanged
    L.v = (value) => {
        if (typeof value !== "string" || currentLanguage() !== "so") return value;
        const value2 = so[norm(value)];
        return value2 === undefined ? value : value.match(/^\s*/)[0] + value2 + value.match(/\s*$/)[0];
    };
    return L;
};
