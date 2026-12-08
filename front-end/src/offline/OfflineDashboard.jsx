import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, BadgeDollarSign, BookOpen, Film, GraduationCap, Loader2, PlusCircle, ShieldCheck, Sparkles, Upload, Users } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, Panel, StatCard, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, dateLabel } from "../online/onlineKit.jsx";
import { PageHeading, primaryButton, secondaryButton } from "../online/teachingKit.jsx";
import { money } from "./offlineKit.jsx";
import { useT, formatDate } from "../i18n/online.js";

const ProgressBar = ({ value }) => (
    <span className="flex items-center gap-2">
        <span className="h-2 w-20 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><span className="block h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500" style={{ width: `${value}%` }} /></span>
        <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">{value}%</span>
    </span>
);

// Offline → Report: how the self-paced courses are doing (admins also see sales and plans)
const OfflineDashboard = () => {
    const t = useT();
    const { user, OfflineRequest } = useApi();
    const [data, setData] = useState(null);
    const live = useLiveRound();
    const [courses, setCourses] = useState(null);
    const admin = user?.role === "admin";

    useEffect(() => {
        let cancelled = false;
        OfflineRequest("/manage/report", { method: "GET" }).then((res) => !cancelled && setData((old) => res.data || old));
        OfflineRequest("/manage/courses", { method: "GET" }).then((res) => !cancelled && setCourses((old) => res.data || old || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [live]);

    if (!data) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    const { totals } = data;
    // where each course row leads: a created course opens its editor, a built-in one its videos
    const linkFor = (row) => {
        const made = courses?.find((c) => c.slug === row.id);
        return made ? `/offline/courses/${made._id}` : `/offline/videos?course=${row.id}`;
    };

    return (
        <Page>
            <PageHeading eyebrow={t("Self-paced courses")} title={t("Report")}
                text={admin ? t("Learners, progress, completions and sales of the self-paced courses.") : t("How learners are doing in the self-paced courses.")}>
                <Link to="/offline/courses/new" className={primaryButton}><PlusCircle className="h-4 w-4" /> {t("Create a new course")}</Link>
                <Link to="/offline/videos" className={secondaryButton}><Upload className="h-4 w-4" /> {t("Upload a video")}</Link>
            </PageHeading>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard Icon={Users} label={t("Learners")} value={totals.learners} hint={t("{{n}} active this week", { n: totals.activeThisWeek })} tone="blue" />
                <StatCard Icon={Sparkles} label={t("New learners this month")} value={totals.newThisMonth} tone="violet" />
                <StatCard Icon={Award} label={t("Certificates earned")} value={totals.certificates} hint={t("Courses completed")} tone="green" />
                <StatCard Icon={BookOpen} label={t("Courses")} value={totals.courses} hint={totals.drafts ? t("{{n}} not published yet", { n: totals.drafts }) : t("All published")} tone="blue" to="/offline/courses" />
                <StatCard Icon={Film} label={t("Videos to approve")} value={totals.videosToApprove} hint={t("Uploaded by teachers")} tone={totals.videosToApprove ? "amber" : "blue"} to="/offline/videos" />
                <StatCard Icon={ShieldCheck} label={t("Courses to approve")} value={totals.coursesToApprove} hint={t("Sent by teachers")} tone={totals.coursesToApprove ? "amber" : "blue"} to="/offline/courses" />
                {admin && (
                    <StatCard Icon={BadgeDollarSign} label={t("Single-course sales")} value={money(totals.salesTotal)}
                        hint={t("{{n}} sold · {{amount}} in {{month}}", { n: totals.coursesSold, amount: money(totals.salesThisMonth), month: formatDate(totals.month, { month: "long" }) })} tone="green" to="/admin/payments" />
                )}
                {admin && <StatCard Icon={GraduationCap} label={t("Active plans")} value={totals.activePlans} hint={t("{{n}} free trials running", { n: totals.activeTrials })} tone="rose" to="/admin/payments" />}
            </div>

            <Panel title={t("Courses")} action={<Link to="/offline/courses" className="text-sm font-semibold text-blue-600 hover:underline dark:text-sky-400">{t("Manage courses")}</Link>}>
                <div className="-mx-5 -my-5 overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-sm">
                        <thead className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                <th className="px-5 py-3 font-semibold">{t("Course")}</th>
                                <th className="px-3 py-3 font-semibold">{t("Learners")}</th>
                                <th className="px-3 py-3 font-semibold">{t("Active this week")}</th>
                                <th className="px-3 py-3 font-semibold">{t("Average progress")}</th>
                                <th className="px-3 py-3 font-semibold">{t("Completed")}</th>
                                <th className="px-3 py-3 font-semibold">{t("Videos")}</th>
                                {admin && <th className="px-5 py-3 text-right font-semibold">{t("Sold")}</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {data.courses.map((row) => (
                                <tr key={row.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                                    <td className="px-5 py-3">
                                        <Link to={linkFor(row)} className="font-semibold text-gray-900 hover:text-blue-600 dark:text-white dark:hover:text-sky-300">{row.title}</Link>
                                        <span className="ml-2 align-middle"><Badge tone={row.builtIn ? "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300" : "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"}>{row.builtIn ? t("Built-in") : t("Created")}</Badge></span>
                                        <span className="block text-xs text-gray-500 dark:text-gray-400">{row.lessons === 1 ? t("1 lesson") : t("{{n}} lessons", { n: row.lessons })}</span>
                                    </td>
                                    <td className="px-3 py-3 font-semibold text-gray-900 dark:text-white">{row.learners}</td>
                                    <td className="px-3 py-3 text-gray-600 dark:text-gray-300">{row.activeThisWeek}</td>
                                    <td className="px-3 py-3"><ProgressBar value={row.averageProgress} /></td>
                                    <td className="px-3 py-3 text-gray-600 dark:text-gray-300">{row.completed}</td>
                                    <td className="px-3 py-3 text-gray-600 dark:text-gray-300">
                                        {row.videos}{row.pendingVideos > 0 && <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">{t("+{{n}} waiting", { n: row.pendingVideos })}</span>}
                                    </td>
                                    {admin && <td className="px-5 py-3 text-right text-gray-600 dark:text-gray-300">{row.purchases} · <span className="font-semibold text-gray-900 dark:text-white">{money(row.revenue)}</span></td>}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Panel>

            <div className={`grid gap-6 ${admin ? "lg:grid-cols-2" : ""}`}>
                <Panel title={t("Recent certificates")}>
                    {data.recentCertificates.length === 0 ? <EmptyState Icon={Award} title={t("No certificates yet")} text={t("They appear here when learners finish a course.")} /> : (
                        <ul className="space-y-3">
                            {data.recentCertificates.map((c) => (
                                <li key={c._id} className="flex items-center gap-3">
                                    <Avatar user={c.user} size="sm" />
                                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{c.user.fullName}</span><span className="block truncate text-xs text-gray-500 dark:text-gray-400">{c.course}</span></span>
                                    <span className="text-xs text-gray-400">{dateLabel(c.at)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>
                {admin && (
                    <Panel title={t("Recent course sales")}>
                        {data.recentPurchases.length === 0 ? <EmptyState Icon={BadgeDollarSign} title={t("No course sales yet")} /> : (
                            <ul className="space-y-3">
                                {data.recentPurchases.map((p) => (
                                    <li key={p._id} className="flex items-center gap-3">
                                        <Avatar user={p.user} size="sm" />
                                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{p.user.fullName}</span><span className="block truncate text-xs text-gray-500 dark:text-gray-400">{p.course}</span></span>
                                        <span className="text-right"><span className="block text-sm font-bold text-emerald-600 dark:text-emerald-400">{money(p.amount)}</span><span className="block text-xs text-gray-400">{dateLabel(p.at)}</span></span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>
                )}
            </div>
        </Page>
    );
};

export default OfflineDashboard;
