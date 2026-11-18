import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarClock, CircleCheck, ClipboardCheck, Clock, Infinity as InfinityIcon, ListChecks, Radio, Star } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { useT, verbatim, formatDate } from "../../i18n/online.js";

// In the student's classroom: the course's quizzes and assignments. A quiz that is live right now gets a big
// "Join now" card. Checked again every 15 seconds so a quiz the teacher starts shows up quickly.
const ClassroomAssessments = ({ courseId }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [data, setData] = useState(null);

    useEffect(() => {
        let cancelled = false;
        const load = () => OnlineRequest(`/classroom/${courseId}/assessments`, { method: "GET" }).then((res) => !cancelled && res.success && setData(res.data));
        load();
        const timer = setInterval(load, 15000);
        return () => { cancelled = true; clearInterval(timer); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId]);

    if (!data || (!data.quizzes.length && !data.assignments.length)) return null;
    const live = data.quizzes.filter((q) => q.state === "live");

    return (
        <section className="space-y-3">
            {live.map((q) => (
                <Link key={q._id} to={`/online/quiz/${q._id}`} className="plan-rise group relative flex items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-red-500 via-rose-500 to-fuchsia-600 p-5 text-white shadow-xl shadow-rose-500/25 transition hover:-translate-y-0.5">
                    <span className="relative flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-white/20"><Radio className="h-6 w-6" /><span className="absolute inset-0 animate-ping rounded-2xl bg-white/20" /></span>
                    <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold uppercase tracking-[0.2em] text-white/80">{t("Quiz live now")}</span>
                        <span className="block truncate text-lg font-extrabold">{verbatim(q.title)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 font-bold text-rose-600 shadow transition group-hover:gap-2.5">{t("Join now")} <ArrowRight className="h-4 w-4" /></span>
                </Link>
            ))}

            <div className="grid gap-3 md:grid-cols-2">
                {data.quizzes.filter((q) => q.state !== "live").map((q) => (
                    <Link key={q._id} to={`/online/quiz/${q._id}`} className="plan-rise flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
                        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300"><ListChecks className="h-5 w-5" /></span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-400">{t("Quiz")}</span>
                            <span className="block truncate font-semibold text-gray-900 dark:text-white">{verbatim(q.title)}</span>
                            <span className="block text-xs text-gray-500 dark:text-gray-400">
                                {q.state === "finished" ? (q.took ? t("Your score: {{s}} / {{p}}", { s: q.score, p: q.totalPoints }) : t("You did not take it"))
                                    : q.scheduledFor ? <span className="inline-flex items-center gap-1"><CalendarClock className="h-3 w-3" /> {formatDate(q.scheduledFor, { day: true, month: "short", time: true })} · {t("everyone starts together")}</span>
                                        : t("Your teacher will start it · everyone starts together")}
                            </span>
                        </span>
                        {q.state === "finished" && q.took ? <CircleCheck className="h-5 w-5 text-emerald-500" /> : <ArrowRight className="h-4 w-4 text-gray-400" />}
                    </Link>
                ))}
                {data.assignments.map((a) => (
                    <Link key={a._id} to={`/online/assignment/${a._id}`} className="plan-rise flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
                        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300"><ClipboardCheck className="h-5 w-5" /></span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-400">{t("Assignment")}</span>
                            <span className="block truncate font-semibold text-gray-900 dark:text-white">{verbatim(a.title)}</span>
                            <span className="flex flex-wrap items-center gap-x-2 text-xs text-gray-500 dark:text-gray-400">
                                {a.state === "submitted" ? t("Your score: {{s}} / {{p}}", { s: a.score, p: a.totalPoints })
                                    : a.state === "working" ? <span className="font-semibold text-blue-600 dark:text-sky-400">{a.endsAt ? t("In progress · until {{time}}", { time: formatDate(a.endsAt, { day: true, month: "short", time: true }) }) : t("In progress · continue")}</span>
                                        : a.state === "upcoming" ? <span className="inline-flex items-center gap-1"><CalendarClock className="h-3 w-3" /> {t("Opens {{date}}", { date: formatDate(a.startsAt, { day: true, month: "short", time: true }) })}</span>
                                        : a.state === "missed" ? t("Closed")
                                            : <>
                                                <span className="inline-flex items-center gap-1">{a.endsAt ? <><Clock className="h-3 w-3" /> {t("Until {{date}}", { date: formatDate(a.endsAt, { day: true, month: "short", time: true }) })}</> : <><InfinityIcon className="h-3 w-3" /> {t("No end time")}</>}</span>
                                                <span className="inline-flex items-center gap-1"><Star className="h-3 w-3" /> {t("{{n}} points", { n: a.totalPoints })}</span>
                                            </>}
                            </span>
                        </span>
                        {a.state === "submitted" ? <CircleCheck className="h-5 w-5 text-emerald-500" /> : a.state === "new" ? <span className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold text-white">{t("Start")}</span> : <ArrowRight className="h-4 w-4 text-gray-400" />}
                    </Link>
                ))}
            </div>
        </section>
    );
};

export default ClassroomAssessments;
