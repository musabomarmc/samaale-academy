import { useEffect, useState } from "react";
import { Laptop, Smartphone, Loader2, LogOut, ShieldCheck, ShieldOff } from "lucide-react";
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

// 2-step sign-in: after the password, a 6-digit code emailed to them. Admins always have it; others choose.
// Changing it needs the password (the server checks it and emails the owner).
const TwoFactorCard = () => {
    const t = useT();
    const { user, SetTwoFactor } = useApi();
    const admin = user?.role === "admin";
    const on = admin || user?.security?.twoFactor === true;
    const [asking, setAsking] = useState(false);
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    const save = async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await SetTwoFactor(!on, password);
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) { setAsking(false); setPassword(""); }
    };

    return (
        <section className="rounded-2xl border border-gray-200 p-4 dark:border-gray-800 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-3">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${on ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"}`}>
                        {on ? <ShieldCheck className="h-5 w-5" /> : <ShieldOff className="h-5 w-5" />}
                    </span>
                    <div>
                        <h3 className="flex flex-wrap items-center gap-2 font-bold text-gray-900 dark:text-white">{t("2-step sign-in")}
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${on ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"}`}>{on ? t("On") : t("Off")}</span>
                        </h3>
                        <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                            {admin ? t("Admin accounts always sign in with a 6-digit code emailed to them.") : t("After your password, also enter a 6-digit code we email you. Someone who learns your password still cannot sign in.")}
                        </p>
                    </div>
                </div>
                {!admin && !asking && (
                    <button type="button" onClick={() => { setAsking(true); setMessage(null); }}
                        className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold ${on ? "border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800" : "bg-emerald-600 text-white hover:bg-emerald-700"}`}>
                        {on ? t("Turn off") : t("Turn on")}
                    </button>
                )}
            </div>
            {asking && (
                <form onSubmit={save} className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <label className="flex-1">
                        <span className="sr-only">{t("Your password")}</span>
                        <input type="password" autoComplete="current-password" autoFocus required value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("Enter your password to confirm")}
                            className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white" />
                    </label>
                    <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />} {on ? t("Turn off") : t("Turn on")}
                    </button>
                    <button type="button" onClick={() => { setAsking(false); setPassword(""); }} className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">{t("Cancel")}</button>
                </form>
            )}
            {message && <p role="status" className={`mt-3 text-sm ${message.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>{t(message.text)}</p>}
        </section>
    );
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
            <TwoFactorCard />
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
