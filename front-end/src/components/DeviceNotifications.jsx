import { useEffect, useState } from "react";
import { BellRing, BellOff, Loader2, Send, Smartphone } from "lucide-react";
import { disablePush, enablePush, pushEnabled, pushPermission, sendTestPush } from "../utils/devicePush.js";
import { useT } from "../i18n/online.js";

// Turn device notifications on or off for this browser.
//   compact: the small card in the notification bell (only shown while they are off)
const DeviceNotifications = ({ compact = false, onChange }) => {
    const t = useT();
    const [on, setOn] = useState(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);
    const permission = pushPermission();

    useEffect(() => {
        let cancelled = false;
        pushEnabled().then((v) => !cancelled && setOn(v)).catch(() => !cancelled && setOn(false));
        return () => { cancelled = true; };
    }, []);

    const toggle = async () => {
        setBusy(true);
        setMessage(null);
        const res = on ? await disablePush() : await enablePush();
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) {
            setOn(!on);
            onChange?.(!on);
        }
    };
    const test = async () => {
        setBusy(true);
        const res = await sendTestPush();
        setBusy(false);
        setMessage({ ok: res.success, text: res.success ? t("A test notification is on its way to your devices.") : res.message });
    };

    if (on === null) return compact ? null : <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-gray-400" /></div>;
    if (compact && (on || permission === "unsupported" || permission === "denied")) return null;

    if (compact) return (
        <div className="m-3 flex items-center gap-3 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 p-3 dark:from-blue-950/40 dark:to-indigo-950/30">
            <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg bg-blue-600 text-white"><BellRing className="h-4 w-4" /></span>
            <p className="min-w-0 flex-1 text-xs text-gray-700 dark:text-gray-300">{t("Get notifications on this device, even when the site is closed.")}</p>
            <button type="button" onClick={toggle} disabled={busy} className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : t("Turn on")}</button>
        </div>
    );

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-4 rounded-2xl border border-gray-200 p-4 dark:border-gray-800">
                <span className={`grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl ${on ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50" : "bg-gray-100 text-gray-500 dark:bg-gray-800"}`}>
                    {on ? <BellRing className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white"><Smartphone className="h-4 w-4 text-gray-400" /> {t("Notifications on this device")}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {permission === "unsupported" ? t("This browser cannot show notifications. On iPhone, add the site to the Home Screen first.")
                            : permission === "denied" ? t("Blocked in this browser. Allow notifications in the site settings (the padlock next to the address).")
                                : on ? t("New messages, grades, live classes and payments pop up on this device.") : t("Get alerts in the notification area, even when the site is closed.")}
                    </p>
                </div>
                {permission !== "unsupported" && permission !== "denied" && (
                    <button type="button" role="switch" aria-checked={on} onClick={toggle} disabled={busy} aria-label={t("Notifications on this device")}
                        className={`relative h-7 w-12 flex-shrink-0 rounded-full transition disabled:opacity-60 ${on ? "bg-emerald-500" : "bg-gray-300 dark:bg-gray-700"}`}>
                        <span className={`absolute top-0.5 grid h-6 w-6 place-items-center rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`}>{busy && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />}</span>
                    </button>
                )}
            </div>
            {on && <button type="button" onClick={test} disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><Send className="h-4 w-4" /> {t("Send a test notification")}</button>}
            {message && <p role="status" className={`rounded-xl px-3 py-2 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"}`}>{t(message.text)}</p>}
        </div>
    );
};

export default DeviceNotifications;
