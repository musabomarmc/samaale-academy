import { Sun, Moon, Monitor, Globe, Check } from 'lucide-react';
import { useTheme } from "../../../context/theme.context.jsx";
import LanguageSwitcher from "../../../components/LanguageSwitcher.jsx";
import { useT, tr } from "../../../i18n/online.js";

const THEMES = [
    {
        id: 'light',
        get label() { return tr("Light"); },
        Icon: Sun,
        iconClass: 'text-amber-500'
    },
    {
        id: 'dark',
        get label() { return tr("Dark"); },
        Icon: Moon,
        iconClass: 'text-indigo-500 dark:text-indigo-300'
    },
    {
        id: 'system',
        get label() { return tr("System"); },
        Icon: Monitor,
        iconClass: 'text-blue-500',
        get hint() { return tr("Matches your device"); }
    },
];

const GeneralTab = () => {
    const t = useT();
    const { theme, setTheme } = useTheme();

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t("Appearance")}</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t("Choose how Samaale Academy looks on this device.")}</p>
                <div role="radiogroup" aria-label={t("Theme")} className="grid grid-cols-3 gap-3 mt-4">
                    {THEMES.map(({ id, label, Icon, iconClass, hint }) => {
                        const selected = theme === id;
                        return (
                            <button
                                key={id}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                onClick={() => setTheme(id)}
                                className={`relative flex flex-col items-center gap-2 p-4 sm:p-6 rounded-2xl border-2 transition ${
                                    selected
                                        ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40'
                                        : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                                }`}
                            >
                                {selected && <Check className="absolute top-2 right-2 h-4 w-4 text-blue-600 dark:text-blue-400" />}
                                <Icon size={28} className={iconClass} />
                                <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">{t(label)}</span>
                                {hint && <span className="text-[11px] text-gray-500 dark:text-gray-400 hidden sm:block">{t(hint)}</span>}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2"><Globe size={18} className="text-gray-400" /> {t("Language")}</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-4">{t("Choose your preferred language.")}</p>
                <LanguageSwitcher />
            </div>
        </div>
    );
};

export default GeneralTab;
