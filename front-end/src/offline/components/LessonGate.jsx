import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Lock, Sparkles, Clock, BookLock, RefreshCw, ShoppingBag, WifiOff } from "lucide-react";
import { openedBefore, rememberOpenedLesson } from "../../utils/pwa.js";
import { useApi } from "../../context/api.context.jsx";
import { useSubscription } from "../../context/subscription.context.jsx";
import { courses } from "../courses.js";
import { useT, rich } from "../../i18n/online.js";
import { formatPrice } from "../../utils/format.js";
import StartTrial from "../../components/StartTrial.jsx";

const courseName = (id) => courses.find((c) => c.id === id)?.courseName || id;

const GateCard = ({ Icon, title, children, actions }) => {
    const t = useT();

    return (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 text-center">
            <span className="inline-flex p-4 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/30">
                <Icon className="h-7 w-7" />
            </span>
            <h3 className="mt-5 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">{t(title)}</h3>
            <div className="mt-2 text-slate-600 dark:text-slate-400 max-w-md mx-auto">{children}</div>
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">{actions}</div>
        </div>
    );
};

const primary = "inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition disabled:opacity-60";
const secondary = "inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition";

// Buying just this course (one payment) is always offered next to the plans
const BuyCourse = ({ courseId }) => {
    const t = useT();
    const { coursePrices, summary } = useSubscription();
    const price = coursePrices[courseId];
    if (price === undefined) return null;
    if (summary?.purchases?.some((p) => p.course === courseId && p.status === "pending")) {
        return <Link to="/my-plan" className={secondary}><Clock className="h-4 w-4" /> {t("Your payment for this course is being checked")}</Link>;
    }
    return <Link to={`/checkout/course/${courseId}`} className={secondary}><ShoppingBag className="h-4 w-4" /> {t("Buy this course for {{price}}", { price: formatPrice(price) })}</Link>;
};

