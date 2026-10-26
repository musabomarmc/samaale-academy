import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Film, BookOpen, CalendarClock, Clock, Crown } from "lucide-react";
import { useSubscription, timeLeft } from "../context/subscription.context.jsx";
import { courses } from "../pages/offline/courses.js";
import { formatDate } from "../utils/format.js";
import { useT, rich } from "../i18n/online.js";
import StartTrial from "./StartTrial.jsx";

// remaining: e.g. "{{n}} videos remaining"
const Meter = ({ Icon, label, used, total, remaining, tone = "bg-blue-500" }) => {
    const t = useT();
    const percent = total ? Math.min(100, Math.round((used / total) * 100)) : 0;
    return (
        <div className="rounded-xl p-4 bg-gray-50 dark:bg-gray-800/60">
            <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-300"><Icon className="h-4 w-4" /> {t(label)}</span>
                <span className="font-semibold text-gray-900 dark:text-white">{used} / {total}</span>
            </div>
            <div className="mt-2.5 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                <div className={`h-full rounded-full ${tone}`} style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{t(remaining, { n: Math.max(0, total - used) })}</p>
        </div>
    );
};

// Current time, refreshed every minute so "time left" stays accurate on an open page
const useNow = () => {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 60000);
        return () => clearInterval(timer);
    }, []);
    return now;
};

// The student's plan: time left, and for the free trial a usage tracker
const PlanStatus = ({ compact = false }) => {
    const t = useT();
    const { summary, loaded } = useSubscription();
    const now = useNow();
    if (!loaded || !summary || summary.staff) return null;

    const { current, trial, pending, upcoming, trialAvailable, hadPlan } = summary;

    if (!current) {
        // Offer the trial first only to learners who never had a plan; it starts when they press Start and pick a course
        const offerTrial = trialAvailable && !hadPlan && !pending?.length;
        const trialButton = (cls) => <StartTrial className={cls}>{t("Start free trial")}</StartTrial>;
        return (
            <section className="rounded-2xl p-6 bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex flex-col sm:flex-row sm:items-center gap-4">
                <Sparkles className="h-8 w-8 text-blue-200 flex-shrink-0" />
                <div className="flex-1">
                    <h2 className="text-lg font-bold">{offerTrial ? t("Start your free 7-day trial") : hadPlan ? t("Your plan has ended") : t("You don't have an active plan")}</h2>
                    <p className="text-sm text-blue-100">
                        {pending?.length ? t("Your {{planName}} payment is waiting for confirmation.", { planName: pending[0].planName })
                            : offerTrial ? t("1 course of your choice, 5 videos a day — no payment needed. It starts only when you press Start.")
                                : t("Choose a plan from $0.50 to unlock every course again. Your progress is saved.")}
                    </p>
                </div>
                <div className="flex flex-col sm:items-end gap-2">
                    {offerTrial
                        ? trialButton("px-5 py-2.5 rounded-xl bg-white text-blue-700 font-semibold text-sm hover:bg-blue-50 text-center")
                        : <Link to="/pricing" className="px-5 py-2.5 rounded-xl bg-white text-blue-700 font-semibold text-sm hover:bg-blue-50 text-center">{t("See plans")}</Link>}
                    {!offerTrial && trialAvailable && !pending?.length && trialButton("text-xs font-semibold text-blue-100 hover:text-white underline underline-offset-2")}
                </div>
            </section>
        );
    }

    const totalMs = new Date(current.expiresAt) - new Date(current.startsAt);
    const leftMs = Math.max(0, new Date(current.expiresAt) - now);
    const timePercent = Math.round(((totalMs - leftMs) / totalMs) * 100);
    const isTrial = current.plan === "trial";
    const isDay = current.plan === "day";
    const daysTotal = current.totalDays;
    const daysLeft = Math.min(daysTotal, Math.ceil(leftMs / 86400000));

    return (
        <section className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <span className={`p-2.5 rounded-xl ${isTrial ? "bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400" : "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"}`}>
                        {isTrial ? <Sparkles className="h-5 w-5" /> : <Crown className="h-5 w-5" />}
                    </span>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">{isTrial ? t("Free trial") : t("Active subscription")}</p>
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t(current.planName)}</h2>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                        <Clock className="h-4 w-4" /> {rich(t("<b>{{time}}</b> left", { time: timeLeft(current.expiresAt) }), { b: (x) => <strong className="text-gray-900 dark:text-white">{x}</strong> })}</span>
                    <Link to="/pricing" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">
                        {isTrial ? t("Upgrade") : t("Renew")}
                    </Link>
                </div>
            </div>

            {/* Time left in the plan */}
            <div className="mt-5">
                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                    <span>{isDay ? t("{{v0}} hours remaining until expiry", { v0: Math.max(0, Math.ceil(leftMs / 3600000)) }) : t("{{daysLeft}} of {{daysTotal}} days remaining", { daysLeft, daysTotal })}</span>
                    <span>{t("Ends {{date}}", { date: formatDate(current.expiresAt, true) })}</span>
                </div>
                <div className="h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div className={`h-full rounded-full ${isTrial ? "bg-amber-500" : "bg-blue-500"}`} style={{ width: `${timePercent}%` }} />
                </div>
            </div>

            {trial && (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <Meter Icon={Film} label={t("Videos watched today")} used={trial.videosToday} total={trial.dailyLimit} remaining="{{n}} videos remaining" tone={trial.videosRemaining ? "bg-blue-500" : "bg-red-500"} />
                    <Meter Icon={BookOpen} label={t("Trial courses used")} used={trial.coursesUsed} total={trial.courseLimit} remaining="{{n}} courses remaining" tone="bg-violet-500" />
                    {!compact && (
                        <p className="sm:col-span-2 text-xs text-gray-500 dark:text-gray-400">
                            {trial.trialCourses.length
                                ? <>{t("Your trial course:")} <strong>{trial.trialCourses.map((id) => courses.find((c) => c.id === id)?.courseName || id).join(", ")}</strong>. </>
                                : ""}{t("The video counter resets at {{time}}.", { time: new Date(trial.resetsAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) })}
                                                    </p>
                    )}
                </div>
            )}

            {(upcoming?.length > 0 || pending?.length > 0) && (
                <div className="mt-4 space-y-1.5 text-sm">
                    {upcoming.map((s) => (
                        <p key={s._id} className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                            <CalendarClock className="h-4 w-4 text-emerald-500" /> {t("{{plan}} starts {{date}}", { plan: t(s.planName), date: formatDate(s.startsAt, true) })}
                        </p>
                    ))}
                    {pending.map((s) => (
                        <p key={s._id} className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                            <Clock className="h-4 w-4" /> {t("{{plan}}: payment waiting for confirmation", { plan: t(s.planName) })}</p>
                    ))}
                </div>
            )}
        </section>
    );
};

export default PlanStatus;
