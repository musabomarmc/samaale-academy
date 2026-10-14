import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Import translation files
import translationEN from './locales/en/translation.json';
import translationSO from './locales/so/translation.json';

const resources = {
    en: {
        translation: translationEN,
    },
    so: {
        translation: translationSO,
    },
};

i18n
    .use(LanguageDetector) //Auto-detects user's browser language
    .use(initReactI18next) //It's a React adapter that gives i18n the ability to use React Hooks (like useTranslation).
    .init({
        resources, //All translation data (JSON files)
        fallbackLng: 'en', //Default language if translation is missing Example: If 'es' translation missing for "hello", shows English "hello"
        //debug: true, // Shows console logs for debugging Logs: "i18next: languageChanged en" when language changes

        detection: {
            order: ['localStorage', 'navigator', 'htmlTag'],
            caches: ['localStorage'], //Save selected language in localStorage
        },
    });

// A language the visitor picked themselves (navbar or Settings) wins over the academy's default language
const CHOSEN_KEY = "languageChosen";
export const chooseLanguage = (code) => {
    try { localStorage.setItem(CHOSEN_KEY, "1"); } catch { /* storage unavailable */ }
    return i18n.changeLanguage(code);
};
// Also true for visitors who switched language before this flag existed: the language remembered in this
// browser differs from the browser's own language, so they must have picked it
export const languageWasChosen = () => {
    try {
        if (localStorage.getItem(CHOSEN_KEY) === "1") return true;
        const stored = (localStorage.getItem("i18nextLng") || "").slice(0, 2);
        const browser = (navigator.language || "").slice(0, 2);
        return Boolean(stored && browser && stored !== browser);
    } catch { return false; }
};

export default i18n;