import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Loader2, Users, ChevronLeft, ChevronRight, Ban, RotateCcw, UserCog, LogOut } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { displayName, teacherProgram } from "../utils/roles.js";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { useT } from "../i18n/online.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";
import ChangeRole from "./ChangeRole.jsx";

const ROLE_TONES = {
    student: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
    "teacher-online": "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
    "teacher-offline": "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300",
    "teacher-both": "bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300",
    admin: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
};
const ROLE_LABELS = { student: "Student", "teacher-online": "Online teacher", "teacher-offline": "Offline teacher", "teacher-both": "Online & offline teacher", admin: "Admin" };
const roleKey = (u) => (u.role === "teacher" ? `teacher-${teacherProgram(u)}` : u.role);

const ROLE_OPTIONS = [["", "All roles"], ["student", "Students"], ["teacher", "Teachers"], ["admin", "Admins"]];
const STATUS_OPTIONS = [["", "Any status"], ["active", "Active"], ["pending", "Pending"], ["suspended", "Suspended"], ["rejected", "Rejected"]];

const ACCESS_LEVELS = ["standard", "elevated", "super_admin"];
const ACCESS_LABELS = { standard: "Standard", elevated: "Elevated", super_admin: "Super Admin" };

const selectClass ="px-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-800 dark:text-gray-200";

