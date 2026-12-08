import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BellOff, CheckCheck, ChevronRight, Loader2, Trash2 } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { NotificationIcon, styleOf, timeAgo } from "../components/notificationKit.jsx";
import { useT, quiet } from "../i18n/online.js";

const dayGroup = (date, now) => {
    const d = new Date(date), today = new Date(now);
    const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((start(today) - start(d)) / 86400000);
    return diff === 0 ? "Today" : diff === 1 ? "Yesterday" : diff < 7 ? "This week" : "Earlier";
};

// Every notification of the signed-in user, grouped by day, with filters
const Notifications = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const navigate = useNavigate();
    const [list, setList] = useState(null);
    const live = useLiveRound();
    const [unread, setUnread] = useState(0);
    const [filter, setFilter] = useState("all");
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/notifications?limit=100", { method: "GET" }).then((res) => {
            if (cancelled) return;
            setList((old) => res.data || old || []);
            if (res.success) setUnread(res.unread || 0);
            setNow(Date.now());
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [live]);

    const markRead = (n) => {
        if (n.readAt) return;
        OnlineRequest(`/notifications/${n._id}/read`, { method: "PATCH" });
        setList((items) => items.map((x) => (x._id === n._id ? { ...x, readAt: new Date().toISOString() } : x)));
        setUnread((u) => Math.max(0, u - 1));
    };
    const open = (n) => {
        markRead(n);
        if (n.link) navigate(n.link);
    };
    const remove = (n) => {
        OnlineRequest(`/notifications/${n._id}`, { method: "DELETE" });
        setList((items) => items.filter((x) => x._id !== n._id));
        if (!n.readAt) setUnread((u) => Math.max(0, u - 1));
    };
    const readAll = async () => {
        await OnlineRequest("/notifications/read-all");
        setList((items) => items.map((x) => ({ ...x, readAt: x.readAt || new Date().toISOString() })));
        setUnread(0);
    };

    const types = [...new Set((list || []).map((n) => n.type))];
    const shown = (list || []).filter((n) => filter === "all" || (filter === "unread" ? !n.readAt : n.type === filter));
    const groups = shown.reduce((acc, n) => {
        const g = dayGroup(n.createdAt, now);
        (acc[g] ??= []).push(n);
        return acc;
    }, {});

    return (
        <Page>
            <div className="mx-auto max-w-3xl space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{t("Notifications")}</h1>
                        <p className="mt-1 text-gray-500 dark:text-gray-400">{unread ? t("{{unread}} unread.", { unread }) : t("You're all caught up.")} {t("Notifications are kept for 90 days.")}</p>
                    </div>
                    {unread > 0 && (
                        <button type="button" onClick={readAll} className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800">
                            <CheckCheck className="h-4 w-4" /> {t("Mark all as read")}</button>
                    )}
                </div>

                {list?.length > 0 && (
                    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={t("Filter")}>
                        {[["all", "All"], ["unread", unread ? t("Unread ({{n}})", { n: unread }) : t("Unread")], ...types.map((item) => [item, styleOf(item).label])].map(([key, label]) => (
                            <button key={key} type="button" onClick={() => setFilter(key)} aria-pressed={filter === key}
                                className={`flex-shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${filter === key ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "border border-gray-200 bg-white text-gray-600 hover:text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"}`}>{t(label)}</button>
                        ))}
                    </div>
                )}

                {!list ? (
                    <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
                ) : !shown.length ? (
                    <div className="rounded-3xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                        <EmptyState Icon={BellOff} title={filter === "all" ? t("No notifications yet") : t("Nothing here")} text={t("Updates about your courses, classes and payments appear here.")} />
                    </div>
                ) : (
                    ["Today", "Yesterday", "This week", "Earlier"].filter((g) => groups[g]).map((g) => (
                        <section key={g}>
                            <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-widest text-gray-400">{t(g)}</h2>
                            <ul className="divide-y divide-gray-100 overflow-hidden rounded-3xl border border-gray-200/80 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
                                {groups[g].map((n) => (
                                    <li key={n._id} className={`group flex items-start gap-3 p-4 transition ${n.readAt ? "" : "bg-blue-50/40 dark:bg-blue-950/20"}`}>
                                        <NotificationIcon type={n.type} size="h-10 w-10" />
                                        <button type="button" onClick={() => open(n)} className="min-w-0 flex-1 text-left">
                                            <span className={`block ${n.readAt ? "text-gray-700 dark:text-gray-300" : "font-semibold text-gray-900 dark:text-white"}`}>{quiet(n.title)}</span>
                                            {n.body && <span className="mt-0.5 block text-sm text-gray-500 dark:text-gray-400">{quiet(n.body)}</span>}
                                            <span className="mt-1 flex items-center gap-2 text-xs text-gray-400">
                                                {timeAgo(n.createdAt, now)}
                                                {n.link && <span className="inline-flex items-center text-blue-600 dark:text-blue-400">{t("Open")} <ChevronRight className="h-3 w-3" /></span>}
                                            </span>
                                        </button>
                                        <span className="flex items-center gap-1">
                                            {!n.readAt && <button type="button" onClick={() => markRead(n)} title={t("Mark as read")} aria-label={t("Mark as read")} className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-950/60"><span className="block h-2.5 w-2.5 rounded-full bg-blue-600" /></button>}
                                            <button type="button" onClick={() => remove(n)} title={t("Remove")} aria-label={t("Remove notification")} className="rounded-lg p-1.5 text-gray-300 opacity-100 hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))
                )}
            </div>
        </Page>
    );
};

export default Notifications;
