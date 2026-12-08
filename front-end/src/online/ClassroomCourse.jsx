import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
    ArrowLeft, Award, Check, CheckCircle2, ChevronLeft, ChevronRight, CircleDashed, ClipboardCheck, Clock, ExternalLink, FileText, ListChecks, Loader2,
    Lock, PlayCircle, Radio, RotateCcw, Send, Star, Wallet, X
} from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { dateLabel, inputClass, teacherNames } from "./onlineKit.jsx";
import { Notice, VideoEmbed, durationText, money, primaryButton, secondaryButton } from "./teachingKit.jsx";
import { LessonLiveCard, hms, liveState, useServerClock } from "./LessonLive.jsx";
import ClassroomAssessments from "./assess/ClassroomAssessments.jsx";
import { StudentMaterials } from "./LessonMaterials.jsx";
import { useT } from "../i18n/online.js";

const Quiz = ({ lesson, onSubmitted }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const result = lesson.progress?.quiz;
    const [answers, setAnswers] = useState(() => lesson.quiz.map(() => null));
    const [retaking, setRetaking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const showResult = result && !retaking;

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await OnlineRequest(`/classroom/lessons/${lesson._id}/quiz`, { body: { answers } });
        setBusy(false);
        if (!res.success) return setError(res.message);
        setError("");
        setRetaking(false);
        onSubmitted(res.data, res.message);
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            {showResult && (
                <div className={`flex items-center gap-4 rounded-2xl p-4 ${result.score / result.total >= 0.5 ? "bg-emerald-50 dark:bg-emerald-950/30" : "bg-amber-50 dark:bg-amber-950/30"}`}>
                    <span className="text-3xl font-extrabold text-gray-900 dark:text-white">{result.score}/{result.total}</span>
                    <span className="flex-1 text-sm text-gray-700 dark:text-gray-300">{result.score === result.total ? t("Perfect score. Well done!") : t("Review the answers below. You can take the quiz again.")}<span className="block text-xs text-gray-500">{t("Attempt {{n}}", { n: result.attempts })} · {dateLabel(result.at)}</span></span>
                    <button type="button" onClick={() => { setRetaking(true); setAnswers(lesson.quiz.map(() => null)); }} className={secondaryButton}><RotateCcw className="h-4 w-4" /> {t("Retake")}</button>
                </div>
            )}
            <ol className="space-y-4">
                {lesson.quiz.map((q, i) => (
                    <li key={i} className="rounded-2xl border border-gray-200 p-4 dark:border-gray-800">
                        <p className="font-semibold text-gray-900 dark:text-white"><span className="mr-2 text-gray-400">{i + 1}.</span>{q.question}</p>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            {q.options.map((o, k) => {
                                const chosen = showResult ? result.answers[i] === k : answers[i] === k;
                                const correct = showResult && q.answer === k;
                                const wrong = showResult && chosen && q.answer !== k;
                                return (
                                    <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${correct ? "border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200" : wrong ? "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200" : chosen ? "border-blue-500 bg-blue-50 text-blue-900 dark:bg-blue-950/40 dark:text-blue-100" : "border-gray-200 text-gray-700 hover:border-gray-300 dark:border-gray-700 dark:text-gray-300"} ${showResult ? "cursor-default" : ""}`}>
                                        <input type="radio" name={`q-${i}`} checked={chosen} disabled={showResult} onChange={() => setAnswers(answers.map((a, j) => (j === i ? k : a)))} className="sr-only" />
                                        <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 ${chosen || correct ? "border-current" : "border-gray-300 dark:border-gray-600"}`}>
                                            {correct ? <Check className="h-3 w-3" /> : wrong ? <X className="h-3 w-3" /> : chosen && <span className="h-2 w-2 rounded-full bg-current" />}
                                        </span>
                                        {o}
                                    </label>
                                );
                            })}
                        </div>
                    </li>
                ))}
            </ol>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            {!showResult && <button type="submit" disabled={busy || answers.some((a) => a === null)} className={primaryButton}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListChecks className="h-4 w-4" />} {t("Submit answers")}</button>}
        </form>
    );
};

