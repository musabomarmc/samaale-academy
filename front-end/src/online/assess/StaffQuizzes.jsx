/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarClock, CheckCircle2, Clock, Eye, EyeOff, ListChecks, Loader2, Pencil, Play, Plus, Radio, Star, Trash2, Trophy, Users } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import Avatar from "../../components/Avatar.jsx";
import { Page, EmptyState } from "../../components/DashboardKit.jsx";
import { Badge, FormField, inputClass } from "../onlineKit.jsx";
import { Modal, Notice, PageHeading, primaryButton, secondaryButton, modalActions } from "../teachingKit.jsx";
import { useT, verbatim, formatDate } from "../../i18n/online.js";
import { confirmDialog } from "../../components/ConfirmDialog.jsx";
import CourseBackLink from "../components/CourseBackLink.jsx";
import QuestionsEditor, { blankQuestion, editableQuestions, questionsPayload } from "./QuestionsEditor.jsx";

// Online → a course → Quizzes (staff): live quizzes, separate from lessons. Build one, show it to students (with an
// optional date), then run it from the control room: everyone starts together and answers one question at a time.

export const QUIZ_STATE = {
    draft: { label: "Draft", tone: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" },
    ready: { label: "Waiting to start", tone: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300" },
    live: { label: "Live now", tone: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300" },
    finished: { label: "Finished", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" }
};
const duration = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${s % 60 ? `${s % 60} s` : ""}` : `${s} s`);
// "2026-11-18T14:30" for a datetime-local field, in this device's time
const localInput = (date) => (date ? new Date(new Date(date).getTime() - new Date(date).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

// ---------- build / edit ----------

const QuizBuilder = ({ courseId, quiz, onClose, onSaved }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [form, setForm] = useState(() => ({
        title: quiz?.title || "", description: quiz?.description || "", prepSeconds: quiz?.prepSeconds ?? 30, gapSeconds: quiz?.gapSeconds ?? 5,
        scheduledFor: localInput(quiz?.scheduledFor), questions: quiz ? editableQuestions(quiz.questions, true) : [blankQuestion(true)]
    }));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const set = (patch) => setForm((f) => ({ ...f, ...patch }));

    const save = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const body = {
            ...form, course: courseId, prepSeconds: Number(form.prepSeconds), gapSeconds: Number(form.gapSeconds),
            scheduledFor: form.scheduledFor ? new Date(form.scheduledFor).toISOString() : null, questions: questionsPayload(form.questions, true)
        };
        const res = quiz ? await OnlineRequest(`/quizzes/${quiz._id}`, { method: "PUT", body }) : await OnlineRequest("/quizzes", { body });
        setBusy(false);
        if (!res.success) return setError(res.message);
        onSaved(res.message);
    };

    return (
        <Modal title={quiz ? t("Edit quiz") : t("New quiz")} Icon={ListChecks} onClose={onClose} wide>
            <form onSubmit={save} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-[1fr_15rem]">
                    <FormField label={t("Title")}><input required minLength={2} maxLength={140} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder={t("e.g. Week 2 quiz")} className={inputClass} autoFocus /></FormField>
                    <FormField label={t("Planned for (optional)")} hint={t("Shown to students. You still start it yourself.")}>
                        <input type="datetime-local" value={form.scheduledFor} onChange={(e) => set({ scheduledFor: e.target.value })} className={inputClass} />
                    </FormField>
                </div>
                <FormField label={t("Instructions (optional)")}><textarea rows={2} maxLength={1500} value={form.description} onChange={(e) => set({ description: e.target.value })} className={inputClass} /></FormField>
                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label={t("Get-ready countdown (seconds)")} hint={t("Shown to everyone before question 1")}>
                        <input type="number" min="5" max="600" required value={form.prepSeconds} onChange={(e) => set({ prepSeconds: e.target.value })} className={inputClass} />
                    </FormField>
                    <FormField label={t("Countdown between questions (seconds)")} hint={t("You can pause the quiz during it")}>
                        <input type="number" min="2" max="60" required value={form.gapSeconds} onChange={(e) => set({ gapSeconds: e.target.value })} className={inputClass} />
                    </FormField>
                </div>
                <QuestionsEditor questions={form.questions} onChange={(questions) => set({ questions })} timed />
                {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {t("Save quiz")}</button>
                </div>
            </form>
        </Modal>
    );
};

// ---------- results ----------

export const QuizResults = ({ quizId, onClose }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [data, setData] = useState(null);
    const [open, setOpen] = useState(null);
    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/quizzes/${quizId}/results`, { method: "GET" }).then((res) => !cancelled && setData(res.data || null));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [quizId]);

    return (
        <Modal title={data ? t("Results · {{title}}", { title: data.quiz.title }) : t("Results")} Icon={Trophy} onClose={onClose} wide>
            {!data ? <div className="flex justify-center py-6 sm:py-10"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div> : (
                <div className="space-y-5">
                    <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">{t("Questions")}</p>
                        <div className="flex flex-wrap gap-1.5">
                            {data.perQuestion.map((p) => {
                                const pct = p.answered ? Math.round((p.correct / p.answered) * 100) : null;
                                return <span key={p.index} title={data.quiz.questions[p.index].text} className={`rounded-lg px-2.5 py-1 text-xs font-bold ${pct == null ? "bg-gray-100 text-gray-500 dark:bg-gray-800" : pct >= 70 ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" : pct >= 40 ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"}`}>{p.index + 1}: {pct == null ? "—" : `${pct}%`}</span>;
                            })}
                        </div>
                    </div>
                    {!data.rows.length ? <EmptyState Icon={Users} title={t("No students enrolled yet")} /> : (
                        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                            {data.rows.map((r, rank) => (
                                <li key={r.student._id} className="py-3">
                                    <button type="button" onClick={() => setOpen(open === r.student._id ? null : r.student._id)} className="flex w-full items-center gap-3 text-left">
                                        <span className="w-6 text-center text-sm font-bold text-gray-400">{r.took ? rank + 1 : "–"}</span>
                                        <Avatar user={r.student} size="sm" />
                                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-900 dark:text-white">{r.student.fullName}</span>
                                        {r.took ? <span className="text-sm font-extrabold text-gray-900 dark:text-white">{r.score} / {data.quiz.totalPoints}</span> : <Badge tone="bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">{t("Did not take it")}</Badge>}
                                    </button>
                                    {open === r.student._id && r.took && (
                                        <ol className="ml-9 mt-2 space-y-1">
                                            {data.quiz.questions.map((q, i) => {
                                                const a = r.answers.find((x) => x.q === i);
                                                return (
                                                    <li key={i} className="flex items-start gap-2 text-xs">
                                                        <span className={`mt-0.5 h-2 w-2 flex-shrink-0 rounded-full ${!a ? "bg-gray-300" : a.correct ? "bg-emerald-500" : "bg-red-500"}`} />
                                                        <span className="min-w-0 flex-1 text-gray-700 dark:text-gray-300">{i + 1}. {verbatim(q.text)} · <strong>{a ? verbatim(q.type === "tf" ? t(q.options[a.choice]) : q.options[a.choice]) : t("No answer")}</strong></span>
                                                        <span className="font-semibold text-gray-500">{a?.points || 0}/{q.points}</span>
                                                    </li>
                                                );
                                            })}
                                        </ol>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </Modal>
    );
};

// ---------- the page ----------

const StaffQuizzes = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [params, setParams] = useSearchParams();
    const courseId = params.get("course") || "";
    const [courses, setCourses] = useState(null);
    const [result, setResult] = useState(null);
    const [round, setRound] = useState(0);
    const [message, setMessage] = useState(null);
    const [editing, setEditing] = useState(null);     // { quiz } — null quiz = new
    const [results, setResults] = useState(null);

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/manage/courses", { method: "GET" }).then((res) => {
            if (cancelled) return;
            setCourses(res.data || []);
            if (!params.get("course") && res.data?.length) setParams({ course: res.data[0]._id }, { replace: true });
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    useEffect(() => {
        if (!courseId) return;
        let cancelled = false;
        OnlineRequest(`/quizzes?course=${courseId}`, { method: "GET" }).then((res) => !cancelled && setResult(res));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId, round]);

    const refresh = () => setRound((n) => n + 1);
    const act = async (promise) => {
        const res = await promise;
        setMessage({ ok: res.success, text: res.message });
        if (res.success) refresh();
    };
    const openEditor = async (quiz) => {
        if (!quiz) return setEditing({ quiz: null });
        const res = await OnlineRequest(`/quizzes/${quiz._id}`, { method: "GET" });
        if (res.success) setEditing({ quiz: res.data });
        else setMessage({ ok: false, text: res.message });
    };

    if (!courses) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    const quizzes = result?.success && result.course?._id === courseId ? result.data : null;

    return (
        <Page>
            <CourseBackLink courseId={courseId} />
            <PageHeading eyebrow={result?.course?.title ? verbatim(result.course.title) : t("Online program")} title={t("Quizzes")} text={t("Live quizzes: everyone starts together, one question at a time, each with its own timer.")}>
                {courseId && <button type="button" onClick={() => openEditor(null)} className={primaryButton}><Plus className="h-4 w-4" /> {t("New quiz")}</button>}
            </PageHeading>
            {courses.length > 1 && (
                <select value={courseId} onChange={(e) => setParams({ course: e.target.value })} aria-label={t("Course")} className={`${inputClass} sm:w-80`}>
                    {courses.map((c) => <option key={c._id} value={c._id}>{verbatim(c.title)}</option>)}
                </select>
            )}
            <Notice message={message} />

            {!quizzes ? <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div> : !quizzes.length ? (
                <div className="rounded-3xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={ListChecks} title={t("No quizzes yet")} text={t("Create a quiz with multiple-choice and true / false questions. Each question has its own points and time.")}
                        action={<button type="button" onClick={() => openEditor(null)} className={primaryButton}><Plus className="h-4 w-4" /> {t("New quiz")}</button>} />
                </div>
            ) : (
                <ul className="space-y-3">
                    {quizzes.map((q, i) => {
                        const st = QUIZ_STATE[q.status];
                        return (
                            <li key={q._id} className="plan-rise flex flex-col gap-4 rounded-3xl border border-gray-200/80 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 lg:flex-row lg:items-center" style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}>
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                    <span className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl ${q.status === "live" ? "bg-red-500 text-white" : "bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300"}`}>{q.status === "live" ? <Radio className="h-5 w-5 animate-pulse" /> : <ListChecks className="h-5 w-5" />}</span>
                                    <span className="min-w-0">
                                        <span className="block truncate font-bold text-gray-900 dark:text-white">{verbatim(q.title)}</span>
                                        <span className="mt-1 flex flex-wrap gap-1.5">
                                            <Badge tone={st.tone}>{t(st.label)}</Badge>
                                            <Badge tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">{q.questionCount === 1 ? t("1 question") : t("{{n}} questions", { n: q.questionCount })}</Badge>
                                            <Badge tone="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"><Star className="mr-1 h-3 w-3" /> {t("{{n}} points", { n: q.totalPoints })}</Badge>
                                            <Badge tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"><Clock className="mr-1 h-3 w-3" /> {duration(q.lengthSeconds)}</Badge>
                                            {q.scheduledFor && q.status !== "finished" && <Badge tone="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"><CalendarClock className="mr-1 h-3 w-3" /> {formatDate(q.scheduledFor, { day: true, month: "short", time: true })}</Badge>}
                                            {q.status === "finished" && <Badge tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"><Users className="mr-1 h-3 w-3" /> {t("{{n}} took it", { n: q.stats.students })}{q.stats.average != null ? ` · ${t("average {{n}}%", { n: q.stats.average })}` : ""}</Badge>}
                                        </span>
                                    </span>
                                </div>
                                <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
                                    {["draft", "ready", "live"].includes(q.status) && (
                                        <Link to={`/online/quizzes/${q._id}/run`} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold text-white shadow-lg transition active:scale-[0.98] ${q.status === "live" ? "bg-red-500 shadow-red-500/25 hover:bg-red-600" : "bg-emerald-600 shadow-emerald-600/25 hover:bg-emerald-700"}`}>
                                            {q.status === "live" ? <><Radio className="h-4 w-4" /> {t("Open control room")}</> : <><Play className="h-4 w-4" /> {t("Run quiz")}</>}
                                        </Link>
                                    )}
                                    {q.status === "finished" && <button type="button" onClick={() => setResults(q._id)} className={secondaryButton}><Trophy className="h-4 w-4" /> {t("Results")}</button>}
                                    {q.status === "draft" && <button type="button" onClick={() => act(OnlineRequest(`/quizzes/${q._id}/control`, { body: { action: "publish" } }))} title={t("Show to students")} className={secondaryButton}><Eye className="h-4 w-4" /> {t("Show to students")}</button>}
                                    {q.status === "ready" && <button type="button" onClick={() => act(OnlineRequest(`/quizzes/${q._id}/control`, { body: { action: "unpublish" } }))} title={t("Hide from students")} aria-label={t("Hide from students")} className="rounded-xl p-2.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"><EyeOff className="h-5 w-5" /></button>}
                                    {["draft", "ready"].includes(q.status) && <button type="button" onClick={() => openEditor(q)} aria-label={t("Edit")} title={t("Edit")} className="rounded-xl p-2.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"><Pencil className="h-5 w-5" /></button>}
                                    {q.status !== "live" && (
                                        <button type="button" aria-label={t("Delete")} title={t("Delete")} onClick={async () => await confirmDialog({ title: t("Delete \"{{title}}\"?", { title: q.title }), message: t("Its questions and every student's results are deleted."), confirmLabel: t("Delete"), tone: "danger" }) && act(OnlineRequest(`/quizzes/${q._id}`, { method: "DELETE" }))}
                                            className="rounded-xl p-2.5 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"><Trash2 className="h-5 w-5" /></button>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
            <p className="flex items-center gap-1.5 text-xs text-gray-400"><CheckCircle2 className="h-3.5 w-3.5" /> {t("A quiz can be changed until it starts. Answers are saved the moment a student picks one, and cannot be changed.")}</p>

            {editing && <QuizBuilder courseId={courseId} quiz={editing.quiz} onClose={() => setEditing(null)} onSaved={(text) => { setEditing(null); setMessage({ ok: true, text }); refresh(); }} />}
            {results && <QuizResults quizId={results} onClose={() => setResults(null)} />}
        </Page>
    );
};

export default StaffQuizzes;
