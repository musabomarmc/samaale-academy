import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Crown, GraduationCap, KeyRound, Loader2, Lock, MonitorPlay, PlayCircle, RotateCcw, Save, Shield, ShieldCheck, Users } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { Page } from "../components/DashboardKit.jsx";
import { useT } from "../i18n/online.js";

// The roles, in the order shown. "admin.standard" and "admin.elevated" use admin areas; the others use permissions.
const ROLES = [
    { key: "admin.standard", label: "Standard admin", text: "Helps with day-to-day academy work", Icon: Shield, people: "standard", tone: "from-rose-500 to-pink-500" },
    { key: "admin.elevated", label: "Elevated admin", text: "A trusted admin who also handles money and teachers", Icon: ShieldCheck, people: "elevated", tone: "from-orange-500 to-rose-500" },
    { key: "teacherOnline", label: "Online teacher", text: "Teaches live online courses", Icon: MonitorPlay, people: "teacherOnline", tone: "from-emerald-500 to-teal-500" },
    { key: "teacherOffline", label: "Offline teacher", text: "Creates self-paced courses", Icon: PlayCircle, people: "teacherOffline", tone: "from-violet-500 to-indigo-500" },
    { key: "student", label: "Student", text: "Learns on the website", Icon: GraduationCap, people: "student", tone: "from-blue-500 to-sky-500" }
];

const listOf = (data, role) => (role.startsWith("admin.") ? data.admin[role.split(".")[1]] : data[role]) || [];
const withList = (data, role, list) => (role.startsWith("admin.")
    ? { ...data, admin: { ...data.admin, [role.split(".")[1]]: list } }
    : { ...data, [role]: list });

