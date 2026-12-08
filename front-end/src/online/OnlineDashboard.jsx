import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CalendarCheck, ClipboardList, Loader2, Plus, UserCheck, Users, Wallet, BadgeDollarSign, GraduationCap, Receipt, PlaySquare, HandCoins, ShieldCheck, Film, Radio } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, Panel, StatCard, EmptyState } from "../components/DashboardKit.jsx";
import { dateLabel } from "./onlineKit.jsx";
import { METHOD_NAMES } from "../utils/paymentMethods.js";
import { useT, formatDate } from "../i18n/online.js";
import PageBackground from "../components/PageBackground.jsx";
// The page picture: a hand on a tablet over a city skyline. Kept as the original PNG (no recompression) for the best quality.
import cityBackground from "../assets/backgrounds/dashboard-city.png";

const QuickAction = ({ to, Icon, label, soon }) => {
    const t = useT();

    return (soon ? (<span className="flex items-center gap-3 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 p-4 text-sm font-semibold text-gray-400" title={t("Coming soon")}>
        <Icon className="h-5 w-5" /> {t(label)} <span className="ml-auto rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px]">{t("Soon")}</span>
    </span>) : (<Link to={to} className="flex items-center gap-3 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 p-4 text-sm font-semibold text-gray-900 dark:text-white hover:border-blue-300 hover:shadow-md transition">
        <span className="rounded-xl bg-blue-50 dark:bg-blue-950/60 p-2 text-blue-600 dark:text-blue-400"><Icon className="h-5 w-5" /></span> {t(label)}
    </Link>));
};

