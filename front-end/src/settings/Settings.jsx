import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bell, ChevronRight, Info, MonitorSmartphone, Palette, UserCircle2, UserCog } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { displayName, roleLabel } from "../utils/roles.js";
import GeneralTab from "./tabs/GeneralTab";
import NotificationsTab from "./tabs/NotificationsTab";
import DevicesTab from "./tabs/DevicesTab";
import AccountTab from "./tabs/AccountTab";
import AboutTab from "./tabs/AboutTab";
import { useT } from "../i18n/online.js";

// Settings: how the site looks and behaves for you (your profile has its own page: /profile)
const SECTIONS = [
    { id: "general", label: "Appearance & language", text: "Theme and language", Icon: Palette, tone: "from-amber-400 to-orange-500", Tab: GeneralTab },
    { id: "notifications", label: "Notifications", text: "Alerts on this device", Icon: Bell, tone: "from-blue-500 to-indigo-500", Tab: NotificationsTab },
    { id: "devices", label: "Security & devices", text: "Where you are signed in", Icon: MonitorSmartphone, tone: "from-emerald-500 to-teal-500", Tab: DevicesTab },
    { id: "account", label: "Account", text: "Password, sign out, delete", Icon: UserCog, tone: "from-rose-500 to-pink-500", Tab: AccountTab },
    { id: "about", label: "About", text: "Samaale Academy", Icon: Info, tone: "from-slate-500 to-slate-700", Tab: AboutTab }
];

const Settings = ({ initialTab = "general" }) => {
    const t = useT();
    const { user } = useApi();
    const [params, setParams] = useSearchParams();
    const [active, setActive] = useState(params.get("tab") || initialTab);
    const section = SECTIONS.find((s) => s.id === active) || SECTIONS[0];

    // ?tab=… keeps the section in the address (links from emails and other pages)
    useEffect(() => {
        if (params.get("tab") !== section.id) setParams({ tab: section.id }, { replace: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [section.id]);

    return (
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
            <div className="mb-6">
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{t("Settings")}</h1>
                <p className="mt-1 text-gray-500 dark:text-gray-400">{t("Make Samaale Academy work the way you like.")}</p>
            </div>

            <div className="grid items-start gap-6 md:grid-cols-[17rem_minmax(0,1fr)]">
                <aside className="space-y-3 md:sticky md:top-24">
                    {/* who is signed in, with a link to the profile page */}
                    {user && (
                        <Link to="/profile" className="group flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-white p-3 transition hover:border-blue-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-blue-900">
                            <Avatar user={user} size="md" />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-bold text-gray-900 dark:text-white">{displayName(user)}</span>
                                <span className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400"><UserCircle2 className="h-3.5 w-3.5" /> {t("View profile")} · {roleLabel(user)}</span>
                            </span>
                            <ChevronRight className="h-4 w-4 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
                        </Link>
                    )}
                    <nav aria-label={t("Settings sections")} className="flex gap-1 overflow-x-auto rounded-2xl border border-gray-200/80 bg-white p-1.5 scrollbar-none md:flex-col dark:border-gray-800 dark:bg-gray-900">
                        {SECTIONS.map((s) => {
                            const on = s.id === section.id;
                            return (
                                <button key={s.id} type="button" onClick={() => setActive(s.id)} aria-current={on ? "page" : undefined}
                                    className={`flex flex-shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left transition md:flex-shrink ${on ? "bg-gray-100 dark:bg-gray-800" : "hover:bg-gray-50 dark:hover:bg-gray-800/60"}`}>
                                    <span className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-gradient-to-br ${s.tone} text-white shadow-sm`}><s.Icon className="h-4 w-4" /></span>
                                    <span className="min-w-0">
                                        <span className={`block whitespace-nowrap text-sm font-semibold ${on ? "text-gray-900 dark:text-white" : "text-gray-700 dark:text-gray-300"}`}>{t(s.label)}</span>
                                        <span className="hidden truncate text-xs text-gray-500 md:block dark:text-gray-400">{t(s.text)}</span>
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                </aside>

                <section className="min-w-0 overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                    <header className="flex items-center gap-4 border-b border-gray-100 px-5 py-5 sm:px-8 dark:border-gray-800">
                        <span className={`grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${section.tone} text-white shadow-md`}><section.Icon className="h-6 w-6" /></span>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t(section.label)}</h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t(section.text)}</p>
                        </div>
                    </header>
                    <div className="p-5 sm:p-8"><section.Tab key={section.id} /></div>
                </section>
            </div>
        </div>
    );
};

export default Settings;
