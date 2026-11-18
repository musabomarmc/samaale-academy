import { useEffect, useState } from "react";
import { Laptop, Smartphone, Loader2, LogOut, ShieldCheck } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { useT, rich, formatDate, tr } from "../../i18n/online.js";

const isPhone = (device = "") => /iPhone|Android|iPad/.test(device);

const ago = (date) => {
    const minutes = Math.round((Date.now() - new Date(date)) / 60000);
    if (minutes < 2) return tr("Active now");
    if (minutes < 60) return tr("Active {{n}} minutes ago", { n: minutes });
    const hours = Math.round(minutes / 60);
    if (hours < 24) return hours === 1 ? tr("Active 1 hour ago") : tr("Active {{n}} hours ago", { n: hours });
    const days = Math.round(hours / 24);
    return days === 1 ? tr("Active 1 day ago") : tr("Active {{n}} days ago", { n: days });
};

// Devices signed in to this account (the limit is MAX_DEVICES on the server)
const DevicesTab = () => {
    const t = useT();
    const { ListSessions, RemoveSession, RemoveOtherSessions } = useApi();
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(null);
    const [message, setMessage] = useState(null);

    const load = () => ListSessions().then(setResult);
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const run = async (id, action) => {
        setBusy(id);
        const res = await action();
        setBusy(null);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) load();
    };

    const sessions = result?.data || [];
    const others = sessions.filter((s) => !s.current);

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t("Signed-in devices")}</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{rich(t("Your account can be signed in on up to <b>{{n}} devices</b> at the same time. Signing in on another device signs out the one you used longest ago.", { n: result?.limit ?? 2 }), { b: (x) => <strong>{x}</strong> })}</p>
            </div>

            {message && (
                <p role="status" className={`p-3 rounded-xl text-sm ${message.ok ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300" : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400"}`}>{t(message.text)}</p>
            )}

            {!result ? (
                <div className="flex justify-center py-6 sm:py-10"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>
            ) : (
                <>
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <ShieldCheck className="h-4 w-4 text-emerald-500" />
                        {t("{{n}} of {{total}} devices in use", { n: sessions.length, total: result.limit })}<span className="flex gap-1 ml-1" aria-hidden>
                            {Array.from({ length: result.limit || 0 }, (_, i) => (
                                <span key={i} className={`h-2 w-6 rounded-full ${i < sessions.length ? "bg-blue-500" : "bg-gray-200 dark:bg-gray-700"}`} />
                            ))}
                        </span>
                    </div>

                    <ul className="divide-y divide-gray-100 dark:divide-gray-800 rounded-2xl border border-gray-200 dark:border-gray-800">
                        {sessions.map((s) => {
                            const Icon = isPhone(s.device) ? Smartphone : Laptop;
                            return (
                                <li key={s.id} className="flex items-center gap-4 p-4">
                                    <span className={`p-2.5 rounded-xl ${s.current ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400" : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"}`}>
                                        <Icon className="h-5 w-5" />
                                    </span>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 dark:text-white flex flex-wrap items-center gap-2">
                                            {s.device}
                                            {s.current && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">{t("This device")}</span>}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {s.current ? t("Active now") : ago(s.lastSeenAt)} · {t("Signed in {{date}}", { date: formatDate(s.signedInAt, { day: true, year: true }) })}{s.ip ? ` · ${s.ip}` : ""}
                                        </p>
                                    </div>
                                    {!s.current && (
                                        <button type="button" disabled={busy === s.id} onClick={() => run(s.id, () => RemoveSession(s.id))}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50">
                                            {busy === s.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />} {t("Sign out")}</button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>

                    {others.length > 0 && (
                        <button type="button" disabled={busy === "all"} onClick={() => run("all", RemoveOtherSessions)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50">
                            <LogOut className="h-4 w-4" /> {t("Sign out all other devices")}</button>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("Don't recognise a device? Sign it out and change your password.")}</p>
                </>
            )}
        </div>
    );
};

export default DevicesTab;
