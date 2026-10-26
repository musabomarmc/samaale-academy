import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Sparkles, X } from "lucide-react";
import { useSubscription } from "../context/subscription.context.jsx";
import { availableCourses } from "../pages/offline/courses.js";
import CourseLogo from "./CourseLogo.jsx";
import { useT } from "../i18n/online.js";

/**
 * The free trial starts only here: the learner picks the course it covers and confirms.
 * Opening a lesson never starts a trial or picks its course.
 *   <StartTrial course="reactjs" onStarted={…} className="…">Start free trial</StartTrial>
 * course: preselected (from a lesson page); the learner can still change it.
 */
const StartTrial = ({ course, onStarted, className, children }) => {
    const t = useT();
    const { startTrial, planById } = useSubscription();
    const trial = planById("trial");
    const [open, setOpen] = useState(false);
    const [chosen, setChosen] = useState(course || "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === "Escape" && !busy && setOpen(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, busy]);

    const show = () => {
        setChosen(course || "");
        setError("");
        setOpen(true);
    };

    const start = async () => {
        if (!chosen) return setError(t("Choose the course for your free trial"));
        setBusy(true);
        setError("");
        const res = await startTrial(chosen);
        setBusy(false);
        if (!res.success) return setError(res.message);
        setOpen(false);
        onStarted?.(chosen);
    };

    return (
        <>
            <button type="button" onClick={show} className={className}>{children}</button>
            {/* Portal: the button can sit in an animated card, which would otherwise trap a fixed overlay inside it */}
            {open && createPortal(
                <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50" onClick={() => !busy && setOpen(false)}>
                    <div role="dialog" aria-modal="true" aria-labelledby="start-trial-title" onClick={(e) => e.stopPropagation()}
                        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-gray-900 p-6 sm:p-8 text-left shadow-2xl">
                        <div className="flex items-start justify-between gap-4">
                            <span className="inline-flex p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white"><Sparkles className="h-6 w-6" /></span>
                            <button type="button" onClick={() => setOpen(false)} disabled={busy} aria-label={t("Close")} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-5 w-5" /></button>
                        </div>
                        <h2 id="start-trial-title" className="mt-4 text-xl font-extrabold text-gray-900 dark:text-white">{t("Start your free trial")}</h2>
                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                            {t("{{days}} days free, {{videos}} videos a day, on the course you choose. Your {{days}} days start as soon as you press Start, not before.", { days: trial?.days ?? 7, videos: trial?.dailyVideoLimit ?? 5 })}
                        </p>

                        <fieldset className="mt-5">
                            <legend className="text-sm font-semibold text-gray-900 dark:text-white">{t("Which course do you want to try?")}</legend>
                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                {availableCourses.map((c) => (
                                    <label key={c.id} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition ${chosen === c.id ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40" : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700"}`}>
                                        <input type="radio" name="trial-course" value={c.id} checked={chosen === c.id} onChange={() => setChosen(c.id)} className="sr-only" />
                                        <CourseLogo course={c} className="h-7 w-7" />
                                        <span className="text-sm font-semibold text-gray-900 dark:text-white">{t(c.courseName)}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{t("One free trial per account. You can upgrade to a plan, or buy a course, at any time.")}</p>

                        {error && <p role="alert" className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-400">{error}</p>}

                        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
                            <button type="button" onClick={() => setOpen(false)} disabled={busy} className="px-5 py-3 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 font-semibold hover:bg-gray-50 dark:hover:bg-gray-800">{t("Not now")}</button>
                            <button type="button" onClick={start} disabled={busy || !chosen} className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-60">
                                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} {t("Start my free trial now")}</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};

export default StartTrial;
