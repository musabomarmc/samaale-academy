import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Mail, MonitorSmartphone, Smartphone } from "lucide-react";
import DeviceNotifications from "../../components/DeviceNotifications.jsx";
import { useT, formatDate } from "../../i18n/online.js";

// Settings → Notifications: device notifications for this browser, and the other devices that get them
const NotificationsTab = () => {
    const t = useT();
    const [devices, setDevices] = useState(null);
    const [round, setRound] = useState(0);

    useEffect(() => {
        let cancelled = false;
        fetch("/api/push/devices", { credentials: "include" }).then((r) => r.json()).then((res) => !cancelled && setDevices(res.success ? res.data : [])).catch(() => !cancelled && setDevices([]));
        return () => { cancelled = true; };
    }, [round]);

    return (
        <div className="space-y-8">
            <section>
                <h3 className="font-bold text-gray-900 dark:text-white">{t("This device")}</h3>
                <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">{t("Notifications pop up in your phone's or computer's notification area, even when the site is closed.")}</p>
                <DeviceNotifications onChange={() => setRound((n) => n + 1)} />
            </section>

            {devices?.length > 0 && (
                <section>
                    <h3 className="font-bold text-gray-900 dark:text-white">{t("Devices that get notifications")}</h3>
                    <ul className="mt-3 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
                        {devices.map((d) => (
                            <li key={d._id} className="flex items-center gap-3 px-4 py-3">
                                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gray-100 text-gray-500 dark:bg-gray-800">{/Android|iPhone/.test(d.device) ? <Smartphone className="h-4 w-4" /> : <MonitorSmartphone className="h-4 w-4" />}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-semibold text-gray-900 dark:text-white">{d.device}</span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">{t("Since {{date}}", { date: formatDate(d.createdAt, { day: true, month: "short", year: true }) })}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{t("To stop them on another device, open Settings there and switch them off.")}</p>
                </section>
            )}

            <section className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/50">
                    <p className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white"><Bell className="h-4 w-4 text-blue-600" /> {t("In the website")}</p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{t("Every notification is also kept under the bell at the top of the page.")}</p>
                    <Link to="/notifications" className="mt-2 inline-block text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("See all notifications →")}</Link>
                </div>
                <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/50">
                    <p className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white"><Mail className="h-4 w-4 text-emerald-600" /> {t("By email")}</p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{t("Important messages (acceptance, payments, password) are also emailed to you.")}</p>
                </div>
            </section>
        </div>
    );
};

export default NotificationsTab;