const Assignment = ({ lesson, onSubmitted }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const sub = lesson.progress?.submission;
    const [form, setForm] = useState({ text: sub?.text || "", link: sub?.link || "" });
    const [editing, setEditing] = useState(!sub);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [now] = useState(() => Date.now());
    const due = lesson.assignment.dueDate ? new Date(lesson.assignment.dueDate) : null;
    const overdue = due && !sub && now > due.getTime() + 86400000;

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await OnlineRequest(`/classroom/lessons/${lesson._id}/submit`, { body: form });
        setBusy(false);
        if (!res.success) return setError(res.message);
        setError("");
        setEditing(false);
        onSubmitted(res.data, res.message);
    };

    return (
        <div className="space-y-4">
            <div className="rounded-2xl bg-amber-50 p-4 dark:bg-amber-950/30">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-800 dark:text-gray-200">{lesson.assignment.instructions}</p>
                {due && <p className={`mt-2 text-xs font-semibold ${overdue ? "text-red-600" : "text-amber-700 dark:text-amber-300"}`}>{t("Due {{date}}", { date: dateLabel(due) })}{overdue && ` · ${t("past the due date (you can still hand it in)")}`}</p>}
            </div>
            {sub?.gradedAt && (
                <div className="flex items-start gap-4 rounded-2xl border border-violet-200 bg-violet-50 p-4 dark:border-violet-900/50 dark:bg-violet-950/30">
                    <span className="text-center"><span className="block text-3xl font-extrabold text-violet-700 dark:text-violet-300">{sub.grade}</span><span className="text-xs text-violet-600/80">/ 100</span></span>
                    <span className="text-sm text-gray-700 dark:text-gray-300"><strong className="block text-gray-900 dark:text-white">{t("Graded {{date}}", { date: dateLabel(sub.gradedAt) })}</strong>{sub.feedback || t("No written feedback.")}</span>
                </div>
            )}
            {sub && !editing ? (
                <div className="rounded-2xl border border-gray-200 p-4 dark:border-gray-800">
                    <p className="text-xs text-gray-500">{t("You handed this in on {{date}}", { date: dateLabel(sub.at) })}</p>
                    {sub.text && <p className="mt-2 whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200">{sub.text}</p>}
                    {sub.link && <a href={sub.link} target="_blank" rel="noreferrer noopener" className="mt-2 flex w-fit items-center gap-1 break-all text-sm text-blue-600 hover:underline dark:text-blue-400"><ExternalLink className="h-3.5 w-3.5 flex-shrink-0" /> {sub.link}</a>}
                    {!sub.gradedAt && <div className="mt-4"><button type="button" onClick={() => setEditing(true)} className={secondaryButton}>{t("Change my answer")}</button></div>}
                </div>
            ) : (
                <form onSubmit={submit} className="space-y-3">
                    <textarea rows={5} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder={t("Write your answer here")} aria-label={t("Your answer")} className={inputClass} />
                    <input type="url" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder={t("…or paste a link to your work (Google Drive, GitHub, CodePen…)")} aria-label={t("Link to your work")} className={inputClass} />
                    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                    <div className="flex gap-2">
                        <button type="submit" disabled={busy || (!form.text.trim() && !form.link.trim())} className={primaryButton}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {t("Hand in")}</button>
                        {sub && <button type="button" onClick={() => setEditing(false)} className={secondaryButton}>{t("Cancel")}</button>}
                    </div>
                </form>
            )}
        </div>
    );
};

const RateCourse = ({ courseId, feedback }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [rating, setRating] = useState(feedback?.rating || 0);
    const [hover, setHover] = useState(0);
    const [comment, setComment] = useState(feedback?.comment || "");
    const [message, setMessage] = useState(null);
    const [saved, setSaved] = useState(Boolean(feedback));

    const submit = async (e) => {
        e.preventDefault();
        const res = await OnlineRequest(`/classroom/${courseId}/feedback`, { method: "PUT", body: { rating, comment } });
        setMessage({ ok: res.success, text: res.message });
        if (res.success) setSaved(true);
    };

    return (
        <form onSubmit={submit} className="rounded-3xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <h2 className="font-bold text-gray-900 dark:text-white">{saved ? t("Your rating") : t("Rate this course")}</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">{t("Your rating helps the academy and your teachers improve.")}</p>
            <div className="mt-3 flex gap-1" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" onClick={() => { setRating(n); setSaved(false); }} onMouseEnter={() => setHover(n)} aria-label={n === 1 ? t("1 star") : t("{{n}} stars", { n })} aria-pressed={rating === n} className="rounded-md p-0.5 transition hover:scale-110">
                        <Star className={`h-7 w-7 ${n <= (hover || rating) ? "fill-amber-400 text-amber-400" : "text-gray-300 dark:text-gray-700"}`} />
                    </button>
                ))}
            </div>
            {rating > 0 && !saved && (
                <div className="mt-3 space-y-2">
                    <textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("What did you like? What could be better? (optional)")} aria-label={t("Comment")} maxLength={1000} className={inputClass} />
                    <button type="submit" className={primaryButton}>{t("Send rating")}</button>
                </div>
            )}
            {saved && comment && <p className="mt-2 text-sm italic text-gray-600 dark:text-gray-400">“{comment}”</p>}
            <div className="mt-2"><Notice message={message} /></div>
        </form>
    );
};

