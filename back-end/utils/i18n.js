import fs from "fs";
import path from "path";
import { AsyncLocalStorage } from "async_hooks";
import { fileURLToPath } from "url";
import { createTranslator } from "../../front-end/src/i18n/translate.js";

// Somali for the server's emails, with the website's own dictionary (front-end/src/i18n/locales/so/online.json),
// so a message reads the same in the inbox as on screen. API messages and in-app notifications are stored and sent
// in English and translated by the browser.

const here = path.dirname(fileURLToPath(import.meta.url));
const DICT = path.join(here, "..", "..", "front-end", "src", "i18n", "locales", "so", "online.json");

let translate = () => null;
try {
    translate = createTranslator(JSON.parse(fs.readFileSync(DICT, "utf8")));
} catch (error) {
    console.error("Somali dictionary not loaded; emails stay in English:", error.message);
}

export const LANGUAGES = ["so", "en"];

// The language of the request being handled (from the X-Language header the website sends)
const context = new AsyncLocalStorage();
export const requestLanguage = () => context.getStore()?.lang || null;
export const languageMiddleware = (req, res, next) => {
    const lang = String(req.headers["x-language"] || "").slice(0, 2);
    req.lang = LANGUAGES.includes(lang) ? lang : null;
    context.run({ lang: req.lang }, next);
};

// One line or sentence → Somali when it is known (unknown text, names and numbers stay as they are)
export const toSomali = (text) => translate(text) ?? text;

// A whole email body: each line on its own (blank lines and unknown lines stay as they are)
export const localizeText = (text, lang) =>
    lang === "so" && typeof text === "string" ? text.split("\n").map((line) => (line.trim() ? toSomali(line) : line)).join("\n") : text;