const Toggle = ({ on, disabled, onChange, label }) => (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
        className={`relative h-6 w-11 flex-shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-60 ${on ? "bg-emerald-500" : "bg-gray-300 dark:bg-gray-700"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
);

// Admin → Roles & permissions (super admins): what every role may do. Super Admin always has everything.
const RolesPermissions = () => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [result, setResult] = useState(null);
    const [draft, setDraft] = useState(null);
    const [role, setRole] = useState("admin.standard");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        let cancelled = false;
        AdminRequest("/rbac", { method: "GET" }).then((res) => {
            if (cancelled) return;
            setResult(res);
            if (res.success) setDraft(res.data);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const dirty = useMemo(() => draft && result?.data && JSON.stringify(draft) !== JSON.stringify(result.data), [draft, result]);

    if (!result) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    if (!result.success) return <Page><p className="rounded-2xl bg-red-50 p-6 text-red-700 dark:bg-red-950/30 dark:text-red-300">{t(result.message)}</p></Page>;

    const { catalog, people } = result;
    const current = ROLES.find((r) => r.key === role);
    const isAdminRole = role.startsWith("admin.");
    const items = isAdminRole
        ? catalog.areas.map((a) => ({ key: a.key, label: a.label, text: a.text, locked: a.locked }))
        : catalog.groups.find((g) => g.key === role).permissions;
    const list = listOf(draft, role);
    const enabled = items.filter((i) => !i.locked && list.includes(i.key)).length;
    const total = items.filter((i) => !i.locked).length;
    const toggle = (key, on) => setDraft((d) => withList(d, role, on ? [...listOf(d, role), key] : listOf(d, role).filter((k) => k !== key)));
    const setAll = (on) => setDraft((d) => withList(d, role, on ? items.filter((i) => !i.locked).map((i) => i.key) : []));
    const countFor = (r) => listOf(draft, r.key).length;
    const totalFor = (r) => (r.key.startsWith("admin.") ? catalog.areas.filter((a) => !a.locked).length : catalog.groups.find((g) => g.key === r.key).permissions.length);

    const save = async () => {
        setBusy(true);
        const res = await AdminRequest("/rbac", { method: "PUT", body: draft });
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) {
            setResult((r) => ({ ...r, data: res.data }));
            setDraft(res.data);
        }
    };

    return (
        <Page>
            <div>
                <Link to="/admin/dashboard" className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">{t("← Admin dashboard")}</Link>
                <h1 className="mt-1 flex items-center gap-3 text-3xl font-extrabold text-gray-900 dark:text-white"><KeyRound className="h-7 w-7 text-rose-500" /> {t("Roles & permissions")}</h1>
                <p className="mt-1 max-w-3xl text-gray-500 dark:text-gray-400">{t("Choose what every role may do. Changes apply straight away, on the website and on the server. To give someone a role, use Change role on the Users page.")}</p>
            </div>
            {message && <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"}`}>{t(message.text)}</p>}

            <div className="grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
                {/* Roles */}
                <nav aria-label={t("Roles")} className="space-y-2 lg:sticky lg:top-24">
                    <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50 p-3.5 dark:border-amber-900/60 dark:from-amber-950/30 dark:to-yellow-950/10">
                        <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 text-white shadow-md"><Crown className="h-5 w-5" /></span>
                        <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">{t("Super Admin")} <Lock className="h-3 w-3 text-amber-600" /></span>
                            <span className="block text-xs text-amber-800/80 dark:text-amber-300/80">{t("Full access, always · {{n}} people", { n: people.super_admin })}</span>
                        </span>
                    </div>
                    {ROLES.map((r) => (
                        <button key={r.key} type="button" onClick={() => setRole(r.key)} aria-pressed={role === r.key}
                            className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition ${role === r.key
                                ? "border-gray-900 bg-white shadow-md dark:border-white dark:bg-gray-900"
                                : "border-gray-200/80 bg-white hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"}`}>
                            <span className={`grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-gradient-to-br ${r.tone} text-white shadow-md`}><r.Icon className="h-5 w-5" /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-bold text-gray-900 dark:text-white">{t(r.label)}</span>
                                <span className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                    <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {people[r.people]}</span>
                                    <span>· {t("{{on}}/{{all}} on", { on: countFor(r), all: totalFor(r) })}</span>
                                </span>
                            </span>
                        </button>
                    ))}
                </nav>

                {/* Permissions of the chosen role */}
                <section className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                    <header className={`flex flex-wrap items-center gap-4 bg-gradient-to-r ${current.tone} px-6 py-5 text-white`}>
                        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30"><current.Icon className="h-6 w-6" /></span>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-xl font-extrabold">{t(current.label)}</h2>
                            <p className="text-sm text-white/85">{t(current.text)} · {t("{{n}} people", { n: people[current.people] })}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-2xl font-black tabular-nums">{enabled}/{total}</p>
                            <p className="text-xs text-white/80">{t("switched on")}</p>
                        </div>
                    </header>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-6 py-3 dark:border-gray-800">
                        <p className="text-sm text-gray-500 dark:text-gray-400">{isAdminRole ? t("The parts of the admin area this level may open") : t("What this role may do")}</p>
                        <div className="flex gap-2">
                            <button type="button" onClick={() => setAll(true)} className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">{t("All on")}</button>
                            <button type="button" onClick={() => setAll(false)} className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">{t("All off")}</button>
                        </div>
                    </div>
                    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                        {items.map((item) => {
                            const on = !item.locked && list.includes(item.key);
                            return (
                                <li key={item.key} className={`flex items-center gap-4 px-6 py-3.5 ${item.locked ? "bg-gray-50/70 dark:bg-gray-800/30" : ""}`}>
                                    <div className="min-w-0 flex-1">
                                        <p className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
                                            {t(item.label)}
                                            {item.locked && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"><Lock className="h-3 w-3" /> {t("Super Admin only")}</span>}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{t(item.text)}</p>
                                    </div>
                                    <Toggle on={on} disabled={item.locked} onChange={(v) => toggle(item.key, v)} label={t(item.label)} />
                                </li>
                            );
                        })}
                    </ul>
                </section>
            </div>

            {/* save bar */}
            <div className={`sticky bottom-4 z-20 transition-all duration-300 ${dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`} aria-hidden={!dirty}>
                <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white/95 px-4 py-3 shadow-2xl backdrop-blur sm:flex-row sm:items-center dark:border-gray-700 dark:bg-gray-900/95">
                    <span className="flex flex-1 items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-500" /> {t("You have unsaved changes")}</span>
                    <div className="flex gap-2">
                        <button type="button" tabIndex={dirty ? 0 : -1} onClick={() => setDraft(result.data)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 sm:flex-none dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><RotateCcw className="h-4 w-4" /> {t("Discard")}</button>
                        <button type="button" tabIndex={dirty ? 0 : -1} disabled={busy} onClick={save} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-gray-800 disabled:opacity-60 sm:flex-none dark:bg-white dark:text-gray-900">
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {t("Save permissions")}</button>
                    </div>
                </div>
            </div>
        </Page>
    );
};

export default RolesPermissions;
