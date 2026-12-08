import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight, CalendarCheck, Check, CheckCircle2, Clock, Clock3, FileCheck2, GraduationCap, Hourglass, Loader2, MonitorPlay, Repeat, Search, Wallet, XCircle
} from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, FEE_STATUS, STATUS, dateLabel, durationLabel, monthLabel, rateTone } from "./onlineKit.jsx";
import { CourseCover } from "./components/OnlineCourseCard.jsx";
import { useT, quiet } from "../i18n/online.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";

const ENROLLED = ["approved", "completed"];

// Applied → Accepted → Paid → Classroom
const Steps = ({ app }) => {
    const t = useT();
    const enrolled = ENROLLED.includes(app.status);
    const free = !app.fee || app.fee.status === "none";
    const paid = free || ["paid", "waived"].includes(app.fee?.status);
    const steps = [
        [t("Applied"), true],
        [t("Accepted"), enrolled],
        ...(free ? [] : [[app.fee?.status === "pending" ? t("Checking payment") : t("Paid"), enrolled && paid]]),
        [app.status === "completed" ? t("Completed") : t("Classroom"), enrolled && paid]
    ];
    const current = steps.findIndex(([, done]) => !done);
    return (
        <ol className="flex items-center" aria-label={t("Progress")}>
            {steps.map(([label, done], i) => (
                <li key={label} className={`flex items-center ${i < steps.length - 1 ? "flex-1" : ""}`}>
                    <span className="flex flex-col items-center gap-1">
                        <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold transition ${done
                            ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30"
                            : i === current ? "bg-white text-blue-600 ring-2 ring-blue-500 dark:bg-gray-900" : "bg-gray-100 text-gray-400 dark:bg-gray-800"}`}>
                            {done ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
                        </span>
                        <span className={`whitespace-nowrap text-[11px] font-semibold ${done ? "text-emerald-700 dark:text-emerald-400" : i === current ? "text-blue-700 dark:text-blue-300" : "text-gray-400"}`}>{label}</span>
                    </span>
                    {i < steps.length - 1 && <span className={`mx-1.5 mb-5 h-0.5 flex-1 rounded-full ${steps[i + 1][1] ? "bg-emerald-400" : "bg-gray-200 dark:bg-gray-700"}`} />}
                </li>
            ))}
        </ol>
    );
};

// The fee box: what to do next
const NextStep = ({ app }) => {
    const t = useT();
    const fee = app.fee;
    const amount = fee?.remaining ?? fee?.amount;
    if (app.status === "pending") return (
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900/60">
            <Hourglass className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <p>{t("Your application is being reviewed. We'll tell you as soon as it is done.")}</p>
        </div>
    );
    if (app.status === "rejected" || app.status === "withdrawn" || app.status === "dropped") return null;
    if (fee?.status === "unpaid") return (
        <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-rose-50 to-orange-50 p-4 ring-1 ring-rose-200 sm:flex-row sm:items-center dark:from-rose-950/30 dark:to-orange-950/20 dark:ring-rose-900/60">
            <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-white text-rose-600 shadow-sm dark:bg-gray-900"><Wallet className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-rose-900 dark:text-rose-200">
                    {fee.period?.number > 1 ? t("Month {{n}} has started", { n: fee.period.number }) : t("Pay the first month to open your classroom")}
                </p>
                <p className="mt-0.5 text-xs text-rose-800/80 dark:text-rose-300/80">
                    {fee.period?.start ? monthLabel(fee.period) : t("The fee is monthly")}{fee.paidAmount > 0 ? ` · ${t("${{paid}} already paid", { paid: fee.paidAmount })}` : ""}
                </p>
            </div>
            <Link to={`/online/pay/${app._id}`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 active:scale-[0.98]">
                {t("Pay ${{amount}}", { amount })} <ArrowRight className="h-4 w-4" />
            </Link>
        </div>
    );
    if (fee?.status === "pending") return (
        <div className="flex flex-col gap-3 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200 sm:flex-row sm:items-center dark:bg-amber-950/30 dark:ring-amber-900/60">
            <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-white text-amber-600 shadow-sm dark:bg-gray-900"><Clock3 className="h-5 w-5" /></span>
            <p className="flex-1 text-sm font-medium text-amber-900 dark:text-amber-200">{t("Your payment is being checked. The classroom opens as soon as it is confirmed.")}</p>
            <Link to={`/online/pay/${app._id}`} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:bg-gray-900 dark:text-amber-300">{t("View payment")}</Link>
        </div>
    );
    if (!app.course) return null;
    return (
        <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-blue-50 to-emerald-50 p-4 ring-1 ring-blue-100 sm:flex-row sm:items-center dark:from-blue-950/30 dark:to-emerald-950/20 dark:ring-blue-900/60">
            <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-white text-emerald-600 shadow-sm dark:bg-gray-900"><CheckCircle2 className="h-5 w-5" /></span>
            <p className="flex-1 text-sm font-semibold text-gray-800 dark:text-gray-100">
                {app.status === "completed" ? t("You finished this course. Well done!") : t("Your classroom is open")}
                {fee && fee.status !== "none" && <span className="ml-2 align-middle"><Badge tone={FEE_STATUS[fee.status].tone}>{FEE_STATUS[fee.status].label}</Badge></span>}
            </p>
            <Link to={`/online/classroom/${app.course._id}`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.98]">
                <MonitorPlay className="h-4 w-4" /> {t("Open classroom")}
            </Link>
        </div>
    );
};

const Chip = ({ Icon, children }) => (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs text-gray-700 dark:bg-gray-800/70 dark:text-gray-300">
        <Icon className="h-3.5 w-3.5 flex-shrink-0 text-blue-600 dark:text-sky-400" />{children}
    </span>
);

// Online → My applications: a student's courses and the next step in each
const MyApplications = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [list, setList] = useState(null);
    const [attendance, setAttendance] = useState({});
    const [message, setMessage] = useState("");
    const [round, setRound] = useState(0);
    const live = useLiveRound();

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/my-applications", { method: "GET" }).then((res) => !cancelled && setList((old) => res.data || old || []));
        OnlineRequest("/my-attendance", { method: "GET" }).then((res) => !cancelled && setAttendance((old) => res.data?.byCourse || old));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [round, live]);

    const withdraw = async (app) => {
        if (!await confirmDialog(t("Withdraw your application for {{title}}?", { title: app.course?.title }))) return;
        const res = await OnlineRequest(`/my-applications/${app._id}`, { method: "DELETE" });
        setMessage(res.message);
        setRound((n) => n + 1);
    };

    return (
        <Page>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{t("My applications")}</h1>
                    <p className="mt-1 text-gray-500 dark:text-gray-400">{t("Your online courses. You are accepted as soon as you apply; pay each month to keep your classroom open.")}</p>
                </div>
                <Link to="/online/courses" className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700">
                    <Search className="h-4 w-4" /> {t("Browse available courses")}</Link>
            </div>
            {message && <p role="status" className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:bg-blue-950/30 dark:text-blue-300">{message}</p>}

            {!list ? (
                <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-7 w-7 animate-spin text-gray-400" /></div>
            ) : !list.length ? (
                <div className="rounded-3xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={FileCheck2} title={t("No applications yet")} text={t("Find a course that suits you and apply for a place.")} />
                </div>
            ) : (
                <ul className="space-y-5">
                    {list.map((app) => {
                        const c = app.course;
                        const s = c?.schedule || {};
                        const rate = attendance[c?._id];
                        const inactive = ["rejected", "withdrawn", "dropped"].includes(app.status);
                        return (
                            <li key={app._id} className={`rounded-3xl border bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6 dark:bg-gray-900 ${inactive ? "border-gray-200 opacity-75 dark:border-gray-800" : "border-gray-200/80 dark:border-gray-800"}`}>
                                {/* Header: picture, course and status */}
                                <div className="flex flex-col gap-5 sm:flex-row">
                                    {c ? (
                                        <Link to={`/online/courses/${c.slug}`} className="block w-full flex-shrink-0 overflow-hidden rounded-2xl ring-1 ring-black/5 sm:w-48 dark:ring-white/10">
                                            <CourseCover course={{ ...c, coverImage: c.coverImage ? `/uploads/course-images/${c.coverImage}` : "" }} className={inactive ? "grayscale" : ""} />
                                        </Link>
                                    ) : (
                                        <div className="grid aspect-[16/10] w-full flex-shrink-0 place-items-center rounded-2xl bg-gray-100 text-gray-400 sm:w-48 dark:bg-gray-800"><GraduationCap className="h-10 w-10" /></div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            {c && <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-600 dark:text-sky-400">{t(c.category)} · {t(c.level)} · {durationLabel(c)}</p>}
                                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${STATUS[app.status].tone}`}>
                                                {app.status === "rejected" ? <XCircle className="h-3.5 w-3.5" /> : app.status === "pending" ? <Hourglass className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                                                {STATUS[app.status].label}
                                            </span>
                                        </div>
                                        <h2 className="mt-1 text-xl font-extrabold leading-snug text-gray-900 dark:text-white">
                                            {c ? <Link to={`/online/courses/${c.slug}`} className="hover:text-blue-700 dark:hover:text-sky-300">{quiet(c.title)}</Link> : t("Course removed")}
                                        </h2>
                                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400"><span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono dark:bg-gray-800">{app.code}</span> · {t("applied {{date}}", { date: dateLabel(app.createdAt) })}</p>
                                        {c && !inactive && (
                                            <div className="mt-3 flex flex-wrap gap-1.5">
                                                {s.days?.length > 0 && <Chip Icon={Repeat}>{s.days.map((d) => t(d)).join(" · ")}</Chip>}
                                                {s.time && <Chip Icon={Clock}>{s.time}</Chip>}
                                                {s.startDate && <Chip Icon={CalendarCheck}>{dateLabel(s.startDate)}{s.endDate ? ` – ${dateLabel(s.endDate)}` : ""}</Chip>}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Progress */}
                                {!inactive && <div className="mt-5 rounded-2xl bg-gray-50 px-4 pb-2 pt-4 sm:px-8 dark:bg-gray-800/40"><Steps app={app} /></div>}

                                {ENROLLED.includes(app.status) && rate && rate.rate !== null && rate.rate !== undefined && (
                                    <div className="mt-4">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-semibold text-gray-600 dark:text-gray-400">{t("Attendance")}</span>
                                            <span><strong className={rateTone(rate.rate)}>{rate.rate}%</strong> <span className="text-gray-400">· {t("{{present}} present, {{late}} late, {{absent}} absent", rate)}</span></span>
                                        </div>
                                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                                            <div className={`h-full rounded-full ${rate.rate >= 80 ? "bg-emerald-500" : rate.rate >= 60 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${rate.rate}%` }} />
                                        </div>
                                    </div>
                                )}

                                {app.review?.note && app.review.note !== "Accepted automatically" && (
                                    <p className="mt-4 text-sm text-gray-700 dark:text-gray-300">{app.status === "rejected" ? t("Reason") : t("Note")}: {app.review.note}</p>
                                )}

                                {/* What to do next */}
                                <div className="mt-4 empty:hidden"><NextStep app={app} /></div>

                                {app.status === "pending" && (
                                    <button type="button" onClick={() => withdraw(app)} className="mt-3 text-xs font-semibold text-gray-500 hover:text-red-600">{t("Withdraw")}</button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </Page>
    );
};

export default MyApplications;
