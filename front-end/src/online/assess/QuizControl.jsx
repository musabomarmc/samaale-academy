import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CirclePause, CirclePlay, Loader2, Play, Radio, Square, Trophy, Users, Wifi, WifiOff } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { Page } from "../../components/DashboardKit.jsx";
import { Notice } from "../teachingKit.jsx";
import { useT, verbatim } from "../../i18n/online.js";
import { confirmDialog } from "../../components/ConfirmDialog.jsx";
import { useQuizLive } from "./useQuizLive.js";
import { AnswerGrid, BigCount, CountdownRing, phaseTotalMs } from "./quizVisuals.jsx";
import { QuizResults } from "./StaffQuizzes.jsx";

// Online → Quizzes → Run (staff): the control room. Start the quiz for everyone, follow each question live (how many
// have answered), and pause, resume or stop it. Every student's screen follows within a second.
const QuizControl = () => {
    const t = useT();
    const { id } = useParams();
    const { OnlineRequest } = useApi();
    const { state, error, offline, now, reload } = useQuizLive(id);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);
    const [results, setResults] = useState(false);

    const control = async (action) => {
        if (action === "stop" && !await confirmDialog({ title: t("End the quiz now?"), message: t("Students cannot answer any more. Questions they have not answered count as 0."), confirmLabel: t("End quiz"), tone: "danger" })) return;
        if (action === "start" && !await confirmDialog({ title: t("Start the quiz for everyone?"), message: t("Students get the get-ready countdown now, then the first question. The questions can no longer be changed."), confirmLabel: t("Start") })) return;
        setBusy(true);
        const res = await OnlineRequest(`/quizzes/${id}/control`, { body: { action } });
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
        reload();
    };

    if (error) return <Page><p className="text-gray-600 dark:text-gray-400">{error} <Link to="/online/quizzes" className="text-blue-600 underline">{t("Quizzes")}</Link></p></Page>;
    if (!state) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    const { quiz, phase, question, room } = state;
    const shown = phase.type === "paused" ? phase.at : phase;
    const qIndex = shown.type === "question" ? shown.index : shown.type === "gap" ? shown.index : null;
    const running = ["prep", "question", "gap", "resuming"].includes(phase.type);

    return (
        <Page>
            <Link to={`/online/quizzes?course=${quiz.course}`} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {t("Quizzes")}</Link>

            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-6 text-white shadow-xl sm:p-8">
                <div aria-hidden className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-fuchsia-500/20 blur-3xl" />
                <div aria-hidden className="absolute -bottom-28 left-1/4 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
                <div className="relative flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-sky-300">
                            {running && <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" /></span>}
                            {t("Control room")}
                        </p>
                        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{verbatim(quiz.title)}</h1>
                        <p className="mt-1 text-sm text-slate-300">{t("{{n}} questions · {{p}} points", { n: quiz.questionCount, p: quiz.totalPoints })}</p>
                    </div>
                    {room && (
                        <div className="flex gap-2">
                            <span className="rounded-2xl bg-white/10 px-4 py-2 text-center"><span className="block text-2xl font-extrabold tabular-nums">{room.connected}<span className="text-base text-slate-400">/{room.students}</span></span><span className="text-[11px] uppercase tracking-wider text-slate-300">{t("Connected")}</span></span>
                            {shown.type === "question" && <span className="rounded-2xl bg-emerald-500/20 px-4 py-2 text-center"><span className="block text-2xl font-extrabold tabular-nums">{room.answered}<span className="text-base text-emerald-200/70">/{room.connected || room.students}</span></span><span className="text-[11px] uppercase tracking-wider text-emerald-200">{t("Answered")}</span></span>}
                        </div>
                    )}
                </div>

                {/* What everyone sees right now */}
                <div className="relative mt-8 min-h-[14rem]">
                    {phase.type === "waiting" && (
                        <div className="quiz-slide flex flex-col items-center gap-4 py-6 text-center">
                            <p className="text-lg text-slate-300">{quiz.status === "draft" ? t("Students cannot see this quiz yet. Starting it shows it to them.") : t("Students can see the quiz and are waiting for you.")}</p>
                            <button type="button" disabled={busy} onClick={() => control("start")} className="quiz-float inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 sm:px-8 py-4 text-lg font-extrabold shadow-2xl shadow-emerald-500/30 transition hover:from-emerald-400 hover:to-teal-400 active:scale-[0.98]">
                                {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <Play className="h-6 w-6" />} {t("Start the quiz")}
                            </button>
                            <p className="text-sm text-slate-400">{t("Everyone gets a {{n}}-second get-ready countdown first.", { n: quiz.prepSeconds })}</p>
                        </div>
                    )}
                    {(phase.type === "prep" || phase.type === "resuming") && (
                        <div className="quiz-slide flex flex-col items-center py-4 text-center">
                            <p className="text-sm font-bold uppercase tracking-[0.2em] text-sky-300">{phase.type === "prep" ? t("Get ready") : t("Resuming")}</p>
                            <BigCount endsAt={phase.endsAt} now={now} />
                            <p className="text-slate-300">{phase.type === "prep" ? t("Question 1 opens for everyone at zero") : t("Everyone continues together")}</p>
                        </div>
                    )}
                    {phase.type === "gap" && (
                        <div className="quiz-slide flex flex-col items-center py-4 text-center">
                            <p className="text-sm font-bold uppercase tracking-[0.2em] text-sky-300">{t("Question {{n}} of {{total}} in", { n: phase.index + 1, total: quiz.questionCount })}</p>
                            <BigCount endsAt={phase.endsAt} now={now} />
                            <p className="text-slate-300">{t("Pause now if you need to talk to the class.")}</p>
                        </div>
                    )}
                    {shown.type === "question" && question && (
                        <div key={question.index} className="quiz-slide space-y-5">
                            <div className="flex items-start gap-5">
                                {phase.type === "question" ? <CountdownRing endsAt={phase.endsAt} totalMs={phaseTotalMs(phase, quiz, question)} now={now} size={96} /> : <span className="flex h-24 w-24 flex-shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300"><CirclePause className="h-10 w-10" /></span>}
                                <div className="min-w-0">
                                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-300">{t("Question {{n}} of {{total}}", { n: question.index + 1, total: quiz.questionCount })} · {t("{{n}} points", { n: question.points })}</p>
                                    <p className="mt-1 text-xl font-bold leading-snug sm:text-2xl">{verbatim(question.text)}</p>
                                </div>
                            </div>
                            <AnswerGrid question={question} correct={question.answer} disabled t={t} />
                        </div>
                    )}
                    {phase.type === "paused" && (
                        <div className="quiz-slide mt-5 rounded-2xl bg-amber-500/15 p-4 text-center text-amber-200">
                            <p className="text-lg font-bold">{t("Paused for everyone")}</p>
                            <p className="text-sm">{shown.type === "question" ? t("{{s}} seconds were left on this question.", { s: Math.ceil(shown.leftMs / 1000) }) : t("Resume when the class is ready.")}</p>
                        </div>
                    )}
                    {phase.type === "done" && (
                        <div className="quiz-slide flex flex-col items-center gap-4 py-6 text-center">
                            <Trophy className="quiz-float h-14 w-14 text-amber-300" />
                            <p className="text-2xl font-extrabold">{quiz.stopped ? t("Quiz ended") : t("Quiz finished")}</p>
                            <button type="button" onClick={() => setResults(true)} className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 font-bold text-gray-900 shadow-xl transition hover:bg-slate-100"><Trophy className="h-5 w-5 text-amber-500" /> {t("See the results")}</button>
                        </div>
                    )}
                </div>

                {/* Controls */}
                {quiz.status === "live" && phase.type !== "done" && (
                    <div className="relative mt-6 flex flex-wrap items-center justify-center gap-3 border-t border-white/10 pt-5">
                        {phase.type === "paused" ? (
                            <button type="button" disabled={busy} onClick={() => control("resume")} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 font-bold shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 active:scale-[0.98]"><CirclePlay className="h-5 w-5" /> {t("Resume for everyone")}</button>
                        ) : phase.type !== "resuming" && (
                            <button type="button" disabled={busy} onClick={() => control("pause")} className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 font-bold transition active:scale-[0.98] ${phase.type === "gap" ? "bg-amber-500 shadow-lg shadow-amber-500/30 hover:bg-amber-400" : "bg-white/10 hover:bg-white/20"}`}><CirclePause className="h-5 w-5" /> {t("Pause for everyone")}</button>
                        )}
                        <button type="button" disabled={busy} onClick={() => control("stop")} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 font-semibold text-red-200 transition hover:bg-red-500/80 hover:text-white"><Square className="h-4 w-4" /> {t("End quiz")}</button>
                    </div>
                )}
                <p className="relative mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400">
                    {offline ? <><WifiOff className="h-3.5 w-3.5 text-red-300" /> {t("Connection lost. Reconnecting…")}</> : <><Wifi className="h-3.5 w-3.5" /> {t("Live: every screen follows within a second")}</>}
                </p>
            </section>

            <Notice message={message} />
            {qIndex !== null && room && <p className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400"><Users className="h-4 w-4" /> {t("{{n}} students in the course", { n: room.students })} · <Radio className="h-4 w-4" /> {t("Students see one question at a time and cannot go back.")}</p>}
            {results && <QuizResults quizId={id} onClose={() => setResults(false)} />}
        </Page>
    );
};

export default QuizControl;
