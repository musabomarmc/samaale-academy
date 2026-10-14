// English → Somali with the dictionary in locales/so/online.json. Shared by the website and the server (emails),
// so a sentence reads the same on screen and in an inbox. No React here: the server imports this file too.
//
// The dictionary's keys are English texts. A key can hold {{placeholders}}; text that is already filled in
// ("Pay $40 by card") is matched against those templates ("Pay {{amount}} by card"). Values caught by a
// placeholder are translated as well when they are themselves known texts ("in 3 days", a plan name).
// Several sentences in one string are translated one by one when the whole string is not a known text.

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SENTENCE = /(?<=[.!?:])\s+(?=[A-Z0-9"“(«[$])/;

export const createTranslator = (dict) => {
    const templates = Object.keys(dict)
        .filter((key) => key.includes("{{"))
        // the template with the most fixed text wins
        .sort((a, b) => b.replace(/\{\{\w+\}\}/g, "").length - a.replace(/\{\{\w+\}\}/g, "").length)
        .map((key) => ({
            key,
            re: new RegExp(`^${escapeRe(key).replace(/\\\{\\\{\w+\\\}\\\}/g, "(.+?)")}$`, "s"),
            names: [...key.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]),
            // words of fixed text: a short template ("{{name}} courses") may not swallow a whole English sentence
            words: (key.replace(/\{\{\w+\}\}/g, " ").match(/[A-Za-z]{2,}/g) || []).length
        }));
    // A placeholder value that reads like an English phrase (several lowercase words), not a name, number or title
    const sentenceLike = (v) => (v.match(/\b[a-z]{2,}\b/g) || []).length >= 3;
    const cache = new Map();

    // A value caught by a placeholder: translated when it is a known text, kept as it is otherwise (names, titles…)
    const value = (raw, depth) => {
        if (raw in dict) return dict[raw];
        const trimmed = raw.trim();
        if (depth > 1 || trimmed.length < 3 || !/[A-Za-z]{2,}/.test(trimmed)) return raw;
        const found = translate(trimmed, depth + 1);
        return found === null ? raw : raw.replace(trimmed, found);
    };

    const fromTemplate = (text, depth) => {
        for (const { key, re, names, words } of templates) {
            const m = re.exec(text);
            if (!m) continue;
            if (words < 3 && m.slice(1).some(sentenceLike)) continue;
            const vars = Object.fromEntries(names.map((name, i) => [name, value(m[i + 1], depth)]));
            return dict[key].replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "");
        }
        return null;
    };

    // Somali for an English text, or null when it is not known
    const translate = (text, depth = 0) => {
        if (typeof text !== "string") return null;
        if (text in dict) return dict[text];
        if (text.length > 2000 || !/[A-Za-z]{2,}/.test(text)) return null;
        const cacheKey = `${depth}:${text}`;
        if (cache.has(cacheKey)) return cache.get(cacheKey);
        let result = fromTemplate(text, depth);
        if (result === null && depth === 0) {
            const parts = text.split(SENTENCE);
            if (parts.length > 1) {
                const done = parts.map((part) => (part in dict ? dict[part] : fromTemplate(part, depth)));
                if (done.some((d) => d !== null)) result = done.map((d, i) => d ?? parts[i]).join(" ");
            }
        }
        cache.set(cacheKey, result);
        return result;
    };

    return translate;
};
