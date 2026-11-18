import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, Check, CircleCheck, CirclePause, CircleX, Clock, Hourglass, Loader2, Sparkles, Star, Trophy, WifiOff, X } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { useT, verbatim, formatDate } from "../../i18n/online.js";
import { useQuizLive } from "./useQuizLive.js";
import { AnswerGrid, BigCount, CountdownRing, phaseTotalMs } from "./quizVisuals.jsx";

// The quiz room (students), full screen. Everyone in the course sees the same screen at the same time: a get-ready
// countdown, then one question at a time with its own timer. Tapping an answer saves it at once; it cannot be
// changed and there is no going back. When the quiz ends the student sees their score and the correct answers.
const QuizRoom = () => {
    const t = useT();
    const { id } = useParams();
    const { OnlineRequest } = useApi();
    const { state, error, offline, now, reload } = useQuizLive(id);
    const [picked, setPicked] = useState({});     // question index → { choice, status: "saving" | "saved" | "late" }

    const pick = async (index, choice) => {
        if (picked[index]) return;
        setPicked((p) => ({ ...p, [index]: { choice, status: "saving" } }));
        const res = await OnlineRequest(`/quizzes/${id}/answer`, { body: { question: index, choice } });
        const status = res.success || res.code === "ALREADY_ANSWERED" ? "saved" : res.code === "QUESTION_CLOSED" ? "late" : "retry";
        // a lost connection: let the student tap again while the question is still open
        setPicked((p) => (status === "retry" ? Object.fromEntries(Object.entries(p).filter(([k]) => Number(k) !== index)) : { ...p, [index]: { choice, status } }));
        reload();
    };

    const shell = (children) => (
        <div className="relative flex min-h-dvh flex-col overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
            <div aria-hidden className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-3xl" />
            <div aria-hidden className="absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-blue-600/20 blur-3xl" />
            <header className="relative flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
                <Link to={state ? `/online/classroom/${state.quiz.course}` : "/online/classroom"} className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm text-slate-300 hover:bg-white/10 hover:text-white"><ArrowLeft className="h-4 w-4" /> {t("Classroom")}</Link>
                {state && <p className="truncate text-sm font-semibold text-slate-200">{verbatim(state.quiz.title)}</p>}
                {offline ? <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1 text-xs font-semibold text-red-200"><WifiOff className="h-3.5 w-3.5" /> {t("Reconnecting…")}</span> : <span className="w-24" />}
            </header>
            <main className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 pb-6 sm:pb-10 sm:px-8">{children}</main>
        </div>
    );

    if (error) return shell(<div className="text-center"><CircleX className="mx-auto h-12 w-12 text-red-300" /><p className="mt-3 text-lg">{error}</p></div>);
    if (!state) return shell(<Loader2 className="mx-auto h-10 w-10 animate-spin text-slate-400" />);

    const { quiz, phase, question, mine } = state;
    const shown = phase.type === "paused" ? phase.at : phase;
    // What this student chose for the open question: from the server, or the tap that is on its way
    const local = question ? picked[question.index] : null;
    const chosen = question ? (mine?.current ?? local?.choice ?? null) : null;
    const dots = (active) => (
        <div className="flex flex-wrap justify-center gap-1.5" aria-hidden>
            {Array.from({ length: quiz.questionCount }, (_, i) => (
                <span key={i} className={`h-2 rounded-full transition-all duration-500 ${i < active ? "w-2 bg-emerald-400" : i === active ? "w-6 bg-white" : "w-2 bg-white/20"}`} />
            ))}
        </div>
    );

    if (phase.type === "waiting") {
        return shell(
            <div className="quiz-slide text-center">
                <span className="quiz-float mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-fuchsia-500 to-blue-600 shadow-2xl shadow-fuchsia-500/30"><Hourglass className="h-10 w-10" /></span>
                <h1 className="mt-6 text-3xl font-extrabold sm:text-4xl">{verbatim(quiz.title)}</h1>
                {quiz.description && <p className="mx-auto mt-3 max-w-xl whitespace-pre-wrap text-slate-300">{verbatim(quiz.description)}</p>}
                <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
                    <span className="rounded-full bg-white/10 px-3 py-1.5">{t("{{n}} questions", { n: quiz.questionCount })}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5"><Star className="h-3.5 w-3.5 text-amber-300" /> {t("{{n}} points", { n: quiz.totalPoints })}</span>
                    {quiz.scheduledFor && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5"><CalendarClock className="h-3.5 w-3.5" /> {formatDate(quiz.scheduledFor, { day: true, month: "short", time: true })}</span>}
                </div>
                <div className="mx-auto mt-8 max-w-md rounded-2xl bg-white/5 p-5 text-left text-sm text-slate-300 ring-1 ring-white/10">
                    <p className="font-bold text-white">{t("How it works")}</p>
                    <ul className="mt-2 space-y-1.5">
                        <li>• {t("Keep this page open. The quiz starts for everyone when your teacher starts it.")}</li>
                        <li>• {t("One question at a time, each with its own timer.")}</li>
                        <li>• {t("Your answer is saved the moment you tap it. You cannot change it or go back.")}</li>
                        <li>• {t("No answer before the time runs out = 0 points for that question.")}</li>
                    </ul>
                </div>
            </div>
        );
    }

    if (phase.type === "prep" || phase.type === "resuming") {
        return shell(
            <div className="quiz-slide text-center">
                <p className="text-sm font-bold uppercase tracking-[0.3em] text-sky-300">{phase.type === "prep" ? t("Get ready!") : t("Resuming")}</p>
                <BigCount endsAt={phase.endsAt} now={now} />
                <p className="text-lg text-slate-300">{phase.type === "prep" ? t("The first question appears at zero") : t("Everyone continues together")}</p>
            </div>
        );
    }

    if (phase.type === "gap") {
        const last = picked[phase.index - 1];
        return shell(
            <div className="quiz-slide space-y-8 text-center">
                {dots(phase.index)}
                {last?.status === "late" && <p className="text-red-300">{t("Your last answer arrived after the time was up.")}</p>}
                <div>
                    <p className="text-sm font-bold uppercase tracking-[0.3em] text-sky-300">{t("Question {{n}} of {{total}} in", { n: phase.index + 1, total: quiz.questionCount })}</p>
                    <BigCount endsAt={phase.endsAt} now={now} />
                </div>
                <p className="text-slate-400">{t("{{n}} answered so far", { n: mine?.answered || 0 })}</p>
            </div>
        );
    }

    if (shown.type === "question" && question) {
        const status = local?.status || (mine?.current !== null && mine?.current !== undefined ? "saved" : null);
        const late = local?.status === "late";
        return shell(
            <div key={question.index} className="quiz-slide space-y-6">
                {dots(question.index)}
                <div className="flex items-center gap-5">
                    {phase.type === "question"
                        ? <CountdownRing endsAt={phase.endsAt} totalMs={phaseTotalMs(phase, quiz, question)} now={now} size={88} />
                        : <span className="flex h-[88px] w-[88px] flex-shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300"><CirclePause className="h-10 w-10" /></span>}
                    <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-300">{t("Question {{n}} of {{total}}", { n: question.index + 1, total: quiz.questionCount })} · <Star className="inline h-3 w-3 text-amber-300" /> {t("{{n}} points", { n: question.points })}</p>
                        <h1 className="mt-1 text-xl font-bold leading-snug sm:text-2xl">{verbatim(question.text)}</h1>
                    </div>
                </div>
                <AnswerGrid question={question} chosen={late ? null : chosen} disabled={phase.type !== "question" || late} onPick={(k) => pick(question.index, k)} t={t} />
                <p className="flex min-h-6 items-center justify-center gap-2 text-sm font-semibold">
                    {phase.type === "paused" ? <span className="text-amber-300">{t("Your teacher paused the quiz. Wait here.")}</span>
                        : late ? <span className="inline-flex items-center gap-1.5 text-red-300"><X className="h-4 w-4" /> {t("Too late: the time for this question was up.")}</span>
                            : status === "saving" ? <span className="inline-flex items-center gap-1.5 text-slate-300"><Loader2 className="h-4 w-4 animate-spin" /> {t("Saving your answer…")}</span>
                                : status === "saved" ? <span className="inline-flex items-center gap-1.5 text-emerald-300"><Check className="h-4 w-4" /> {t("Answer saved. The next question comes when the time is up.")}</span>
                                    : <span className="text-slate-400">{t("Tap an answer. It is saved at once.")}</span>}
                </p>
            </div>
        );
    }

    if (phase.type === "paused") {
        return shell(
            <div className="quiz-slide text-center">
                <CirclePause className="quiz-float mx-auto h-16 w-16 text-amber-300" />
                <p className="mt-4 text-2xl font-extrabold">{t("Your teacher paused the quiz")}</p>
                <p className="mt-1 text-slate-300">{t("Stay on this page. Everyone continues together.")}</p>
            </div>
        );
    }

    // Finished: the score and every answer
    const pct = quiz.totalPoints ? Math.round(((mine?.score || 0) / quiz.totalPoints) * 100) : 0;
    return shell(
        <div className="quiz-slide space-y-6 py-6">
            <div className="text-center">
                <span className="quiz-float mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-2xl shadow-orange-500/30">{pct >= 50 ? <Trophy className="h-10 w-10" /> : <Sparkles className="h-10 w-10" />}</span>
                <p className="mt-5 text-sm font-bold uppercase tracking-[0.3em] text-sky-300">{quiz.stopped ? t("Quiz ended") : t("Quiz finished")}</p>
                <p className="mt-1 text-4xl sm:text-6xl font-black tabular-nums">{mine?.score || 0}<span className="text-3xl text-slate-400"> / {quiz.totalPoints}</span></p>
                <p className="mt-1 text-slate-300">{t("{{pct}}% · {{n}} of {{total}} questions answered", { pct, n: mine?.answered || 0, total: quiz.questionCount })}</p>
            </div>
            {state.review && (
                <ol className="space-y-2">
                    {state.review.map((r) => (
                        <li key={r.index} className={`flex items-start gap-3 rounded-2xl p-4 ring-1 ${r.correct ? "bg-emerald-500/10 ring-emerald-400/30" : "bg-white/5 ring-white/10"}`}>
                            {r.correct ? <CircleCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-300" /> : r.choice === null ? <Clock className="mt-0.5 h-5 w-5 flex-shrink-0 text-slate-400" /> : <CircleX className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-300" />}
                            <span className="min-w-0 flex-1">
                                <span className="block font-semibold">{r.index + 1}. {verbatim(r.text)}</span>
                                <span className="mt-1 block text-sm text-slate-300">
                                    {r.choice === null ? t("No answer") : <>{t("Your answer:")} <strong className={r.correct ? "text-emerald-300" : "text-red-300"}>{r.type === "tf" ? t(r.options[r.choice]) : verbatim(r.options[r.choice])}</strong></>}
                                    {!r.correct && <> · {t("Correct:")} <strong className="text-emerald-300">{r.type === "tf" ? t(r.options[r.answer]) : verbatim(r.options[r.answer])}</strong></>}
                                </span>
                            </span>
                            <span className="text-sm font-bold tabular-nums">{r.earned}/{r.points}</span>
                        </li>
                    ))}
                </ol>
            )}
            <div className="text-center">
                <Link to={`/online/classroom/${quiz.course}`} className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 font-bold text-gray-900 shadow-xl transition hover:bg-slate-100"><ArrowLeft className="h-4 w-4" /> {t("Back to the classroom")}</Link>
            </div>
        </div>
    );
};

export default QuizRoom;
