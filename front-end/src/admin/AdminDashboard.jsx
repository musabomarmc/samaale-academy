import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, GraduationCap, Presentation, ShieldCheck, UserPlus, Clock, Loader2, ArrowRight, BarChart3, History, Wallet, Crown, PlusCircle, Upload, Award, Film } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import { courses } from "../offline/courses.js";
import Avatar from "../components/Avatar.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import AdminInbox from "./AdminInbox.jsx";
import { displayName, adminCan } from "../utils/roles.js";
import { Page, WelcomeHeader, StatCard, Panel, EmptyState } from "../components/DashboardKit.jsx";
import { useT } from "../i18n/online.js";

const AdminDashboard = () => {
    const t = useT();
    const { user, AdminRequest, OfflineRequest } = useApi();
    const isSuperAdmin = user?.admin?.accessLevel === "super_admin";
    const can = (area) => adminCan(user, area);
    const [stats, setStats] = useState(null);
    const [logs, setLogs] = useState(null);
    const [error, setError] = useState("");
    const live = useLiveRound();
    const [offline, setOffline] = useState(null);     // the self-paced courses report (Offline → Report)

    useEffect(() => {
        AdminRequest("/stats", { method: "GET" }).then((res) => (res.success ? setStats(res.data) : !stats && setError(res.message)));
        OfflineRequest("/manage/report", { method: "GET" }).then((res) => res.success && setOffline(res.data));
        if (isSuperAdmin) AdminRequest("/login-logs", { method: "GET" }).then((res) => res.success && setLogs(res.data.slice(0, 8)));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [live]);

    const roleCount = (role) => stats?.roles?.[role]?.total || 0;
    const maxLearners = Math.max(1, ...(stats?.courses || []).map((c) => c.learners));

    return (
        <Page>
            <WelcomeHeader user={user} subtitle={user?.admin?.office ? `${user.admin.office} · ${user.admin.position || ""}` : t("Admin panel")}>
                <Link to="/admin/users" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-rose-700 text-sm font-semibold hover:bg-rose-50 transition">
                    <Users className="h-4 w-4" /> {t("Manage users")}</Link>
            </WelcomeHeader>

            {can("finance") && <Link to="/admin/finance" className="group flex items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 transition hover:border-emerald-300 hover:shadow-md dark:border-emerald-900/70 dark:bg-emerald-950/30">
                <span className="rounded-xl bg-white p-2.5 text-emerald-700 shadow-sm dark:bg-gray-900 dark:text-emerald-300"><Wallet className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><strong className="block text-sm text-emerald-950 dark:text-emerald-100">{t("Finance report")}</strong><span className="block text-xs text-emerald-800/80 dark:text-emerald-200/70">{t("Revenue, course fees and salaries")}</span></span>
                <ArrowRight className="h-5 w-5 text-emerald-700 transition group-hover:translate-x-1 dark:text-emerald-300" />
            </Link>}

            {error && <p className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 text-sm">{error}</p>}

            {!stats && !error ? (
                <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : stats && (
                <>
                    <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                        <StatCard Icon={Users} label={t("Total users")} value={stats.totalUsers} hint={t("{{newThisWeek}} new this week", { newThisWeek: stats.newThisWeek })} tone="blue" to="/admin/users" />
                        <StatCard Icon={GraduationCap} label={t("Students")} value={roleCount("student")} tone="violet" to={can("users") ? "/admin/users?role=student" : undefined} />
                        <StatCard Icon={Presentation} label={t("Teachers")} value={roleCount("teacher")} hint={t("{{v0}} active", { v0: stats.roles.teacher?.active || 0 })} tone="green" to={can("users") ? "/admin/users?role=teacher" : undefined} />
                        <StatCard Icon={ShieldCheck} label={t("Waiting for approval")} value={stats.pending} tone={stats.pending ? "amber" : "rose"} to="/admin/approvals" />
                    </div>

                    <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                        <StatCard Icon={Wallet} label={t("Payments to confirm")} value={stats.pendingPayments} tone={stats.pendingPayments ? "amber" : "green"} to={can("payments") ? "/admin/payments" : undefined} />
                        <StatCard Icon={Crown} label={t("Paying subscribers")} value={stats.activeSubscribers} tone="violet" to={can("payments") ? "/admin/payments" : undefined} />
                    </div>

                    {/* the self-paced (offline) courses at a glance, with their main actions */}
                    {offline && (
                        <Panel title={t("Self-paced courses")} action={<Link to="/offline/dashboard" className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">{t("Open the report")}</Link>}>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                {[
                                    [Users, t("Learners"), offline.totals.learners, t("{{n}} active this week", { n: offline.totals.activeThisWeek })],
                                    [Award, t("Certificates earned"), offline.totals.certificates, null],
                                    [Wallet, t("Single-course sales"), `${Number(offline.totals.salesTotal || 0).toLocaleString()}`, null],
                                    [Film, t("Waiting for approval"), offline.totals.videosToApprove + offline.totals.coursesToApprove, t("Videos and courses from teachers")]
                                ].map(([Icon, label, value, hint]) => (
                                    <div key={label} className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/50">
                                        <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"><Icon className="h-3.5 w-3.5" /> {label}</p>
                                        <p className="mt-1 text-2xl font-extrabold text-gray-900 dark:text-white">{value}</p>
                                        {hint && <p className="text-[11px] text-gray-400">{hint}</p>}
                                    </div>
                                ))}
                            </div>
                            <div className="mt-4 flex flex-wrap gap-2">
                                <Link to="/offline/courses/new" className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"><PlusCircle className="h-4 w-4" /> {t("Create a new course")}</Link>
                                <Link to="/offline/videos" className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><Upload className="h-4 w-4" /> {t("Upload a video")}</Link>
                                <Link to="/offline/courses" className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><BarChart3 className="h-4 w-4" /> {t("Manage courses")}</Link>
                            </div>
                        </Panel>
                    )}

                    {stats.pendingPayments > 0 && can("payments") && (
                        <Link to="/admin/payments" className="flex items-center gap-4 p-5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 hover:shadow-md transition">
                            <Wallet className="h-6 w-6 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                            <p className="flex-1 text-sm text-blue-900 dark:text-blue-200">
                                <strong>{stats.pendingPayments === 1 ? t("1 payment is waiting.") : t("{{n}} payments are waiting.", { n: stats.pendingPayments })}</strong> {t("Students get access as soon as you confirm.")}</p>
                            <ArrowRight className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </Link>
                    )}

                    {stats.pending > 0 && (
                        <Link to="/admin/approvals" className="flex items-center gap-4 p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 hover:shadow-md transition">
                            <Clock className="h-6 w-6 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                            <p className="flex-1 text-sm text-amber-900 dark:text-amber-200">
                                <strong>{stats.pending === 1 ? t("1 application is waiting for review.") : t("{{n}} applications are waiting for review.", { n: stats.pending })}</strong> {t("Teachers expect a decision within 3–5 business days.")}</p>
                            <ArrowRight className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        </Link>
                    )}

                    <div className="grid gap-6 lg:grid-cols-2">
                        <Panel title={t("Newest members")} action={<Link to="/admin/users" className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">{t("See all")}</Link>}>
                            {stats.recentUsers.length ? (
                                <ul className="divide-y divide-gray-100 dark:divide-gray-800 -my-2">
                                    {stats.recentUsers.map((u) => (
                                        <li key={u._id} className="flex items-center gap-3 py-3">
                                            <Avatar user={u} size="sm" />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{displayName(u)}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{u.email}</p>
                                            </div>
                                            <span className="text-xs text-gray-500 dark:text-gray-400 capitalize hidden sm:block">{u.role}</span>
                                            <StatusBadge status={u.status} />
                                        </li>
                                    ))}
                                </ul>
                            ) : <EmptyState Icon={UserPlus} title={t("No members yet")} />}
                        </Panel>

                        <Panel title={t("Course engagement")}>
                            {stats.courses.length ? (
                                <ul className="space-y-4">
                                    {stats.courses.sort((a, b) => b.learners - a.learners).map((c) => (
                                        <li key={c.course}>
                                            <div className="flex justify-between text-sm mb-1.5">
                                                <span className="font-medium text-gray-800 dark:text-gray-200">{courses.find((x) => x.id === c.course)?.courseName || c.course}</span>
                                                <span className="text-gray-500 dark:text-gray-400">{t("{{learners}} learners · {{done}} lessons done", { learners: c.learners, done: c.completions })}</span>
                                            </div>
                                            <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                                                <div className="h-full rounded-full bg-blue-500" style={{ width: `${(c.learners / maxLearners) * 100}%` }} />
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : <EmptyState Icon={BarChart3} title={t("No course activity yet")} text={t("Numbers appear once students start courses.")} />}
                        </Panel>
                    </div>

                    <AdminInbox />

                    {isSuperAdmin && (
                        <Panel title={t("Recent admin sign-ins")} action={<History className="h-4 w-4 text-gray-400" />}>
                            {logs?.length ? (
                                <div className="overflow-x-auto -mx-5">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="text-left text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                                <th className="px-5 py-2 font-semibold">{t("Account")}</th>
                                                <th className="px-5 py-2 font-semibold">{t("Result")}</th>
                                                <th className="px-5 py-2 font-semibold">{t("IP")}</th>
                                                <th className="px-5 py-2 font-semibold">{t("When")}</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                            {logs.map((log) => (
                                                <tr key={log._id}>
                                                    <td className="px-5 py-2.5 text-gray-800 dark:text-gray-200">{log.identifier}</td>
                                                    <td className="px-5 py-2.5">
                                                        <span className={log.success ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>
                                                            {log.reason?.replaceAll("_", " ")}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-2.5 font-mono text-xs text-gray-500 dark:text-gray-400">{log.ip}</td>
                                                    <td className="px-5 py-2.5 text-gray-500 dark:text-gray-400 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : <EmptyState Icon={History} title={t("No sign-ins logged yet")} />}
                        </Panel>
                    )}
                </>
            )}
        </Page>
    );
};

export default AdminDashboard;
