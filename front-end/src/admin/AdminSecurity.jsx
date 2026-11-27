import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    AlertTriangle, Ban, CheckCircle2, Info, KeyRound, Loader2, Lock, LogIn, MonitorSmartphone, Search, ShieldAlert, ShieldCheck, UserCog, XCircle
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { Page, Panel, StatCard, EmptyState } from "../components/DashboardKit.jsx";
import { useT, formatDate } from "../i18n/online.js";

// Admin → Security (super admins): the security log, read-only. Who signed in or failed, accounts locked, new
// devices, refused requests and every important admin action, with the address and device.

// What each kind of event is called on the page
const LABELS = {
    "auth.sign_in": "Sign-in",
    "auth.locked": "Account locked",
    "auth.new_device": "New device",
    "auth.two_factor": "Wrong sign-in code",
    "auth.two_factor_sent": "Sign-in code sent",
    "auth.two_factor_change": "2-step sign-in changed",
    "auth.reauth": "Password confirmed",
    "auth.password_change": "Password changed",
    "auth.password_reset": "Password reset",
    "auth.reset_requested": "Reset link requested",
    "auth.account_delete": "Account deleted",
    "session.revoked": "Devices signed out",
    "access.denied": "Access refused",
    "admin.user_role": "Role changed",
    "admin.user_status": "Account suspended / reactivated",
    "admin.access_level": "Admin level changed",
    "admin.permissions": "Permissions changed",
    "admin.user_sessions_revoked": "Signed out everywhere",
    "admin.view_sessions": "Viewed devices",
    "admin.invite_create": "Admin invite created",
    "admin.view_document": "Viewed a private document",
    "admin.settings": "Settings changed"
};
const labelOf = (type) => LABELS[type] || type.replace(/^[a-z]+\./, "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const KINDS = [["", "Everything"], ["auth", "Sign-ins & passwords"], ["admin", "Admin actions"], ["access", "Refused access"], ["session", "Devices"], ["export", "Data exports"]];
const RESULTS = [["", "Any result"], ["failure", "Failed"], ["success", "Succeeded"], ["info", "Notices"]];

const RESULT_STYLE = {
    success: ["text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300", CheckCircle2],
    failure: ["text-red-700 bg-red-50 dark:bg-red-950/50 dark:text-red-300", XCircle],
    info: ["text-blue-700 bg-blue-50 dark:bg-blue-950/50 dark:text-blue-300", Info]
};
const ResultBadge = ({ result }) => {
    const t = useT();
    const [tone, Icon] = RESULT_STYLE[result] || RESULT_STYLE.info;
    return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone}`}><Icon className="h-3 w-3" />{t({ success: "OK", failure: "Failed", info: "Notice" }[result] || result)}</span>;
};

const selectClass = "rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200";
const person = (p) => (p ? p.fullName || p.email || "" : "");

const EventRow = ({ e }) => {
    const t = useT();
    const who = person(e.actor) || e.identifier || t("Visitor");
    const whom = e.target && e.target._id !== e.actor?._id ? person(e.target) : "";
    const extra = e.details ? Object.entries(e.details).filter(([k]) => k !== "filter" || e.details.filter !== "all").map(([k, v]) => `${k}: ${v}`).join(" · ") : "";
    return (
        <li className="grid gap-2 px-5 py-3.5 sm:grid-cols-[9.5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
            <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(e.createdAt, { day: true, time: true })}</span>
            <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">{t(labelOf(e.type))} <ResultBadge result={e.result} /></span>
                <span className="block truncate text-xs text-gray-500 dark:text-gray-400">
                    {who}{whom ? ` → ${whom}` : ""}{extra ? ` · ${extra}` : ""}{e.type === "access.denied" && e.path ? ` · ${e.path}` : ""}
                </span>
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400 sm:text-right">{[e.ip, e.device].filter(Boolean).join(" · ")}</span>
        </li>
    );
};

const AdminSecurity = () => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [overview, setOverview] = useState(null);
    const [error, setError] = useState("");
    const [filters, setFilters] = useState({ kind: "", result: "", q: "" });
    const [query, setQuery] = useState("");
    // the log for the current filters ({ key, data, more }); null while it loads
    const [log, setLog] = useState(null);
    const key = JSON.stringify(filters);
    const events = log?.key === key ? log.data : null;
    const more = log?.key === key && log.more;
    const [loadingMore, setLoadingMore] = useState(false);

    useEffect(() => {
        AdminRequest("/security", { method: "GET" }).then((res) => (res.success ? setOverview(res.data) : setError(res.message)));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const params = (before) => new URLSearchParams(Object.entries({ ...filters, before }).filter(([, v]) => v)).toString();
    useEffect(() => {
        let cancelled = false;
        AdminRequest(`/security/events?${params()}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (!res.success) return setError(res.message);
            setLog({ key, data: res.data, more: res.more });
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    const loadMore = async () => {
        setLoadingMore(true);
        const res = await AdminRequest(`/security/events?${params(events[events.length - 1].createdAt)}`, { method: "GET" });
        setLoadingMore(false);
        if (res.success) setLog((l) => ({ key, data: [...l.data, ...res.data], more: res.more }));
    };

    const c = overview?.counts;
    return (
        <Page>
            <div>
                <Link to="/admin/dashboard" className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">{t("← Admin dashboard")}</Link>
                <h1 className="mt-1 flex items-center gap-3 text-3xl font-extrabold text-gray-900 dark:text-white"><ShieldCheck className="h-7 w-7 text-emerald-500" /> {t("Security")}</h1>
                <p className="mt-1 max-w-3xl text-gray-500 dark:text-gray-400">{t("Sign-ins, locked accounts, new devices, refused requests and every important admin action. This log cannot be changed or deleted from the website.")}</p>
            </div>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{t(error)}</p>}

            {!c ? (!error && <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>) : (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <StatCard Icon={LogIn} label="Sign-ins (24 h)" value={c.signins24} tone="green" />
                        <StatCard Icon={XCircle} label="Failed sign-ins (24 h)" value={c.failed24} hint={t("{{n}} in 7 days", { n: c.failed7 })} tone={c.failed24 > 20 ? "rose" : "amber"} />
                        <StatCard Icon={Lock} label="Accounts locked (7 days)" value={c.locked7} tone={c.locked7 ? "rose" : "blue"} />
                        <StatCard Icon={MonitorSmartphone} label="New devices (7 days)" value={c.newDevices7} tone="violet" />
                        <StatCard Icon={Ban} label="Refused requests (24 h)" value={c.denied24} tone="amber" />
                        <StatCard Icon={UserCog} label="Admin actions (7 days)" value={c.adminActions7} tone="blue" />
                        <StatCard Icon={KeyRound} label="Wrong password confirmations (7 days)" value={c.reauthFailed7} tone={c.reauthFailed7 ? "rose" : "green"} />
                    </div>

                    <div className="grid gap-6 lg:grid-cols-2">
                        <Panel title={t("Addresses with failed sign-ins (24 h)")}>
                            {overview.topAddresses.length === 0 ? <EmptyState Icon={ShieldCheck} title="No failed sign-ins" text="Nothing suspicious in the last 24 hours." /> : (
                                <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {overview.topAddresses.map((a) => (
                                        <li key={a.ip} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                                            <span className="min-w-0">
                                                <button type="button" onClick={() => { setQuery(a.ip); setFilters((f) => ({ ...f, q: a.ip })); }} className="font-mono font-semibold text-blue-700 hover:underline dark:text-blue-400">{a.ip}</button>
                                                <span className="block text-xs text-gray-500 dark:text-gray-400">{t("{{n}} accounts tried", { n: a.accounts })} · {formatDate(a.last, { day: true, time: true })}</span>
                                            </span>
                                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${a.failures >= 10 || a.accounts >= 5 ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"}`}>
                                                {(a.failures >= 10 || a.accounts >= 5) && <AlertTriangle className="h-3.5 w-3.5" />}{t("{{n}} failed", { n: a.failures })}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Panel>
                        <Panel title={t("Recent important events (7 days)")}>
                            {overview.recent.length === 0 ? <EmptyState Icon={ShieldAlert} title="Nothing to report" text="No lockouts, new devices or admin actions this week." /> : (
                                <ul className="max-h-96 divide-y divide-gray-100 overflow-y-auto dark:divide-gray-800">{overview.recent.map((e) => <EventRow key={e._id} e={e} />)}</ul>
                            )}
                        </Panel>
                    </div>
                </>
            )}

            <Panel title={t("Security log")}>
                <form onSubmit={(e) => { e.preventDefault(); setFilters((f) => ({ ...f, q: query.trim() })); }} className="flex flex-col gap-2 border-b border-gray-100 p-4 dark:border-gray-800 sm:flex-row">
                    <label className="relative flex-1">
                        <span className="sr-only">{t("Search")}</span>
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Email, name or address")} className={`${selectClass} w-full pl-9`} />
                    </label>
                    <select aria-label={t("Kind")} value={filters.kind} onChange={(e) => setFilters((f) => ({ ...f, kind: e.target.value }))} className={selectClass}>
                        {KINDS.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
                    </select>
                    <select aria-label={t("Result")} value={filters.result} onChange={(e) => setFilters((f) => ({ ...f, result: e.target.value }))} className={selectClass}>
                        {RESULTS.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
                    </select>
                    <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">{t("Search")}</button>
                </form>
                {!events ? <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>
                    : events.length === 0 ? <EmptyState Icon={Search} title="No matching events" text="Try another search or kind." />
                        : (
                            <>
                                <ul className="divide-y divide-gray-100 dark:divide-gray-800">{events.map((e) => <EventRow key={e._id} e={e} />)}</ul>
                                {more && (
                                    <div className="border-t border-gray-100 p-4 text-center dark:border-gray-800">
                                        <button type="button" onClick={loadMore} disabled={loadingMore} className="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">
                                            {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />} {t("Show older")}
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
            </Panel>
        </Page>
    );
};

export default AdminSecurity;
