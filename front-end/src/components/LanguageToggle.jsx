import { useTranslation } from "react-i18next";
import { Languages } from "lucide-react";
import { chooseLanguage } from "../i18n/index.js";
import { useT } from "../i18n/online.js";

const OPTIONS = [
    { code: "en", short: "EN", name: "English" },
    { code: "so", short: "SO", name: "Af-Soomaali" }
];

// EN | SO switch in the navbar. The choice is remembered in this browser (i18next stores it).
// className sets the display (e.g. "hidden sm:inline-flex" in the navbar)
const LanguageToggle = ({ className = "inline-flex" }) => {
    const t = useT();
    const { i18n } = useTranslation();
    const current = String(i18n.resolvedLanguage || i18n.language || "en").startsWith("so") ? "so" : "en";

    return (
        <div role="group" aria-label={t("Language / Luqadda")} className={`items-center rounded-xl bg-gray-100 p-0.5 dark:bg-gray-800 ${className}`}>
            <Languages className="mx-1.5 hidden h-4 w-4 text-gray-400 2xl:block" aria-hidden />
            {OPTIONS.map(({ code, short, name }) => (
                <button key={code} type="button" lang={code} onClick={() => chooseLanguage(code)} aria-pressed={current === code} title={name}
                    className={`rounded-lg px-2 py-1 text-xs font-bold tracking-wide transition ${current === code ? "bg-white text-blue-700 shadow-sm dark:bg-gray-950 dark:text-blue-300" : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}>
                    <span aria-hidden>{short}</span><span className="sr-only">{name}</span>
                </button>
            ))}
        </div>
    );
};

export default LanguageToggle;
