import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, CalendarClock, Check, CircleCheck, CircleX, ClipboardCheck, Clock, Infinity as InfinityIcon, Loader2, Send, Star, Timer, Trophy } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { Page } from "../../components/DashboardKit.jsx";
import { useT, verbatim, formatDate } from "../../i18n/online.js";
import { confirmDialog } from "../../components/ConfirmDialog.jsx";
import { spanLabel } from "./StaffAssignments.jsx";

// An assignment (students). It is open between its start time and end time (hours or days). Before: the rules and
// Start (or a countdown until it opens). While working: every question on one page with a navigator; answers can be
// changed until handed in and are saved as the student goes, so they can leave and come back. The time left (server
// time) counts down to the end time, when the work is handed in automatically. After: the score and correct answers.

const LETTERS = ["A", "B", "C", "D", "E", "F"];
// Time left: "2 days 4 h" while far away, then "1:05:09" / "4:09"
const clock = (ms, t) => {
    if (ms >= 86400000) return spanLabel(ms, t);
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(sec).padStart(2, "0")}`;
};

const AssignmentRoom = () => {
    const t = useT();
    const { id } = useParams();
    const { OnlineRequest } = useApi();
    const [view, setView] = useState(null);
    const [error, setError] = useState("");
    const [answers, setAnswers] = useState({});         // question index → choice
    const [saving, setSaving] = useState("idle");       // idle | saving | saved | offline
    const [busy, setBusy] = useState(false);
    const [now, setNow] = useState(() => Date.now());
    const offset = useRef(0);
    const dirty = useRef(false);
    const handingIn = useRef(false);

    const show = useCallback((data) => {
        offset.current = data.serverNow - Date.now();
        setView(data);
        if (data.state === "working") setAnswers(Object.fromEntries((data.answers || []).map((a) => [a.q, a.choice])));
    }, []);

    useEffect(() => {
        let cancelled = false;
        // reopen=1: for "no time limit, no continuing later", coming back hands in what was saved
        OnlineRequest(`/assignments/${id}/me?reopen=1`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) show(res.data);
            else setError(res.message);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const list = () => Object.entries(answers).map(([q, choice]) => ({ q: Number(q), choice }));

    const lastAuto = useRef(0);
    const handIn = useCallback(async (auto = false) => {
        if (handingIn.current) return;
        // time is up: try now, then at most every 5 seconds if the connection is down
        if (auto && Date.now() - lastAuto.current < 5000) return;
        if (auto) lastAuto.current = Date.now();
        handingIn.current = true;
        setBusy(true);
        const res = await OnlineRequest(`/assignments/${id}/submit`, { body: { answers: Object.entries(answers).map(([q, choice]) => ({ q: Number(q), choice })) } });
        setBusy(false);
        handingIn.current = false;
        if (res.success) show({ ...res.data, autoSubmitted: res.data.autoSubmitted || auto });
        else if (!auto) setError(res.message);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [answers, id]);

    // The clock (server time); at zero the work is handed in
    const deadline = view?.state === "working" && view.deadlineAt ? new Date(view.deadlineAt).getTime() : null;
    const handInRef = useRef(handIn);
    useEffect(() => { handInRef.current = handIn; }, [handIn]);
    useEffect(() => {
        if (!deadline) return;
        const tick = setInterval(() => {
            const serverNow = Date.now() + offset.current;
            setNow(serverNow);
            if (serverNow >= deadline) handInRef.current(true);
        }, 250);
        return () => clearInterval(tick);
    }, [deadline]);

    // Save answers shortly after each change
    useEffect(() => {
        if (view?.state !== "working" || !dirty.current) return;
        const timer = setTimeout(async () => {
            setSaving("saving");
            const res = await OnlineRequest(`/assignments/${id}/answers`, { method: "PUT", body: { answers: list() } });
            if (res.success) { dirty.current = false; setSaving("saved"); }
            else if (res.code === "SUBMITTED") show(res.data);
            else setSaving(res.status ? "idle" : "offline");
        }, 700);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [answers]);

    const choose = (q, choice) => {
        dirty.current = true;
        setAnswers((a) => ({ ...a, [q]: choice }));
    };
    const start = async () => {
        const a = view.assignment;
        if (!a.endsAt && !a.allowResume && !await confirmDialog({ title: t("Start now?"), message: t("Finish it in one go: if you leave this page, what you answered is handed in."), confirmLabel: t("Start") })) return;
        setBusy(true);
        const res = await OnlineRequest(`/assignments/${id}/start`, { body: {} });
        setBusy(false);
        if (res.success) show(res.data);
        else setError(res.message);
    };
    const submit = async () => {
        const missing = view.questions.length - Object.keys(answers).length;
        if (!await confirmDialog({ title: t("Hand in your work?"), message: missing ? t("{{n}} questions have no answer and will count as 0.", { n: missing }) : t("You cannot change your answers after this."), confirmLabel: t("Hand in") })) return;
        handIn(false);
    };

    if (error) return <Page><p className="text-gray-600 dark:text-gray-400">{error} <Link to="/online/classroom" className="text-blue-600 underline">{t("Back to my classroom")}</Link></p></Page>;
    if (!view) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    const a = view.assignment;
    const back = <Link to={`/online/classroom/${a.course}`} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {t("Classroom")}</Link>;

    // ---------- before starting ----------
    if (view.state === "new") {
        const late = a.status === "closed" || (a.endsAt && view.serverNow > new Date(a.endsAt).getTime());
        const opensIn = a.startsAt ? new Date(a.startsAt).getTime() - view.serverNow : 0;
        return (
            <Page>
                {back}
                <section className="plan-rise mx-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                    <div className="relative overflow-hidden bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 p-6 text-white sm:p-8">
                        <div aria-hidden className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/15 blur-2xl" />
                        <ClipboardCheck className="quiz-float relative h-10 w-10" />
                        <h1 className="relative mt-4 text-2xl font-extrabold sm:text-3xl">{verbatim(a.title)}</h1>
                        <div className="relative mt-3 flex flex-wrap gap-2 text-sm">
                            <span className="rounded-full bg-white/20 px-3 py-1">{t("{{n}} questions", { n: a.questionCount })}</span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1"><Star className="h-3.5 w-3.5" /> {t("{{n}} points", { n: a.totalPoints })}</span>
                            {a.startsAt && <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1"><CalendarClock className="h-3.5 w-3.5" /> {t("Opens {{date}}", { date: formatDate(a.startsAt, { day: true, month: "short", time: true }) })}</span>}
                            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1">{a.endsAt ? <><Timer className="h-3.5 w-3.5" /> {t("Ends {{date}}", { date: formatDate(a.endsAt, { day: true, month: "short", time: true }) })}</> : <><InfinityIcon className="h-3.5 w-3.5" /> {t("No end time")}</>}</span>
                        </div>
                    </div>
                    <div className="space-y-5 p-6 sm:p-8">
                        {a.instructions && <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">{verbatim(a.instructions)}</p>}
                        <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                            {a.endsAt ? (
                                <>
                                    <li className="flex gap-2"><Timer className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-500" /> {t("Work on it any time until {{date}}. You can leave and come back: your answers are saved.", { date: formatDate(a.endsAt, { day: true, month: "short", time: true }) })}</li>
                                    <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-500" /> {t("Answer in any order and change your answers until you hand in.")}</li>
                                    <li className="flex gap-2"><Send className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-500" /> {t("At the end time, your work is handed in automatically.")}</li>
                                </>
                            ) : (
                                <>
                                    <li className="flex gap-2"><InfinityIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-500" /> {t("Take as long as you need.")}</li>
                                    <li className="flex gap-2">{a.allowResume ? <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-500" /> : <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />} {a.allowResume ? t("You can leave and continue later: your answers are saved.") : t("Do it in one go: if you leave the page, what you answered is handed in.")}</li>
                                </>
                            )}
                            <li className="flex gap-2"><Star className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-500" /> {t("Each question has its own points. No answer = 0 points.")}</li>
                        </ul>
                        {late ? <p className="rounded-xl bg-gray-100 p-4 text-center text-sm font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">{t("This assignment is closed.")}</p> : opensIn > 0 ? (
                            <div className="rounded-2xl bg-blue-50 p-5 text-center dark:bg-blue-950/30">
                                <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">{t("Opens in")}</p>
                                <p className="mt-1 text-3xl font-extrabold text-blue-900 dark:text-blue-100">{clock(opensIn, t)}</p>
                                <p className="mt-1 text-xs text-blue-700/70 dark:text-blue-300/70">{t("Come back then to start.")}</p>
                            </div>
                        ) : (
                            <button type="button" disabled={busy} onClick={start} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-4 text-lg font-extrabold text-white shadow-xl shadow-orange-500/25 transition hover:from-amber-600 hover:to-orange-600 active:scale-[0.99]">
                                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ClipboardCheck className="h-5 w-5" />} {t("Start")}
                            </button>
                        )}
                    </div>
                </section>
            </Page>
        );
    }

    // ---------- handed in ----------
    if (view.state === "submitted") {
        const pct = view.total ? Math.round((view.score / view.total) * 100) : 0;
        return (
            <Page>
                {back}
                <section className="plan-rise mx-auto w-full max-w-3xl space-y-5">
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-5 sm:p-8 text-center text-white shadow-xl">
                        <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-500/20 blur-3xl" />
                        <Trophy className="quiz-float relative mx-auto h-12 w-12 text-amber-300" />
                        <p className="relative mt-3 text-sm font-bold uppercase tracking-[0.2em] text-sky-300">{verbatim(a.title)}</p>
                        <p className="relative mt-1 text-4xl sm:text-6xl font-black tabular-nums">{view.score}<span className="text-3xl text-slate-400"> / {view.total}</span></p>
                        <p className="relative mt-1 text-slate-300">{pct}% · {t("Handed in {{date}}", { date: formatDate(view.submittedAt, { day: true, month: "short", time: true }) })}{view.autoSubmitted ? ` · ${t("automatically")}` : ""}</p>
                    </div>
                    <ol className="space-y-2">
                        {view.review.map((r) => (
                            <li key={r.index} className={`flex items-start gap-3 rounded-2xl border p-4 ${r.correct ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/30" : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"}`}>
                                {r.correct ? <CircleCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-500" /> : r.choice === null ? <Clock className="mt-0.5 h-5 w-5 flex-shrink-0 text-gray-400" /> : <CircleX className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" />}
                                <span className="min-w-0 flex-1">
                                    <span className="block font-semibold text-gray-900 dark:text-white">{r.index + 1}. {verbatim(r.text)}</span>
                                    <span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
                                        {r.choice === null ? t("No answer") : <>{t("Your answer:")} <strong className={r.correct ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>{r.type === "tf" ? t(r.options[r.choice]) : verbatim(r.options[r.choice])}</strong></>}
                                        {!r.correct && <> · {t("Correct:")} <strong className="text-emerald-700 dark:text-emerald-400">{r.type === "tf" ? t(r.options[r.answer]) : verbatim(r.options[r.answer])}</strong></>}
                                    </span>
                                </span>
                                <span className="text-sm font-bold tabular-nums text-gray-700 dark:text-gray-200">{r.earned}/{r.points}</span>
                            </li>
                        ))}
                    </ol>
                </section>
            </Page>
        );
    }

    // ---------- working ----------
    const left = deadline ? deadline - now : null;
    const answered = Object.keys(answers).length;
    const urgent = left !== null && left < 60000;
    return (
        <Page>
            {back}
            {/* Sticky bar: time, progress, hand in */}
            <div className="sticky top-16 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200/80 bg-white/90 p-3 shadow-sm backdrop-blur dark:border-gray-800 dark:bg-gray-900/90">
                <span className="min-w-0 flex-1 truncate font-bold text-gray-900 dark:text-white">{verbatim(a.title)}</span>
                {left !== null && (
                    <span className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-lg font-extrabold tabular-nums ${urgent ? "animate-pulse bg-red-500 text-white" : left < 3600000 ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100"}`}>
                        <Timer className="h-4 w-4" /> {clock(left, t)}
                    </span>
                )}
                <span className="text-sm text-gray-500 dark:text-gray-400">{t("{{n}} of {{total}} answered", { n: answered, total: view.questions.length })}</span>
                <span className="w-20 text-xs text-gray-400">{saving === "saving" ? t("Saving…") : saving === "saved" ? t("Saved") : saving === "offline" ? <span className="text-red-500">{t("Offline")}</span> : ""}</span>
                <button type="button" disabled={busy} onClick={submit} className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 hover:from-emerald-600 hover:to-teal-600">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {t("Hand in")}</button>
                {/* jump to a question */}
                <div className="flex w-full flex-wrap gap-1.5">
                    {view.questions.map((q) => (
                        <a key={q.index} href={`#q-${q.index}`} className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition ${answers[q.index] !== undefined ? "bg-emerald-500 text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400"}`}>{q.index + 1}</a>
                    ))}
                </div>
            </div>

            <ol className="space-y-4">
                {view.questions.map((q, i) => (
                    <li key={q.index} id={`q-${q.index}`} className="plan-rise scroll-mt-48 rounded-3xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900" style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}>
                        <p className="text-xs font-bold uppercase tracking-wider text-gray-400">{t("Question {{n}} of {{total}}", { n: q.index + 1, total: view.questions.length })} · <span className="text-amber-600">{t("{{n}} points", { n: q.points })}</span></p>
                        <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{verbatim(q.text)}</p>
                        <div className="mt-4 grid gap-2 sm:grid-cols-2">
                            {q.options.map((o, k) => {
                                const on = answers[q.index] === k;
                                return (
                                    <button key={k} type="button" onClick={() => choose(q.index, k)} aria-pressed={on}
                                        className={`flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left font-semibold transition active:scale-[0.99] ${on ? "quiz-lock border-blue-500 bg-blue-50 text-blue-900 dark:bg-blue-950/40 dark:text-blue-100" : "border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800/60"}`}>
                                        <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-sm font-black ${on ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-500 dark:bg-gray-800"}`}>{on ? <Check className="h-4 w-4" strokeWidth={3} /> : LETTERS[k]}</span>
                                        <span className="min-w-0 flex-1">{q.type === "tf" ? t(o) : verbatim(o)}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </li>
                ))}
            </ol>
            <button type="button" disabled={busy} onClick={submit} className="mx-auto inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 sm:px-8 py-4 text-lg font-extrabold text-white shadow-xl shadow-emerald-500/25 hover:from-emerald-600 hover:to-teal-600"><Send className="h-5 w-5" /> {t("Hand in")}</button>
        </Page>
    );
};

export default AssignmentRoom;
