import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, BellOff, CheckCheck } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { NotificationIcon, timeAgo } from "./notificationKit.jsx";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useT, quiet } from "../i18n/online.js";
import DeviceNotifications from "./DeviceNotifications.jsx";

const POLL_MS = 60000;

// The bell in the navbar: unread count, the latest notifications, mark as read
const NotificationBell = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [open, setOpen] = useState(false);
    const [list, setList] = useState(null);
    const [unread, setUnread] = useState(0);
    const [now, setNow] = useState(() => Date.now());
    const ref = useRef(null);
    const live = useLiveRound(false);

    const load = useCallback(async () => {
        const res = await OnlineRequest("/notifications?limit=8", { method: "GET" });
        if (res.success) {
            setList(res.data);
            setUnread(res.unread);
            setNow(Date.now());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Refresh on every page change, every minute, and when the tab comes back into view
    useEffect(() => {
        let cancelled = false;
        const run = () => !cancelled && document.visibilityState === "visible" && load();
        run();
        const timer = setInterval(run, POLL_MS);
        document.addEventListener("visibilitychange", run);
        return () => {
            cancelled = true;
            clearInterval(timer);
            document.removeEventListener("visibilitychange", run);
        };
    }, [load, pathname, live]);

    useEffect(() => {
        if (!open) return;
        const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
        const onKey = (e) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const [lastPath, setLastPath] = useState(pathname);
    if (pathname !== lastPath) {
        setLastPath(pathname);
        setOpen(false);
    }

    const openItem = (n) => {
        if (!n.readAt) {
            OnlineRequest(`/notifications/${n._id}/read`, { method: "PATCH" });
            setList((items) => items.map((x) => (x._id === n._id ? { ...x, readAt: new Date().toISOString() } : x)));
            setUnread((u) => Math.max(0, u - 1));
        }
        setOpen(false);
        if (n.link) navigate(n.link);
    };
    const readAll = async () => {
        await OnlineRequest("/notifications/read-all");
        setList((items) => items?.map((x) => ({ ...x, readAt: x.readAt || new Date().toISOString() })));
        setUnread(0);
    };

    return (
        <div ref={ref} className="relative">
            <button type="button" onClick={() => { setOpen(!open); if (!open) load(); }} aria-expanded={open}
                aria-label={unread ? t("Notifications, {{unread}} unread", { unread }) : t("Notifications")}
                className="relative rounded-xl p-2.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white">
                <Bell className={`h-5 w-5 ${unread ? "origin-top animate-[bell_1.2s_ease-in-out_1]" : ""}`} />
                {unread > 0 && (
                    <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-gray-950">
                        {unread > 99 ? "99+" : unread}
                    </span>
                )}
            </button>

            {open && (
                <div className="animate-fade-in fixed inset-x-3 top-[68px] z-50 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
                    <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                        <p className="font-bold text-gray-900 dark:text-white">{t("Notifications")}{unread > 0 && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600 dark:bg-red-950/50 dark:text-red-300">{t("{{n}} new", { n: unread })}</span>}</p>
                        {unread > 0 && <button type="button" onClick={readAll} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"><CheckCheck className="h-3.5 w-3.5" /> {t("Mark all as read")}</button>}
                    </div>
                    {/* offer device notifications while they are off on this device */}
                    <DeviceNotifications compact />
                    <ul className="max-h-[60vh] overflow-y-auto">
                        {!list ? (
                            <li className="px-4 py-5 sm:py-8 text-center text-sm text-gray-400">{t("Loading…")}</li>
                        ) : !list.length ? (
                            <li className="flex flex-col items-center gap-2 px-4 py-6 sm:py-10 text-center text-sm text-gray-500 dark:text-gray-400"><BellOff className="h-8 w-8 text-gray-300 dark:text-gray-700" /> {t("You're all caught up.")}</li>
                        ) : list.map((n) => (
                            <li key={n._id}>
                                <button type="button" onClick={() => openItem(n)} className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-gray-50 dark:hover:bg-gray-800/60 ${n.readAt ? "" : "bg-blue-50/50 dark:bg-blue-950/20"}`}>
                                    <NotificationIcon type={n.type} />
                                    <span className="min-w-0 flex-1">
                                        <span className={`block text-sm leading-snug ${n.readAt ? "text-gray-700 dark:text-gray-300" : "font-semibold text-gray-900 dark:text-white"}`}>{quiet(n.title)}</span>
                                        {n.body && <span className="mt-0.5 line-clamp-2 block text-xs text-gray-500 dark:text-gray-400">{quiet(n.body)}</span>}
                                        <span className="mt-1 block text-[11px] text-gray-400">{timeAgo(n.createdAt, now)}</span>
                                    </span>
                                    {!n.readAt && <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-blue-600" aria-label={t("Unread")} />}
                                </button>
                            </li>
                        ))}
                    </ul>
                    <Link to="/notifications" className="block border-t border-gray-100 px-4 py-3 text-center text-sm font-semibold text-blue-600 hover:bg-gray-50 dark:border-gray-800 dark:text-blue-400 dark:hover:bg-gray-800/60">{t("See all notifications")}</Link>
                </div>
            )}
        </div>
    );
};

export default NotificationBell;
