import { RefreshCw, X } from "lucide-react";
import { applyUpdate, dismissUpdate, useAppState } from "../utils/pwa.js";
import { useT } from "../i18n/online.js";

// "A new version is ready": shown when a new version of the website has been downloaded in the background
const AppUpdate = () => {
    const t = useT();
    const { updateReady } = useAppState();
    if (!updateReady) return null;
    return (
        <div role="status" className="fixed inset-x-3 bottom-3 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-blue-200 bg-white p-3 pl-4 shadow-2xl shadow-blue-950/20 dark:border-blue-900 dark:bg-gray-900 sm:bottom-5">
            <RefreshCw className="h-5 w-5 shrink-0 text-blue-600 dark:text-sky-400" />
            <p className="min-w-0 flex-1 text-sm font-medium text-gray-800 dark:text-gray-100">{t("A new version of Samaale Academy is ready.")}</p>
            <button type="button" onClick={applyUpdate} className="shrink-0 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-blue-700">{t("Update")}</button>
            <button type="button" onClick={dismissUpdate} aria-label={t("Later")} className="shrink-0 rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"><X className="h-4 w-4" /></button>
        </div>
    );
};

export default AppUpdate;