const AdminUsers = () => {
    const t = useT();
    const { user: me, AdminRequest } = useApi();
    const isSuperAdmin = me?.admin?.accessLevel === "super_admin";
    const [params, setParams] = useSearchParams();
    const [search, setSearch] = useState(params.get("q") || "");
    const [result, setResult] = useState(null);
    const live = useLiveRound();
    const [message, setMessage] = useState(null);
    const [busyId, setBusyId] = useState(null);
    const [changing, setChanging] = useState(null);

    const role = params.get("role") || "";
    const status = params.get("status") || "";
    const page = Number(params.get("page")) || 1;
    const query = params.toString();

    useEffect(() => {
        let cancelled = false;
        AdminRequest(`/users?${query}`, { method: "GET" }).then((res) => !cancelled && setResult((old) => (res.success || !old ? res : old)));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, live]);

    const update = (changes) => {
        const next = new URLSearchParams(params);
        for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key);
        if (!("page" in changes)) next.delete("page");
        setResult(null);
        setParams(next);
    };

    // Search after the admin stops typing
    useEffect(() => {
        if (search === (params.get("q") || "")) return;
        const timer = setTimeout(() => update({ q: search.trim() }), 350);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    const setStatus = async (target, nextStatus) => {
        setBusyId(target._id);
        const res = await AdminRequest(`/users/${target._id}/status`, { method: "PATCH", body: { status: nextStatus } });
        setBusyId(null);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) setResult((r) => ({ ...r, data: r.data.map((u) => (u._id === target._id ? res.data : u)) }));
    };

    // A lost phone or a stolen password: end every session of the account (it can sign in again with its password)
    const signOutEverywhere = async (target) => {
        if (!await confirmDialog({ title: t("Sign {{v0}} out on every device?", { v0: displayName(target) }), message: t("They can sign in again with their password. If the password may be known to someone else, ask them to change it too."), confirmLabel: t("Sign out everywhere"), tone: "danger" })) return;
        setBusyId(target._id);
        const res = await AdminRequest(`/users/${target._id}/sessions/revoke`, { method: "POST" });
        setBusyId(null);
        if (!res.cancelled) setMessage({ ok: res.success, text: res.message });
    };

    // Super admins: what another admin may use (standard / elevated / super admin)
    const setAccessLevel = async (target, accessLevel) => {
        setBusyId(target._id);
        const res = await AdminRequest(`/users/${target._id}/access-level`, { method: "PATCH", body: { accessLevel } });
        setBusyId(null);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) setResult((r) => ({ ...r, data: r.data.map((u) => (u._id === target._id ? res.data : u)) }));
    };

    const canManage = (u) => u._id !== me?._id && u.status !== "pending" && u.status !== "rejected" && (u.role !== "admin" || isSuperAdmin);

    return (
        <Page>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <Link to="/admin/dashboard" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">{t("← Admin dashboard")}</Link>
                    <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mt-1">{t("Users")}</h1>
                    <p className="text-gray-500 dark:text-gray-400">{t("{{n}} accounts", { n: result?.total ?? "…" })}</p>
                </div>
                <Link to="/admin/approvals" className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">{t("Pending approvals →")}</Link>
            </div>

            <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t("Search by name, email or username")}
                        aria-label={t("Search users")}
                        className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-800 dark:text-gray-200 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                <select aria-label={t("Role")} value={role} onChange={(e) => update({ role: e.target.value })} className={selectClass}>
                    {ROLE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
                </select>
                <select aria-label={t("Status")} value={status} onChange={(e) => update({ status: e.target.value })} className={selectClass}>
                    {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
                </select>
            </div>

            {message && (
                <p role="status" className={`p-3 rounded-xl text-sm ${message.ok ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300" : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400"}`}>
                    {t(message.text)}
                </p>
            )}

            <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 overflow-hidden">
                {!result ? (
                    <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-7 w-7 animate-spin text-gray-400" /></div>
                ) : !result.success ? (
                    <p className="p-6 text-sm text-red-600">{result.message}</p>
                ) : result.data.length === 0 ? (
                    <EmptyState Icon={Users} title={t("No users found")} text={t("Try a different search or filter.")} />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 dark:bg-gray-900/60">
                                <tr className="text-left text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    <th className="px-5 py-3 font-semibold">{t("User")}</th>
                                    <th className="px-5 py-3 font-semibold">{t("Role")}</th>
                                    <th className="px-5 py-3 font-semibold">{t("Status")}</th>
                                    <th className="px-5 py-3 font-semibold hidden md:table-cell">{t("Joined")}</th>
                                    <th className="px-5 py-3 font-semibold text-right">{t("Action")}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {result.data.map((u) => (
                                    <tr key={u._id}>
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <Avatar user={u} size="sm" />
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-gray-900 dark:text-white truncate">{displayName(u)}{u._id === me?._id && <span className="text-gray-400 font-normal"> {t("(you)")}</span>}</p>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{u.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 text-gray-700 dark:text-gray-300">
                                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_TONES[roleKey(u)] || "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"}`}>{t(ROLE_LABELS[roleKey(u)] || u.role)}</span>
                                            {u.student?.studentId && <span className="block text-xs text-gray-400 normal-case">{u.student.studentId}</span>}
                                            {u.teacher?.employeeId && <span className="block text-xs text-gray-400 normal-case">{u.teacher.employeeId}</span>}
                                            {u.role === "admin" && (isSuperAdmin && u._id !== me?._id && u.status === "active" ? (
                                                <select aria-label={t("Access level")} value={u.admin?.accessLevel || "standard"} disabled={busyId === u._id}
                                                    onChange={(e) => setAccessLevel(u, e.target.value)}
                                                    className="mt-1 block rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-2 py-1 text-xs normal-case text-gray-700 dark:text-gray-300">
                                                    {ACCESS_LEVELS.map((level) => <option key={level} value={level}>{t(ACCESS_LABELS[level])}</option>)}
                                                </select>
                                            ) : <span className="block text-xs text-gray-400 normal-case">{t(ACCESS_LABELS[u.admin?.accessLevel || "standard"])}</span>)}
                                        </td>
                                        <td className="px-5 py-3"><StatusBadge status={u.status} /></td>
                                        <td className="px-5 py-3 text-gray-500 dark:text-gray-400 hidden md:table-cell whitespace-nowrap">{new Date(u.createdAt).toLocaleDateString()}</td>
                                        <td className="px-5 py-3 text-right">
                                            <span className="inline-flex flex-wrap justify-end gap-2">
                                            {canManage(u) && (
                                                <button type="button" disabled={busyId === u._id} onClick={() => setChanging(u)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:bg-blue-50 dark:hover:bg-blue-950/40 disabled:opacity-50">
                                                    <UserCog className="h-3.5 w-3.5" /> {t("Change role")}</button>
                                            )}
                                            {canManage(u) && (u.status === "suspended" ? (
                                                <button type="button" disabled={busyId === u._id} onClick={() => setStatus(u, "active")}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 disabled:opacity-50">
                                                    <RotateCcw className="h-3.5 w-3.5" /> {t("Reactivate")}</button>
                                            ) : (
                                                <button type="button" disabled={busyId === u._id} onClick={async () => await confirmDialog(t("Suspend {{v0}}? They will not be able to sign in.", { v0: displayName(u) })) && setStatus(u, "suspended")}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50">
                                                    <Ban className="h-3.5 w-3.5" /> {t("Suspend")}</button>
                                            ))}
                                            {canManage(u) && u.status === "active" && (
                                                <button type="button" disabled={busyId === u._id} onClick={() => signOutEverywhere(u)} title={t("Sign out on every device")}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50">
                                                    <LogOut className="h-3.5 w-3.5" /> {t("Sign out everywhere")}</button>
                                            )}
                                            {u.status === "pending" && <Link to="/admin/approvals" className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline">{t("Review")}</Link>}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {result?.pages > 1 && (
                <div className="flex items-center justify-center gap-3">
                    <button type="button" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} aria-label={t("Previous page")}
                        className="p-2 rounded-lg border border-gray-300 dark:border-gray-700 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{t("Page {{n}} of {{total}}", { n: page, total: result.pages })}</span>
                    <button type="button" disabled={page >= result.pages} onClick={() => update({ page: String(page + 1) })} aria-label={t("Next page")}
                        className="p-2 rounded-lg border border-gray-300 dark:border-gray-700 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
                </div>
            )}
            {changing && <ChangeRole user={changing} isSuperAdmin={isSuperAdmin} onClose={() => setChanging(null)} onChanged={(res) => {
                setChanging(null);
                setMessage({ ok: true, text: res.message });
                setResult((r) => ({ ...r, data: r.data.map((u) => (u._id === res.data._id ? res.data : u)) }));
            }} />}
        </Page>
    );
};

export default AdminUsers;
