import { createElement, Fragment, useCallback } from "react";
import { useTranslation } from "react-i18next";
import i18n from "./index.js";
import SO from "./locales/so/online.json";
import { createTranslator } from "./translate.js";

// Somali / English for the whole site (the file is still called online.json: it started with the Online program).
// The English text is the key: t("Available courses") shows "Koorsooyinka la heli karo" in Somali and the
// English text itself in English (or when a Somali translation is missing). Values can use {{name}} placeholders:
//   t("Lesson {{n}} of {{total}}", { n: 2, total: 8 })
// Text that is already filled in (a message from the server, a stored notification) is matched against those
// templates, so t("Pay $40 by card") finds "Pay {{amount}} by card" and keeps "$40".
// Check that every key has a Somali translation with: node scripts/check-somali.mjs

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const toPattern = (template, group) => new RegExp(`^${escapeRe(template).replace(/\\\{\\\{\w+\\\}\\\}/g, group)}$`, "s");

// In development, report English texts that have no Somali translation yet (once each).
// Text that is already Somali (a label translated twice) is not reported.
const SOMALI_VALUES = new Set(Object.values(SO));
// Somali texts with their {{placeholders}} filled in, e.g. "Aan la akhrin (3)"
// (only values with real words besides their placeholders: "{{from}}" alone would match any sentence)
const SOMALI_PATTERNS = Object.values(SO).filter((v) => v.includes("{{") && /[A-Za-z]{3,}/.test(v.replace(/\{\{\w+\}\}/g, ""))).map((v) => toPattern(v, ".+"));
const isSomaliText = (text) => SOMALI_VALUES.has(text) || SOMALI_PATTERNS.some((re) => re.test(text));

// Filled-in text (server messages, stored notifications) → Somali, or null (see translate.js)
const translateFilled = createTranslator(SO);

const reported = new Set();
// Content people typed themselves (course titles, lesson names…): shown as written, never reported as missing
const VERBATIM = new Set();
export const verbatim = (text) => {
    if (typeof text === "string" && text) VERBATIM.add(text);
    return text;
};
const lookup = (text, filled) => {
    if (text in SO) return SO[text];
    if (typeof text !== "string" || VERBATIM.has(text)) return text;
    const fromTemplate = filled ? translateFilled(text) : null;
    if (fromTemplate !== null) return fromTemplate;
    if (import.meta.env?.DEV && /[A-Za-z]{2,}/.test(text) && !reported.has(text) && !isSomaliText(text)) {
        reported.add(text);
        console.warn(`[i18n missing] ${JSON.stringify(text)}`);
    }
    return text;
};

const fill = (text, vars) => (vars ? text.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] ?? "")) : text);
const isSomali = (lang) => String(lang || "").startsWith("so");

export const currentLanguage = () => (isSomali(i18n.resolvedLanguage || i18n.language) ? "so" : "en");

// Outside components (labels built in plain functions)
export const tr = (text, vars) => fill(currentLanguage() === "so" ? lookup(text, !vars) : text, vars);

// Inside components: re-renders when the language changes
export const useT = () => {
    const { i18n: instance } = useTranslation();
    const so = isSomali(instance.resolvedLanguage || instance.language);
    return useCallback((text, vars) => fill(so ? lookup(text, !vars) : text, vars), [so]);
};

/**
 * A translated sentence with links or bold words inside it. Mark them with tags; each tag's function draws it:
 *   rich(t("Sent to <b>{{email}}</b>. It expires in 10 minutes.", { email }), { b: (text) => <strong>{text}</strong> })
 * The translation keeps the same tags, wherever the language puts them.
 */
export const rich = (text, tags) => {
    const parts = [];
    const re = /<(\w+)>(.*?)<\/\1>/gs;
    let last = 0, m;
    while ((m = re.exec(text))) {
        if (m.index > last) parts.push(text.slice(last, m.index));
        parts.push(tags[m[1]] ? tags[m[1]](m[2]) : m[2]);
        last = re.lastIndex;
    }
    if (last < text.length) parts.push(text.slice(last));
    return createElement(Fragment, null, ...parts);
};

// Every API request says which language the person reads, so the server writes their emails in it
export const languageHeaders = () => ({ "X-Language": currentLanguage() });

// Server replies are written in English; show their message in the reader's language
export const localizeResponse = (data) => (data && typeof data.message === "string" ? { ...data, message: tr(data.message), messageEn: data.message } : data);

// Locale for dates and numbers ("so-SO" prints Somali month names)
export const dateLocale = () => (currentLanguage() === "so" ? "so-SO" : undefined);

// Browsers do not all ship Somali month names, so Somali dates are put together here
const SO_MONTHS = ["Jannaayo", "Febraayo", "Maarso", "Abriil", "May", "Juun", "Luulyo", "Ogost", "Sebtembar", "Oktoobar", "Nofembar", "Desembar"];
const SO_MONTHS_SHORT = ["Jan", "Feb", "Mar", "Abr", "May", "Jun", "Luu", "Ogs", "Seb", "Okt", "Nof", "Des"];

/**
 * formatDate(date, { day, month: "short" | "long", year, time, timeZone })
 *   English: the browser's format ("Sep 25, 2026"); Somali: "25 Seb 2026", "Oktoobar 2026", "25 Seb 2026, 18:30"
 */
export const formatDate = (value, { day = false, month = "short", year = false, time = false, timeZone } = {}) => {
    const date = new Date(value);
    if (isNaN(date)) return "";
    if (currentLanguage() !== "so") {
        return date.toLocaleString(undefined, {
            ...(day && { day: "numeric" }), ...(month && { month }), ...(year && { year: "numeric" }),
            ...(time && { hour: "2-digit", minute: "2-digit" }), ...(timeZone && { timeZone })
        });
    }
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", ...(timeZone && { timeZone }) })
        .formatToParts(date).map((p) => [p.type, p.value]));
    const m = Number(parts.month) - 1;
    const text = [day && String(Number(parts.day)), month && (month === "long" ? SO_MONTHS[m] : SO_MONTHS_SHORT[m]), year && parts.year].filter(Boolean).join(" ");
    return time ? `${text}, ${parts.hour}:${parts.minute}` : text;
};

// Keep <html lang> in step so screen readers pronounce the page correctly
const syncHtmlLang = (lang) => { if (typeof document !== "undefined") document.documentElement.lang = isSomali(lang) ? "so" : "en"; };
syncHtmlLang(i18n.language);
i18n.on("languageChanged", syncHtmlLang);

// Content that may be people's own data (stored notifications, roadmap steps, job titles): known texts are
// translated, anything else (names, course titles) is shown as it is, without a "missing translation" warning
export const quiet = (text) => (currentLanguage() === "so" && typeof text === "string" ? SO[text] ?? translateFilled(text) ?? text : text);