// Online → Dashboard: everything at a glance (admins see the whole program, teachers their own courses)
const OnlineDashboard = () => {
    const t = useT();
    const { user, OnlineRequest } = useApi();
    const [data, setData] = useState(null);
    const live = useLiveRound();
    const isAdmin = user?.role === "admin";

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/dashboard", { method: "GET" }).then((res) => !cancelled && setData((old) => res.data || old || {}));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [live]);

    if (!data) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    return (
        <div className="relative isolate [clip-path:inset(0)]">
        {/* the picture sits on the right (its left side is white); a light veil keeps the cards and text easy to read */}
        <PageBackground image={cityBackground} position="right center" light="bg-white/45 sm:bg-gradient-to-r sm:from-white/60 sm:via-white/35 sm:to-white/20" />
        <Page>
            <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">{t("Online program")}</p>
                <h1 className="mt-1 text-3xl font-extrabold text-gray-900 dark:text-white">{t("Dashboard")}</h1>
                <p className="mt-1 text-gray-500 dark:text-gray-400">{isAdmin ? t("All online courses at a glance.") : t("Your online courses at a glance.")}</p>
            </div>

            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                <StatCard Icon={BookOpen} label={t("Available courses")} value={data.availableCourses} hint={t("{{totalCourses}} in total", { totalCourses: data.totalCourses })} tone="blue" to="/online/manage" />
                <StatCard Icon={ClipboardList} label={t("Applications received")} value={data.applications} hint={t("{{pendingApplications}} waiting for review", { pendingApplications: data.pendingApplications })} tone="amber" to={isAdmin ? "/online/applications" : undefined} />
                <StatCard Icon={GraduationCap} label={t("Ongoing students")} value={data.ongoingStudents} hint={t("In courses running now")} tone="violet" to="/online/students?group=ongoing" />
                <StatCard Icon={Users} label={t("Active students")} value={data.activeStudents} hint={t("Attended in the last 14 days")} tone="green" to="/online/students?group=active" />
                <StatCard Icon={CalendarCheck} label={t("Today's attendance")} value={data.attendanceToday?.rate == null ? "—" : `${data.attendanceToday.rate}%`}
                    hint={data.attendanceToday?.sessions ? t("{{sessions}} class(es): {{present}} present, {{late}} late, {{absent}} absent", { sessions: data.attendanceToday.sessions, present: data.attendanceToday.present, late: data.attendanceToday.late, absent: data.attendanceToday.absent }) : t("No classes marked yet today")} tone="rose" to="/online/attendance" />
                {isAdmin && data.pendingTeacherPayments && (
                    <StatCard Icon={Wallet} label={t("Teacher salaries to pay")} value={`$${data.pendingTeacherPayments.amount.toLocaleString()}`}
                        hint={data.pendingTeacherPayments.count ? t("{{count}} teacher(s) not yet paid this month", { count: data.pendingTeacherPayments.count }) : t("Everyone is paid this month")} tone="amber" to="/online/payments" />
                )}
                {isAdmin && data.monthlyRevenue && (
                    <StatCard Icon={BadgeDollarSign} label={t("Revenue in {{v0}}", {
                        v0: formatDate(data.monthlyRevenue.month, { month: "long" })
                    })} value={`$${data.monthlyRevenue.total.toLocaleString()}`} hint={t("Plans: {{plans}} · single courses: {{courses}} · course fees: {{fees}}", { plans: data.monthlyRevenue.payments, courses: data.monthlyRevenue.coursePurchases || 0, fees: data.monthlyRevenue.feePayments || 0 })} tone="green" to="/online/reports?range=month" />
                )}
                {isAdmin && data.courseFees && (
                    <StatCard Icon={HandCoins} label={t("Course fees to confirm")} value={data.courseFees.toConfirm}
                        hint={t("{{n}} approved student(s) have not paid yet", { n: data.courseFees.due })} tone={data.courseFees.toConfirm ? "amber" : "blue"} to="/online/fees" />
                )}
                {isAdmin && (
                    <StatCard Icon={ShieldCheck} label={t("Courses to approve")} value={data.coursesToApprove || 0}
                        hint={t("Teachers' courses waiting for your approval")} tone={data.coursesToApprove ? "amber" : "blue"} to="/online/manage" />
                )}
                {isAdmin && (
                    <StatCard Icon={Film} label={t("Videos to approve")} value={data.videosToApprove || 0}
                        hint={t("Self-paced course videos teachers uploaded")} tone={data.videosToApprove ? "amber" : "blue"} to="/online/course-videos" />
                )}
            </div>

            <div>
                <h2 className="mb-3 font-bold text-gray-900 dark:text-white">{t("Quick actions")}</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {isAdmin ? <QuickAction to="/online/manage/new" Icon={Plus} label={t("Start a new course")} /> : <QuickAction to="/online/lessons" Icon={Radio} label={t("Lessons & live classes")} />}
                    {isAdmin ? <QuickAction to="/online/applications?status=pending" Icon={UserCheck} label={t("Approve applications")} /> : <QuickAction to="/online/manage" Icon={BookOpen} label={t("My courses")} />}
                    <QuickAction to="/online/attendance" Icon={CalendarCheck} label={t("Mark attendance")} />
                    {isAdmin ? <QuickAction to="/online/payments" Icon={Wallet} label={t("Pay teachers")} /> : <QuickAction to="/online/lessons" Icon={PlaySquare} label={t("Lessons & videos")} />}
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Panel title={t("Recent enrollments")}>
                    {!data.recentEnrollments?.length ? <EmptyState Icon={GraduationCap} title={t("No enrollments yet")} text={t("Approved applications appear here.")} /> : (
                        <ul className="divide-y divide-gray-100 dark:divide-gray-800 -my-2">
                            {data.recentEnrollments.map((e) => (
                                <li key={e._id} className="flex items-center gap-3 py-3">
                                    <Avatar user={e.student} size="sm" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{e.student?.fullName}</span>
                                        <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{e.course?.title}</span>
                                    </span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">{dateLabel(e.at)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>
                {isAdmin && (
                    <Panel title={t("Recent payments")} action={<Link to="/admin/payments" className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">{t("All payments")}</Link>}>
                        {!data.recentPayments?.length ? <EmptyState Icon={Receipt} title={t("No payments yet")} /> : (
                            <ul className="divide-y divide-gray-100 dark:divide-gray-800 -my-2">
                                {data.recentPayments.map((p) => (
                                    <li key={p._id} className="flex items-center gap-3 py-3">
                                        <Avatar user={p.user} size="sm" />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{p.user?.fullName}</span>
                                            <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{p.kind === "fee" ? `${t("Course fee")}: ` : p.kind === "course" ? `${t("Single course")}: ` : ""}{p.plan} · {p.methodName || METHOD_NAMES[p.method] || p.method || "—"}</span>
                                        </span>
                                        <span className="text-right">
                                            <span className="block text-sm font-bold text-gray-900 dark:text-white">${p.amount}</span>
                                            <span className="block text-xs text-gray-500 dark:text-gray-400">{dateLabel(p.at)}</span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>
                )}
            </div>
        </Page>
        </div>
    );
};

export default OnlineDashboard;
