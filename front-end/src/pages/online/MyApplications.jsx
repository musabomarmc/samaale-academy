import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileCheck2, Loader2, MonitorPlay, Wallet } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { Page, Panel, EmptyState } from "../../components/DashboardKit.jsx";
import { Badge, FEE_STATUS, STATUS, ScheduleLine, dateLabel, rateTone } from "./onlineKit.jsx";
import { useT } from "../../i18n/online.js";

// Online → My applications: a student's applications and where each one stands
const MyApplications = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [list, setList] = useState(null);
    const [attendance, setAttendance] = useState({});
    const [message, setMessage] = useState("");
    const [round, setRound] = useState(0);

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/my-applications", { method: "GET" }).then((res) => !cancelled && setList(res.data || []));
        OnlineRequest("/my-attendance", { method: "GET" }).then((res) => !cancelled && setAttendance(res.data?.byCourse || {}));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [round]);

    const withdraw = async (app) => {
        if (!window.confirm(t("Withdraw your application for {{title}}?", { title: app.course?.title }))) return;
        const res = await OnlineRequest(`/my-applications/${app._id}`, { method: "DELETE" });
        setMessage(res.message);
        setRound((n) => n + 1);
    };

    return (
        <Page>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{t("My applications")}</h1>
                    <p className="mt-1 text-gray-500 dark:text-gray-400">{t("Your applications to online courses. We email you as soon as one is reviewed.")}</p>
                </div>
                <Link to="/online/courses" className="rounded-xl bg-blue-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-blue-700">{t("Browse available courses")}</Link>
            </div>
            {message && <p role="status" className="rounded-xl bg-blue-50 dark:bg-blue-950/30 px-4 py-3 text-sm text-blue-800 dark:text-blue-300">{message}</p>}
            <Panel>
                {!list ? (
                    <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>
                ) : !list.length ? (
                    <EmptyState Icon={FileCheck2} title={t("No applications yet")} text={t("Find a course that suits you and apply for a place.")} />
                ) : (
                    <ul className="divide-y divide-gray-100 dark:divide-gray-800 -my-2">
                        {list.map((app) => (
                            <li key={app._id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start">
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-gray-900 dark:text-white">
                                        {app.course ? <Link to={`/online/courses/${app.course.slug}`} className="hover:underline">{app.course.title}</Link> : t("Course removed")}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400"><span className="font-mono">{app.code}</span> · {t("applied {{date}}", { date: dateLabel(app.createdAt) })}</p>
                                    {app.status === "approved" && app.course && <div className="mt-2"><ScheduleLine schedule={app.course.schedule} /></div>}
                                    {["approved", "completed"].includes(app.status) && attendance[app.course?._id] && (
                                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{t("Attendance:")} <strong className={rateTone(attendance[app.course._id].rate)}>{attendance[app.course._id].rate ?? "—"}%</strong>
                                            {" "}({t("{{present}} present, {{late}} late, {{absent}} absent", attendance[app.course._id])})</p>
                                    )}
                                    {app.review?.note && <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">{app.status === "rejected" ? t("Reason") : t("Note")}: {app.review.note}</p>}
                                    {app.status === "approved" && app.fee?.status === "unpaid" && (
                                        <p className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">{app.fee.period?.number > 1
                                            ? t("Month {{n}} has started: pay the remaining monthly fee of ${{amount}} to keep your classroom open.", { n: app.fee.period.number, amount: app.fee.remaining ?? app.fee.amount })
                                            : t("Pay the remaining first month's fee of ${{amount}} to open your classroom.", { amount: app.fee.remaining ?? app.fee.amount })}</p>
                                    )}
                                    {app.status === "approved" && app.fee?.status === "pending" && (
                                        <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">{t("Your payment is being checked. The classroom opens as soon as it is confirmed.")}</p>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                    <Badge tone={STATUS[app.status].tone}>{STATUS[app.status].label}</Badge>
                                    {["approved", "completed"].includes(app.status) && ["unpaid", "pending", "paid", "waived"].includes(app.fee?.status) && <Badge tone={FEE_STATUS[app.fee.status].tone}>{FEE_STATUS[app.fee.status].label}</Badge>}
                                    {app.status === "approved" && app.fee?.status === "unpaid" ? <Link to={`/online/pay/${app._id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"><Wallet className="h-3.5 w-3.5" /> {t("Pay ${{amount}}", { amount: app.fee.remaining ?? app.fee.amount })}</Link>
                                        : ["approved", "completed"].includes(app.status) && app.fee?.status === "pending" ? <Link to={`/online/pay/${app._id}`} className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("View payment")}</Link>
                                        : ["approved", "completed"].includes(app.status) && app.course && <Link to={`/online/classroom/${app.course._id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"><MonitorPlay className="h-3.5 w-3.5" /> {t("Open classroom")}</Link>}
                                    {app.status === "pending" && <button type="button" onClick={() => withdraw(app)} className="text-xs font-semibold text-gray-500 hover:text-red-600">{t("Withdraw")}</button>}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </Panel>
        </Page>
    );
};

export default MyApplications;
