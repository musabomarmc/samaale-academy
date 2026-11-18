/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarClock, CalendarRange, ClipboardCheck, Clock, Eye, Infinity as InfinityIcon, Loader2, Lock, Pencil, Plus, Star, Trash2, Trophy, Users } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import Avatar from "../../components/Avatar.jsx";
import { Page, EmptyState } from "../../components/DashboardKit.jsx";
import { Badge, FormField, inputClass } from "../onlineKit.jsx";
import { Modal, Notice, PageHeading, primaryButton, secondaryButton, modalActions } from "../teachingKit.jsx";
import { useT, verbatim, formatDate } from "../../i18n/online.js";
import { confirmDialog } from "../../components/ConfirmDialog.jsx";
import CourseBackLink from "../components/CourseBackLink.jsx";
import QuestionsEditor, { blankQuestion, editableQuestions, questionsPayload } from "./QuestionsEditor.jsx";

// Online → a course → Assignments (staff): independent of lessons. Each student does it alone, either within one
// overall time limit (moving freely between questions, handed in automatically when time is up) or with no limit.

const STATE = {
    draft: { label: "Draft", tone: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" },
    published: { label: "Open", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" },
    closed: { label: "Closed", tone: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300" }
};
// How long an assignment is open: "2 days 4 h", "5 h 30 min"
export const spanLabel = (ms, t) => {
    const minutes = Math.round(ms / 60000);
    const days = Math.floor(minutes / 1440), hours = Math.floor((minutes % 1440) / 60), mins = minutes % 60;
    return [days && (days === 1 ? t("1 day") : t("{{n}} days", { n: days })), hours && t("{{n}} h", { n: hours }), !days && mins && t("{{n}} min", { n: mins })].filter(Boolean).join(" ") || t("{{n}} min", { n: 0 });
};
const localInput = (date) => (date ? new Date(new Date(date).getTime() - new Date(date).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

const AssignmentBuilder = ({ courseId, assignment, onClose, onSaved }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const locked = assignment?.started > 0;
    const [form, setForm] = useState(() => ({
        title: assignment?.title || "", instructions: assignment?.instructions || "",
        // a new assignment: open from now until the same time tomorrow
        windowed: assignment ? Boolean(assignment.endsAt) : true,
        startsAt: assignment ? localInput(assignment.startsAt) : localInput(new Date()),
        endsAt: assignment ? localInput(assignment.endsAt) : localInput(new Date(Date.now() + 86400000)),
        allowResume: assignment?.allowResume ?? true,
        questions: assignment ? editableQuestions(assignment.questions) : [blankQuestion(false)]
    }));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const set = (patch) => setForm((f) => ({ ...f, ...patch }));

    const save = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const body = {
            course: courseId, title: form.title, instructions: form.instructions, allowResume: form.allowResume,
            startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
            endsAt: form.windowed && form.endsAt ? new Date(form.endsAt).toISOString() : null,
            questions: questionsPayload(form.questions)
        };
        const res = assignment ? await OnlineRequest(`/assignments/${assignment._id}`, { method: "PUT", body }) : await OnlineRequest("/assignments", { body });
        setBusy(false);
        if (!res.success) return setError(res.message);
        onSaved(res.message);
    };

    return (
        <Modal title={assignment ? t("Edit assignment") : t("New assignment")} Icon={ClipboardCheck} onClose={onClose} wide>
            <form onSubmit={save} className="space-y-5">
                <FormField label={t("Title")}><input required minLength={2} maxLength={140} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder={t("e.g. Homework 3")} className={inputClass} autoFocus /></FormField>
                <FormField label={t("Instructions (optional)")}><textarea rows={3} maxLength={3000} value={form.instructions} onChange={(e) => set({ instructions: e.target.value })} className={inputClass} /></FormField>

                {/* When it is open */}
                <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("Time")}>
                    {[
                        [true, CalendarRange, t("Start and end time"), t("Open for hours or days. Students can leave, come back and change answers; at the end time their work is handed in.")],
                        [false, InfinityIcon, t("No end time"), t("Students work at their own pace and hand in when they finish.")]
                    ].map(([windowed, Icon, title, text]) => (
                        <button key={String(windowed)} type="button" role="radio" aria-checked={form.windowed === windowed} onClick={() => set({ windowed })}
                            className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${form.windowed === windowed ? "border-blue-500 bg-blue-50 ring-2 ring-blue-500/20 dark:bg-blue-950/30" : "border-gray-200 hover:border-gray-300 dark:border-gray-800"}`}>
                            <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${form.windowed === windowed ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-500 dark:bg-gray-800"}`}><Icon className="h-5 w-5" /></span>
                            <span><span className="block font-bold text-gray-900 dark:text-white">{title}</span><span className="block text-xs text-gray-500 dark:text-gray-400">{text}</span></span>
                        </button>
                    ))}
                </div>
                <div className={`grid gap-4 ${form.windowed ? "sm:grid-cols-2" : ""}`}>
                    <FormField label={t("Start time")} hint={t("Students can begin from then")}>
                        <input type="datetime-local" required value={form.startsAt} onChange={(e) => set({ startsAt: e.target.value })} className={inputClass} />
                    </FormField>
                    {form.windowed && (
                        <FormField label={t("End time")} hint={t("Work still open is handed in automatically")}>
                            <input type="datetime-local" required min={form.startsAt} value={form.endsAt} onChange={(e) => set({ endsAt: e.target.value })} className={inputClass} />
                        </FormField>
                    )}
                </div>
                {form.windowed && (
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{t("Open for")}</span>
                        {[[3600000, t("1 hour")], [86400000, t("1 day")], [3 * 86400000, t("3 days")], [7 * 86400000, t("1 week")]].map(([ms, label]) => (
                            <button key={ms} type="button" onClick={() => set({ endsAt: localInput(new Date(new Date(form.startsAt || Date.now()).getTime() + ms)) })} className="rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-600 hover:border-blue-400 hover:text-blue-600 dark:border-gray-700 dark:text-gray-300">+ {label}</button>
                        ))}
                        {form.startsAt && form.endsAt && new Date(form.endsAt) > new Date(form.startsAt) && (
                            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"><Clock className="h-3.5 w-3.5" /> {spanLabel(new Date(form.endsAt) - new Date(form.startsAt), t)}</span>
                        )}
                    </div>
                )}
                {!form.windowed && (
                    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/50">
                        <span>
                            <span className="block text-sm font-bold text-gray-900 dark:text-white">{t("Students may leave and continue later")}</span>
                            <span className="block text-xs text-gray-500 dark:text-gray-400">{t("Off: it must be done in one go; leaving the page hands in what was answered.")}</span>
                        </span>
                        <input type="checkbox" checked={form.allowResume} onChange={(e) => set({ allowResume: e.target.checked })} className="peer sr-only" />
                        <span className="relative h-6 w-11 flex-shrink-0 rounded-full bg-gray-300 transition after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-emerald-500 peer-checked:after:translate-x-5 dark:bg-gray-700" />
                    </label>
                )}

                {locked ? (
                    <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"><Lock className="h-4 w-4" /> {t("Students have started, so the questions can no longer change. You can still move the start and end times.")}</p>
                ) : <QuestionsEditor questions={form.questions} onChange={(questions) => set({ questions })} />}

                {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {t("Save assignment")}</button>
                </div>
            </form>
        </Modal>
    );
};

const AssignmentResults = ({ id, onClose }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [data, setData] = useState(null);
    const [open, setOpen] = useState(null);
    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/assignments/${id}/results`, { method: "GET" }).then((res) => !cancelled && setData(res.data || null));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);
    const STATES = { submitted: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300", working: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300", "not started": "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400" };

    return (
        <Modal title={data ? t("Results · {{title}}", { title: data.assignment.title }) : t("Results")} Icon={Trophy} onClose={onClose} wide>
            {!data ? <div className="flex justify-center py-6 sm:py-10"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div> : !data.rows.length ? <EmptyState Icon={Users} title={t("No students enrolled yet")} /> : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                    {data.rows.map((r) => (
                        <li key={r.student._id} className="py-3">
                            <button type="button" onClick={() => setOpen(open === r.student._id ? null : r.student._id)} className="flex w-full items-center gap-3 text-left">
                                <Avatar user={r.student} size="sm" />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{r.student.fullName}</span>
                                    <span className="block text-xs text-gray-500">{r.submittedAt ? `${t("Handed in {{date}}", { date: formatDate(r.submittedAt, { day: true, month: "short", time: true }) })}${r.autoSubmitted ? ` · ${t("automatically")}` : ""}` : r.state === "working" ? t("{{n}} answered so far", { n: r.answered }) : ""}</span>
                                </span>
                                {r.score != null ? <span className="text-sm font-extrabold text-gray-900 dark:text-white">{r.score} / {data.assignment.totalPoints}</span> : <Badge tone={STATES[r.state]}>{t(r.state === "working" ? "Working on it" : "Not started")}</Badge>}
                            </button>
                            {open === r.student._id && r.results.length > 0 && (
                                <ol className="ml-11 mt-2 space-y-1">
                                    {data.assignment.questions.map((q, i) => {
                                        const a = r.results.find((x) => x.q === i);
                                        return (
                                            <li key={i} className="flex items-start gap-2 text-xs">
                                                <span className={`mt-0.5 h-2 w-2 flex-shrink-0 rounded-full ${a?.choice == null ? "bg-gray-300" : a.correct ? "bg-emerald-500" : "bg-red-500"}`} />
                                                <span className="min-w-0 flex-1 text-gray-700 dark:text-gray-300">{i + 1}. {verbatim(q.text)} · <strong>{a?.choice != null ? verbatim(q.type === "tf" ? t(q.options[a.choice]) : q.options[a.choice]) : t("No answer")}</strong></span>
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
        </Modal>
    );
};

const StaffAssignments = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [params, setParams] = useSearchParams();
    const courseId = params.get("course") || "";
    const [courses, setCourses] = useState(null);
    const [result, setResult] = useState(null);
    const [round, setRound] = useState(0);
    const [message, setMessage] = useState(null);
    const [editing, setEditing] = useState(null);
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
        OnlineRequest(`/assignments?course=${courseId}`, { method: "GET" }).then((res) => !cancelled && setResult(res));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId, round]);

    const refresh = () => setRound((n) => n + 1);
    const act = async (promise) => {
        const res = await promise;
        setMessage({ ok: res.success, text: res.message });
        if (res.success) refresh();
    };
    const openEditor = async (a) => {
        if (!a) return setEditing({ assignment: null });
        const res = await OnlineRequest(`/assignments/${a._id}`, { method: "GET" });
        if (res.success) setEditing({ assignment: res.data });
        else setMessage({ ok: false, text: res.message });
    };

    if (!courses) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    const list = result?.success && result.course?._id === courseId ? result.data : null;

    return (
        <Page>
            <CourseBackLink courseId={courseId} />
            <PageHeading eyebrow={result?.course?.title ? verbatim(result.course.title) : t("Online program")} title={t("Assignments")} text={t("Each student works alone: within one time limit, or at their own pace. Answers are marked automatically.")}>
                {courseId && <button type="button" onClick={() => openEditor(null)} className={primaryButton}><Plus className="h-4 w-4" /> {t("New assignment")}</button>}
            </PageHeading>
            {courses.length > 1 && (
                <select value={courseId} onChange={(e) => setParams({ course: e.target.value })} aria-label={t("Course")} className={`${inputClass} sm:w-80`}>
                    {courses.map((c) => <option key={c._id} value={c._id}>{verbatim(c.title)}</option>)}
                </select>
            )}
            <Notice message={message} />

            {!list ? <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div> : !list.length ? (
                <div className="rounded-3xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={ClipboardCheck} title={t("No assignments yet")} text={t("Create an assignment with multiple-choice and true / false questions, each with its own points.")}
                        action={<button type="button" onClick={() => openEditor(null)} className={primaryButton}><Plus className="h-4 w-4" /> {t("New assignment")}</button>} />
                </div>
            ) : (
                <ul className="space-y-3">
                    {list.map((a, i) => {
                        const st = STATE[a.status];
                        return (
                            <li key={a._id} className="plan-rise flex flex-col gap-4 rounded-3xl border border-gray-200/80 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 lg:flex-row lg:items-center" style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}>
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                    <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300"><ClipboardCheck className="h-5 w-5" /></span>
                                    <span className="min-w-0">
                                        <span className="block truncate font-bold text-gray-900 dark:text-white">{verbatim(a.title)}</span>
                                        <span className="mt-1 flex flex-wrap gap-1.5">
                                            <Badge tone={st.tone}>{t(st.label)}</Badge>
                                            <Badge tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">{a.questionCount === 1 ? t("1 question") : t("{{n}} questions", { n: a.questionCount })}</Badge>
                                            <Badge tone="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"><Star className="mr-1 h-3 w-3" /> {t("{{n}} points", { n: a.totalPoints })}</Badge>
                                            <Badge tone="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"><CalendarClock className="mr-1 h-3 w-3" /> {a.startsAt ? formatDate(a.startsAt, { day: true, month: "short", time: true }) : t("Now")} → {a.endsAt ? formatDate(a.endsAt, { day: true, month: "short", time: true }) : t("no end time")}</Badge>
                                            {a.status !== "draft" && <Badge tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"><Users className="mr-1 h-3 w-3" /> {t("{{n}} handed in", { n: a.stats.submitted })}{a.stats.average != null ? ` · ${t("average {{n}}%", { n: a.stats.average })}` : ""}</Badge>}
                                        </span>
                                    </span>
                                </div>
                                <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
                                    {a.status === "draft" && <button type="button" onClick={() => act(OnlineRequest(`/assignments/${a._id}/status`, { body: { status: "published" } }))} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700"><Eye className="h-4 w-4" /> {t("Open to students")}</button>}
                                    {a.status !== "draft" && <button type="button" onClick={() => setResults(a._id)} className={secondaryButton}><Trophy className="h-4 w-4" /> {t("Results")}</button>}
                                    {a.status === "published" && <button type="button" onClick={async () => await confirmDialog({ title: t("Close \"{{title}}\"?", { title: a.title }), message: t("Students can no longer start it, and work in progress is handed in now."), confirmLabel: t("Close") }) && act(OnlineRequest(`/assignments/${a._id}/status`, { body: { status: "closed" } }))} title={t("Close")} aria-label={t("Close")} className="rounded-xl p-2.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"><Lock className="h-5 w-5" /></button>}
                                    {a.status === "closed" && <button type="button" onClick={() => act(OnlineRequest(`/assignments/${a._id}/status`, { body: { status: "published" } }))} className={secondaryButton}>{t("Reopen")}</button>}
                                    <button type="button" onClick={() => openEditor(a)} aria-label={t("Edit")} title={t("Edit")} className="rounded-xl p-2.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"><Pencil className="h-5 w-5" /></button>
                                    <button type="button" aria-label={t("Delete")} title={t("Delete")} onClick={async () => await confirmDialog({ title: t("Delete \"{{title}}\"?", { title: a.title }), message: t("Its questions and every student's work are deleted."), confirmLabel: t("Delete"), tone: "danger" }) && act(OnlineRequest(`/assignments/${a._id}`, { method: "DELETE" }))}
                                        className="rounded-xl p-2.5 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"><Trash2 className="h-5 w-5" /></button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            {editing && <AssignmentBuilder courseId={courseId} assignment={editing.assignment} onClose={() => setEditing(null)} onSaved={(text) => { setEditing(null); setMessage({ ok: true, text }); refresh(); }} />}
            {results && <AssignmentResults id={results} onClose={() => setResults(null)} />}
        </Page>
    );
};

export default StaffAssignments;
