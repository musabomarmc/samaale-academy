import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, CalendarDays, FileText, Loader2, UserRound } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { EmptyState, Page, Panel } from "../../components/DashboardKit.jsx";
import { dateLabel, STATUS, FEE_STATUS } from "./onlineKit.jsx";
import { useT } from "../../i18n/online.js";

const MyReport = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [report, setReport] = useState(null);

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/my-report", { method: "GET" }).then((res) => !cancelled && setReport(res.success ? res.data : { error: res.message }));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!report) return <Page><div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div></Page>;
    if (report.error) return <Page><p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{report.error}</p></Page>;

    const { profile, applications, attendance } = report;
    const fields = [
        [t("Email"), profile.email], [t("Phone"), profile.phone], [t("Student ID"), profile.student?.studentId],
        [t("Date of birth"), profile.dateOfBirth ? dateLabel(profile.dateOfBirth) : ""], [t("Gender"), profile.gender],
        [t("Nationality"), profile.nationality], [t("Address"), [profile.address, profile.city, profile.country].filter(Boolean).join(", ")],
        [t("Faculty"), profile.student?.faculty], [t("Department"), profile.student?.department], [t("Grade"), profile.student?.grade]
    ].filter(([, value]) => value);
    const counts = applications.reduce((acc, app) => { acc[app.status] = (acc[app.status] || 0) + 1; return acc; }, {});

    return (
        <Page>
            <div>
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{t("My report")}</h1>
                <p className="mt-1 text-gray-500 dark:text-gray-400">{t("Your account details, course applications, attendance and fee records.")}</p>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
                <Panel>
                    <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white"><UserRound className="h-5 w-5 text-blue-600" />{t("My information")}</h2>
                    <dl className="grid gap-3 sm:grid-cols-2">
                        {[[t("Name"), profile.fullName || `${profile.firstName} ${profile.lastName || ""}`], ...fields].map(([label, value]) => <div key={label}><dt className="text-xs text-gray-500">{label}</dt><dd className="break-words text-sm font-medium text-gray-900 dark:text-white">{value}</dd></div>)}
                    </dl>
                </Panel>
                <Panel>
                    <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white"><BadgeCheck className="h-5 w-5 text-emerald-600" />{t("My course summary")}</h2>
                    <div className="grid grid-cols-2 gap-3">
                        {[[t("Applications"), applications.length], [t("Enrolled"), (counts.approved || 0) + (counts.completed || 0)], [t("Waiting"), counts.pending || 0], [t("Completed"), counts.completed || 0]].map(([label, value]) => <div key={label} className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800"><p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p><p className="text-xs text-gray-500">{label}</p></div>)}
                    </div>
                </Panel>
            </div>
            <Panel>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white"><FileText className="h-5 w-5 text-violet-600" />{t("Course records")}</h2>
                {!applications.length ? <EmptyState Icon={FileText} title={t("No course records yet")} text={t("Your applications and course progress will appear here.")} /> : (
                    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                        {applications.map((app) => {
                            const stats = app.course && attendance[String(app.course._id)];
                            const feeRecords = [...(app.feeHistory || []), ...(app.fee?.status ? [{ ...app.fee, period: app.fee.period, current: true }] : [])];
                            return <li key={app._id} className="py-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div><p className="font-semibold text-gray-900 dark:text-white">{app.course?.title || t("Course removed")}</p><p className="text-xs text-gray-500">{app.code} · {t("Applied {{date}}", { date: dateLabel(app.createdAt) })}</p></div>
                                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS[app.status]?.tone || "bg-gray-100 text-gray-700"}`}>{t(STATUS[app.status]?.label || app.status)}</span>
                                </div>
                                {stats && <p className="mt-2 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300"><CalendarDays className="h-4 w-4" />{t("Attendance")}: {stats.rate ?? "—"}% · {t("{{present}} present, {{late}} late, {{absent}} absent", stats)}</p>}
                                {feeRecords.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{feeRecords.map((fee, i) => <span key={`${fee.period?.number || i}-${i}`} className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300">{fee.current ? t("Current fee") : t("Fee {{n}}", { n: fee.period?.number || i + 1 })}: ${fee.amount ?? 0} · {t(FEE_STATUS[fee.status]?.label || fee.status)}</span>)}</div>}
                                {app.course?.slug && <Link to={`/online/courses/${app.course.slug}`} className="mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline">{t("View course")}</Link>}
                            </li>;
                        })}
                    </ul>
                )}
            </Panel>
        </Page>
    );
};

export default MyReport;