// Online → My classroom → a course: the lesson player
const ClassroomCourse = () => {
    const t = useT();
    const { courseId } = useParams();
    const { OnlineRequest } = useApi();
    const [params, setParams] = useSearchParams();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [locked, setLocked] = useState(null);
    // Only a closed classroom reloads by itself (an open lesson is never disturbed)
    const round = useLiveRound(Boolean(locked || error));
    const live = locked || error ? round : 0;
    const [tab, setTab] = useState("overview");
    const [message, setMessage] = useState(null);
    const opened = useRef(new Set());
    const now = useServerClock(data?.serverNow);

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/classroom/${courseId}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) {
                setData(res.data);
                setLocked(null);
                setError("");
            } else if (res.code === "FEE_DUE") setLocked({ ...res.data, message: res.message });
            else setError(res.message);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId, live]);

    const lessons = data?.lessons || [];
    const current = lessons.find((l) => l._id === params.get("lesson")) || lessons.find((l) => !l.progress?.completedAt) || lessons[0];
    const index = current ? lessons.indexOf(current) : -1;

    // Count a view the first time each lesson is shown in this visit
    useEffect(() => {
        if (!current || opened.current.has(current._id)) return;
        opened.current.add(current._id);
        OnlineRequest(`/classroom/lessons/${current._id}/open`);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [current?._id]);

    // Paid course whose fee is not settled yet
    if (locked) {
        return (
            <Page>
                <Link to="/online/classroom" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {t("My classroom")}</Link>
                <div className="mx-auto max-w-lg rounded-3xl border border-gray-200/80 bg-white p-5 sm:p-8 text-center dark:border-gray-800 dark:bg-gray-900">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"><Lock className="h-7 w-7" /></span>
                    <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{locked.course?.title}</h1>
                    <p className="mt-2 text-gray-600 dark:text-gray-400">{locked.fee?.status === "pending" ? t("Your payment is waiting for confirmation. The classroom opens as soon as it is confirmed.") : t("Pay the course fee to open your classroom.")}</p>
                    <Link to={`/online/pay/${locked.applicationId}`} className={`${primaryButton} mt-6`}><Wallet className="h-4 w-4" /> {locked.fee?.status === "pending" ? t("View payment") : t("Pay {{amount}}", { amount: money(locked.fee?.amount) })}</Link>
                </div>
            </Page>
        );
    }
    if (error) return <Page><p className="text-gray-600 dark:text-gray-400">{error} <Link to="/online/classroom" className="text-blue-600 underline">{t("Back to my classroom")}</Link></p></Page>;
    if (!data) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    const updateLesson = (lesson, text) => {
        setData({ ...data, lessons: lessons.map((l) => (l._id === lesson._id ? lesson : l)) });
        if (text) setMessage({ ok: true, text });
    };
    const go = (lesson) => {
        setParams({ lesson: lesson._id }, { replace: false });
        setTab("overview");
        setMessage(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const toggleDone = async () => {
        const done = !current.progress?.completedAt;
        const res = await OnlineRequest(`/classroom/lessons/${current._id}/complete`, { body: { done } });
        if (!res.success) return setMessage({ ok: false, text: res.message });
        updateLesson({ ...current, progress: { ...(current.progress || {}), completedAt: done ? new Date().toISOString() : null } });
        if (done && lessons[index + 1]) go(lessons[index + 1]);
    };
    const completed = lessons.filter((l) => l.progress?.completedAt).length;
    const pct = lessons.length ? Math.round((completed / lessons.length) * 100) : 0;
    const TABS = current ? [
        ["overview", "Overview", FileText],
        ...(current.resources.length ? [["materials", t("Materials ({{n}})", { n: current.resources.length }), ExternalLink]] : []),
        ...(current.quiz.length ? [["quiz", "Quiz", ListChecks]] : []),
        ...(current.assignment ? [["assignment", "Assignment", ClipboardCheck]] : [])
    ] : [];
    const activeTab = TABS.some(([key]) => key === tab) ? tab : "overview";

    return (
        <Page>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Link to="/online/classroom" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {t("My classroom")}</Link>
                <p className="text-sm text-gray-500 dark:text-gray-400"><strong className="text-gray-900 dark:text-white">{data.course.title}</strong>{data.course.teachers?.length > 0 && ` · ${teacherNames(data.course.teachers)}`}</p>
            </div>

            {/* The next live class, in its lesson: one tap opens that lesson */}
            {(() => {
                const next = lessons.map((l, i) => ({ l, i, state: liveState(l.live, now) }))
                    .filter((x) => ["upcoming", "opening", "live"].includes(x.state))
                    .sort((a, b) => new Date(a.l.live.startsAt) - new Date(b.l.live.startsAt))[0];
                if (!next || next.l._id === current?._id) return null;
                const isLive = next.state === "live";
                return (
                    <button type="button" onClick={() => go(next.l)} className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition hover:-translate-y-0.5 ${isLive ? "bg-gradient-to-r from-red-500 to-rose-600 text-white shadow-lg shadow-rose-500/25" : "border border-red-200 bg-red-50 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"}`}>
                        <Radio className={`h-5 w-5 flex-shrink-0 ${isLive ? "animate-pulse" : ""}`} />
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                            {isLive ? t("Live now in lesson {{n}}: {{title}}", { n: next.i + 1, title: next.l.title }) : t("Live class in lesson {{n}}: {{title}}", { n: next.i + 1, title: next.l.title })}
                        </span>
                        {!isLive && <span className="font-mono text-sm font-bold tabular-nums">{hms(new Date(next.l.live.startsAt).getTime() - now)}</span>}
                        <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${isLive ? "bg-white text-rose-600" : "bg-red-600 text-white"}`}>{t("Open lesson")}</span>
                    </button>
                );
            })()}
            <ClassroomAssessments courseId={courseId} />

            {!lessons.length ? (
                <div className="rounded-3xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={PlayCircle} title={t("No lessons yet")} text={t("Your teacher has not published any lessons for this course yet. Check back soon.")} />
                </div>
            ) : (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                    <div className="min-w-0 space-y-5">
                        {/* The lesson's parts, each only when the teacher added it: live class, video (documents are under Materials) */}
                        {current.live && <LessonLiveCard key={`${current._id}-live`} live={current.live} serverNow={data.serverNow} />}
                        {(current.video || current.videoFile) && <VideoEmbed key={current._id} video={current.video} file={current.videoFile} title={current.title} />}

                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                                <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">{t("Lesson {{n}} of {{total}}", { n: index + 1, total: lessons.length })}{current.durationMinutes ? <span className="ml-2 inline-flex items-center gap-1 normal-case tracking-normal text-gray-500"><Clock className="h-3.5 w-3.5" /> {durationText(current.durationMinutes)}</span> : null}</p>
                                <h1 className="mt-1 text-2xl font-extrabold text-gray-900 dark:text-white">{current.title}</h1>
                            </div>
                            <button type="button" onClick={toggleDone}
                                className={`inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${current.progress?.completedAt ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300" : "bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700"}`}>
                                <CheckCircle2 className="h-4 w-4" /> {current.progress?.completedAt ? t("Completed") : t("Mark as completed")}
                            </button>
                        </div>

                        <Notice message={message} />

                        <div className="rounded-3xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                            <div className="flex gap-1 overflow-x-auto border-b border-gray-100 px-3 pt-3 dark:border-gray-800" role="tablist">
                                {TABS.map(([key, label, Icon]) => (
                                    <button key={key} type="button" role="tab" aria-selected={activeTab === key} onClick={() => setTab(key)}
                                        className={`relative inline-flex flex-shrink-0 items-center gap-1.5 px-3 pb-3 pt-1 text-sm font-semibold transition ${activeTab === key ? "text-blue-700 dark:text-blue-300" : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"}`}>
                                        <Icon className="h-4 w-4" /> {t(label)}
                                        {key === "quiz" && current.progress?.quiz && <span className="rounded-full bg-blue-100 px-1.5 text-[10px] text-blue-700 dark:bg-blue-950 dark:text-blue-300">{current.progress.quiz.score}/{current.progress.quiz.total}</span>}
                                        {key === "assignment" && current.progress?.submission && <Check className="h-3.5 w-3.5 text-emerald-500" />}
                                        {activeTab === key && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-blue-600" />}
                                    </button>
                                ))}
                            </div>
                            <div className="p-5">
                                {activeTab === "overview" && (current.description
                                    ? <p className="whitespace-pre-wrap leading-relaxed text-gray-700 dark:text-gray-300">{current.description}</p>
                                    : <p className="text-sm text-gray-400">{t("No description for this lesson.")}</p>)}
                                {activeTab === "materials" && <StudentMaterials resources={current.resources} />}
                                {activeTab === "quiz" && <Quiz key={current._id} lesson={current} onSubmitted={updateLesson} />}
                                {activeTab === "assignment" && <Assignment key={current._id} lesson={current} onSubmitted={updateLesson} />}
                            </div>
                        </div>

                        <div className="flex justify-between gap-3">
                            {lessons[index - 1] ? <button type="button" onClick={() => go(lessons[index - 1])} className={secondaryButton}><ChevronLeft className="h-4 w-4" /> {t("Previous")}</button> : <span />}
                            {lessons[index + 1] && <button type="button" onClick={() => go(lessons[index + 1])} className={secondaryButton}>{t("Next lesson")} <ChevronRight className="h-4 w-4" /></button>}
                        </div>
                    </div>

                    <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
                        <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                            <div className="border-b border-gray-100 p-5 dark:border-gray-800">
                                <div className="flex items-center justify-between text-sm">
                                    <h2 className="font-bold text-gray-900 dark:text-white">{t("Course content")}</h2>
                                    <span className="text-gray-500">{completed}/{lessons.length}</span>
                                </div>
                                <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-700" style={{ width: `${pct}%` }} /></div>
                                <p className="mt-1 text-xs text-gray-500">{t("{{pct}}% complete", { pct })}</p>
                            </div>
                            <ol className="max-h-[60vh] overflow-y-auto p-2">
                                {lessons.map((l, i) => {
                                    const active = l._id === current._id;
                                    const done = Boolean(l.progress?.completedAt);
                                    return (
                                        <li key={l._id}>
                                            <button type="button" onClick={() => go(l)} aria-current={active ? "step" : undefined}
                                                className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ${active ? "bg-blue-50 dark:bg-blue-950/40" : "hover:bg-gray-50 dark:hover:bg-gray-800/60"}`}>
                                                <span className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${done ? "bg-emerald-500 text-white" : active ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-500 dark:bg-gray-800"}`}>
                                                    {done ? <Check className="h-4 w-4" /> : i + 1}
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className={`block truncate text-sm ${active ? "font-bold text-blue-800 dark:text-blue-200" : "font-medium text-gray-800 dark:text-gray-200"}`}>{l.title}</span>
                                                    <span className="flex gap-2 text-[11px] text-gray-400">
                                                        {(l.video || l.videoFile) && <span className="inline-flex items-center gap-0.5"><PlayCircle className="h-3 w-3" /> {t("Video")}</span>}
                                                        {l.durationMinutes > 0 && <span>{durationText(l.durationMinutes)}</span>}
                                                        {l.live && ["upcoming", "opening", "live"].includes(liveState(l.live, now)) && <span className="inline-flex items-center gap-0.5 font-semibold text-red-500"><Radio className="h-3 w-3" /> {t("Live")}</span>}
                                                        {l.quiz.length > 0 && <span className="inline-flex items-center gap-0.5"><ListChecks className="h-3 w-3" /> {t("Quiz")}</span>}
                                                        {l.assignment && <span className="inline-flex items-center gap-0.5"><ClipboardCheck className="h-3 w-3" /> {t("Task")}</span>}
                                                    </span>
                                                </span>
                                                {!done && l.progress?.opens > 0 && <CircleDashed className="h-4 w-4 flex-shrink-0 text-blue-400" aria-label={t("Started")} />}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>
                        </div>

                        {data.course.teachers?.length > 0 && (
                            <div className="rounded-3xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                                <h2 className="mb-3 font-bold text-gray-900 dark:text-white">{t("Your teacher")}{data.course.teachers.length > 1 ? "s" : ""}</h2>
                                <ul className="space-y-3">
                                    {data.course.teachers.map((teacher) => (
                                        <li key={teacher._id} className="flex items-center gap-3">
                                            <Avatar user={teacher} />
                                            <span className="min-w-0"><span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{teacher.fullName}</span><span className="block truncate text-xs text-gray-500">{teacher.teacher?.specialization}</span></span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {data.certificate && (
                            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 p-5 text-white shadow-lg shadow-amber-500/20">
                                <Award aria-hidden className="absolute -right-4 -top-4 h-24 w-24 opacity-20" />
                                <p className="relative text-sm font-semibold text-amber-50">{t("Course completed")}</p>
                                <h2 className="relative mt-1 text-lg font-extrabold">{t("Your certificate is ready")}</h2>
                                <Link to={`/certificates/${data.certificate}`} className="relative mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50"><Award className="h-4 w-4" /> {t("Open certificate")}</Link>
                            </div>
                        )}

                        <RateCourse courseId={courseId} feedback={data.feedback} />
                    </aside>
                </div>
            )}
        </Page>
    );
};

export default ClassroomCourse;
