/* eslint-disable react-refresh/only-export-components */
import { Link } from "react-router-dom";
import Avatar from "../../components/Avatar.jsx";
import { displayName, roleLabel } from "../../utils/roles.js";
import { tr, useT, quiet } from "../../i18n/online.js";

export const greeting = () => {
    const hour = new Date().getHours();
    return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
};

export const Page = ({ children }) => (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">{children}</div>
);

// Greeting banner at the top of every dashboard
export const WelcomeHeader = ({ user, subtitle, tagline, children }) => {
    const t = useT();

    return (
        <section className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white">
            <div aria-hidden className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl" />
            <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
                <Avatar user={user} size="lg" className="ring-4 ring-white/10" />
                <div className="flex-1 min-w-0">
                    <p className="text-sm text-blue-200/80">{tr(greeting())},</p>
                    <h1 className="text-2xl sm:text-3xl font-extrabold truncate">{displayName(user)}</h1>
                    <p className="text-sm text-blue-100/70 mt-1">
                        <span className="inline-block px-2 py-0.5 rounded-full bg-white/10 text-xs font-semibold text-white mr-2">{roleLabel(user)}</span>
                        {quiet(subtitle)}
                    </p>
                    {tagline && <p className="mt-2 font-serif italic text-emerald-300">{t(tagline)}</p>}
                </div>
                {children && <div className="flex flex-wrap gap-2">{children}</div>}
            </div>
        </section>
    );
};

const TONES = {
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",
    green: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
    violet: "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
};

export const StatCard = ({ Icon, label, value, hint, tone = "blue", to }) => {
    const t = useT();
    const body = (
        <>
            <span className={`inline-flex p-2.5 rounded-xl ${TONES[tone]}`}><Icon className="h-5 w-5" /></span>
            <p className="mt-4 text-3xl font-extrabold text-gray-900 dark:text-white">{value}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{t(label)}</p>
            {hint && <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{t(hint)}</p>}
        </>
    );
    const className = "block rounded-2xl p-5 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800";
    return to
        ? <Link to={to} className={`${className} hover:border-blue-300 dark:hover:border-blue-800 hover:shadow-md transition`}>{body}</Link>
        : <div className={className}>{body}</div>;
};

export const Panel = ({ title, action, children, className = "" }) => {
    const t = useT();

    return (
        <section className={`rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 ${className}`}>
            {(title || action) && (
                <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-100 dark:border-gray-800">
                    <h2 className="font-bold text-gray-900 dark:text-white">{t(title)}</h2>
                    {action}
                </div>
            )}
            <div className="p-5">{children}</div>
        </section>
    );
};

export const InfoRow = ({ label, value }) => {
    const t = useT();

    return (
        <div className="flex justify-between gap-4 py-2.5 border-b border-gray-100 dark:border-gray-800 last:border-0 text-sm">
            <dt className="text-gray-500 dark:text-gray-400">{t(label)}</dt>
            <dd className="text-gray-900 dark:text-gray-100 font-medium text-right">{value || "—"}</dd>
        </div>
    );
};

export const EmptyState = ({ Icon, title, text, action }) => {
    const t = useT();

    return (
        <div className="text-center py-12 px-4">
            <Icon className="h-10 w-10 mx-auto text-gray-300 dark:text-gray-700" />
            <p className="mt-3 font-semibold text-gray-900 dark:text-white">{t(title)}</p>
            {text && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t(text)}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
};