// Shown instead of a lesson the student's plan doesn't cover
const PlanGate = ({ reason, usage, onRetry, courseId, trialAvailable }) => {
    const t = useT();
    const { addTrialCourse, planById } = useSubscription();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const buy = <BuyCourse courseId={courseId} />;
    const trialPlan = planById("trial");
    // The trial only starts when the learner presses this and confirms the course
    const startTrial = (label, cls = primary) => (
        <StartTrial course={courseId} onStarted={(chosen) => (chosen === courseId ? onRetry() : null)} className={cls}>
            <Sparkles className="h-4 w-4" /> {label}
        </StartTrial>
    );

    const addCourse = async () => {
        setBusy(true);
        const res = await addTrialCourse(courseId);
        setBusy(false);
        if (res.success) onRetry();
        else setError(res.message);
    };

    if (reason === "TRIAL_AVAILABLE") {
        return (
            <GateCard Icon={Sparkles} title={t("Try this course free for {{days}} days", { days: trialPlan?.days ?? 7 })}
                actions={<>
                    {startTrial(t("Start free trial"))}
                    <Link to="/pricing" className={secondary}>{t("See all plans")}</Link>
                    {buy}
                </>}>
                <p>{t("Your free trial covers one course of your choice and up to {{videos}} videos a day. No payment needed.", { videos: trialPlan?.dailyVideoLimit ?? 5 })} {t("It starts only when you press Start free trial.")}</p>
            </GateCard>
        );
    }

    // A paid plan ended: say so plainly; the free trial (if never used) is offered, never started for them
    if (reason === "PLAN_ENDED") {
        return (
            <GateCard Icon={Lock} title={t("Your plan has ended")}
                actions={<>
                    <Link to="/pricing" className={primary}>{t("Renew from $0.50")}</Link>
                    {buy}
                    {trialAvailable && startTrial(t("Use my free trial instead"), secondary)}
                </>}>
                <p>{t("Pick a plan to unlock every course again — your progress is saved.")} {t("Or buy just this course.")}</p>
                {trialAvailable && <p className="mt-2 text-sm">{t("You haven't used your free trial yet. It only starts if you choose it.")}</p>}
            </GateCard>
        );
    }

    // The trial has room for another course: add this one only if the learner says so
    if (reason === "TRIAL_CHOOSE_COURSE") {
        return (
            <GateCard Icon={BookLock} title={t("Add this course to your free trial?")}
                actions={<>
                    <button type="button" onClick={addCourse} disabled={busy} className={primary}>
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} {t("Add {{name}} to my trial", { name: courseName(courseId) })}</button>
                    <Link to="/pricing" className={secondary}>{t("See all plans")}</Link>
                </>}>
                <p>{t("Your free trial has room for {{n}} more course(s). Courses are only added when you choose them.", { n: Math.max(0, (usage?.courseLimit || 1) - (usage?.coursesUsed || 0)) })}</p>
                {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
            </GateCard>
        );
    }

    if (reason === "TRIAL_COURSE_LIMIT") {
        const chosen = usage?.trialCourses?.[0];
        const chosenCourse = courses.find((c) => c.id === chosen);
        return (
            <GateCard Icon={BookLock} title={t("This course isn't in your free trial")}
                actions={<>
                    <Link to="/pricing" className={primary}>{t("Upgrade for all courses")}</Link>
                    {buy}
                    {chosenCourse && <Link to={chosenCourse.courseLink} className={secondary}>{t("Back to {{name}}", { name: chosenCourse.courseName })}</Link>}
                </>}>
                <p>{chosen ? rich(t("Your free trial covers {{n}} course — you chose <b>{{name}}</b>.", { n: usage?.courseLimit || 1, name: courseName(chosen) }), { b: (x) => <strong>{x}</strong> }) : t("Your free trial covers {{n}} course.", { n: usage?.courseLimit || 1 })} {t("Any paid plan, from $0.50 a day, unlocks every course.")}</p>
            </GateCard>
        );
    }

    if (reason === "DAILY_LIMIT") {
        const resets = usage?.resetsAt && new Date(usage.resetsAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        return (
            <GateCard Icon={Clock} title={t("You've reached today's free videos")}
                actions={<>
                    <Link to="/pricing" className={primary}>{t("Go unlimited from $0.50")}</Link>
                    {buy}
                    <Link to="/dashboard" className={secondary}>{t("View my usage")}</Link>
                </>}>
                <p>{t("You've watched {{watched}} of {{limit}} free videos today.", { watched: usage?.videosToday ?? 5, limit: usage?.dailyLimit ?? 5 })} {resets ? t("Your counter resets at {{resets}}.", { resets }) : t("Your counter resets at midnight.")} {t("Lessons you already opened today stay available.")}</p>
            </GateCard>
        );
    }

    return (
        <GateCard Icon={Lock} title={t("Choose a plan to keep learning")}
            actions={<><Link to="/pricing" className={primary}>{t("See plans from $0.50")}</Link>{buy}</>}>
            <p>{t("Your plan has ended. Pick a plan to unlock every course again — your progress is saved.")} {t("Or buy just this course.")}</p>
        </GateCard>
    );
};

// Renders children only when the student's plan allows this lesson
// onAllowed(result) runs once each time a lesson is opened and the plan allows it; result.video is the lesson's
// admin-approved uploaded video (or null). Teachers and admins are always allowed but are asked too, to get that video.
const LessonGate = ({ courseId, lessonId, children, onAllowed }) => {
    const t = useT();
    const { user } = useApi();
    const { checkAccess, refresh, summary } = useSubscription();
    const [result, setResult] = useState({ key: null });
    const [attempt, setAttempt] = useState(0);
    const staff = ["teacher", "admin"].includes(user?.role);
    const key = `${courseId}/${lessonId}/${attempt}`;

    // The lesson is locked and the learner's plan or courses changed (an admin confirmed the payment): check again
    const owns = summary ? `${summary.accessUntil || ""}|${summary.ownedCourses?.join() || ""}` : null;
    const [lastOwns, setLastOwns] = useState(owns);
    if (owns !== null && owns !== lastOwns) {
        setLastOwns(owns);
        if (lastOwns !== null && result.key === key && result.success && !result.allowed) setAttempt(attempt + 1);
    }

    useEffect(() => {
        if (!courseId || !lessonId) {
            onAllowed?.({});
            return;
        }
        let cancelled = false;
        checkAccess(courseId, lessonId).then((res) => {
            if (cancelled) return;
            setResult({ key, ...res });
            if (res.allowed) {
                rememberOpenedLesson(user?._id, `${courseId}/${lessonId}`);
                onAllowed?.(res);
            }
            if (res.usage) refresh(); // keep the dashboard's trial tracker current
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    if (!courseId || !lessonId) return children;

    if (result.key !== key) {
        return (
            <div className="flex items-center justify-center py-14 sm:py-24 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <Loader2 className="h-7 w-7 animate-spin text-slate-400" />
            </div>
        );
    }

    // staff are never locked out, even when the check fails
    if (!result.success && staff) return children;
    // no internet (status 0): a lesson this learner opened before stays readable from the saved copy
    if (!result.success && result.status === 0 && openedBefore(user?._id, `${courseId}/${lessonId}`)) {
        return (
            <>
                <p className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                    <WifiOff className="h-4 w-4 shrink-0" /> {t("You are offline. The notes are from your last visit; videos need the internet.")}
                </p>
                {children}
            </>
        );
    }
    if (!result.success) {
        return (
            <GateCard Icon={RefreshCw} title={t("Couldn't load this lesson")}
                actions={<button type="button" onClick={() => setAttempt((n) => n + 1)} className={primary}>{t("Try again")}</button>}>
                <p>{result.status === 401 ? t("Your session has expired. Please sign in again.") : result.message || t("Please check your connection.")}</p>
            </GateCard>
        );
    }

    if (!result.allowed) return <PlanGate reason={result.reason} usage={result.usage} trialAvailable={result.trialAvailable} courseId={courseId} onRetry={() => setAttempt((n) => n + 1)} />;

    return children;
};

export default LessonGate;
