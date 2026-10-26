import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    ArrowDown, ArrowUp, BarChart3, BookOpen, CheckCircle2, ClipboardCheck, Eye, EyeOff, FileText, ExternalLink, ListChecks, Loader2, Pencil,
    PlaySquare, Plus, Trash2, Users, Video
} from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import Avatar from "../../components/Avatar.jsx";
import { Page, EmptyState } from "../../components/DashboardKit.jsx";
import { Badge, dateLabel, inputClass } from "./onlineKit.jsx";
import { Meter, Modal, Notice, PageHeading, primaryButton, videoThumb } from "./teachingKit.jsx";
import LessonEditor from "./LessonEditor.jsx";
import { useT } from "../../i18n/online.js";

// Who opened a lesson, finished it, took the quiz and handed in the assignment; grade assignments here
const LessonProgress = ({ lessonId, onClose, onGraded }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [data, setData] = useState(null);
    const [grading, setGrading] = useState(null);   // { student, grade, feedback }
    const [message, setMessage] = useState(null);
    const [round, setRound] = useState(0);

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/lessons/${lessonId}/progress`, { method: "GET" }).then((res) => !cancelled && setData(res.data || { rows: [] }));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lessonId, round]);

    const grade = async (e) => {
        e.preventDefault();
        const res = await OnlineRequest(`/lessons/${lessonId}/submissions/${grading.student}`, { method: "PATCH", body: { grade: Number(grading.grade), feedback: grading.feedback } });
        setMessage({ ok: res.success, text: res.message });
        if (res.success) {
            setGrading(null);
            setRound((n) => n + 1);
            onGraded();
        }
    };

    return (
        <Modal title={data?.lesson ? t("Progress · {{title}}", { title: data.lesson.title }) : t("Progress")} onClose={onClose} wide>
            {!data ? <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div> : !data.rows.length ? (
                <EmptyState Icon={Users} title={t("No students enrolled yet")} />
            ) : (
                <div className="space-y-3">
                    <Notice message={message} />
                    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                        {data.rows.map((r) => (
                            <li key={r.student._id} className="py-3">
                                <div className="flex flex-wrap items-center gap-3">
                                    <Avatar user={r.student} size="sm" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{r.student.fullName}</span>
                                        <span className="block text-xs text-gray-500">{r.opens ? t("Opened {{opens}}× · last {{v1}}", { opens: r.opens, v1: dateLabel(r.lastOpenedAt) }) : t("Not opened yet")}</span>
                                    </span>
                                    {r.completedAt && <Badge tone="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">{t("Completed")}</Badge>}
                                    {data.lesson.quiz > 0 && <Badge tone={r.quiz ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"}>{r.quiz ? t("Quiz {{score}}/{{total}}", { score: r.quiz.score, total: r.quiz.total }) : t("No quiz")}</Badge>}
                                    {data.lesson.assignment?.instructions && (
                                        r.submission ? (r.submission.gradedAt
                                            ? <Badge tone="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">{t("Grade")} {r.submission.grade}/100</Badge>
                                            : <button type="button" onClick={() => setGrading({ student: r.student._id, grade: "", feedback: "" })} className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-600">{t("Grade")}</button>)
                                            : <Badge tone="bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">{t("Not submitted")}</Badge>
                                    )}
                                </div>
                                {r.submission && (
                                    <div className="ml-11 mt-2 rounded-xl bg-gray-50 p-3 text-sm dark:bg-gray-800/50">
                                        <p className="text-xs text-gray-500">{t("Submitted {{date}}", { date: dateLabel(r.submission.at) })}{data.lesson.assignment?.dueDate && new Date(r.submission.at) > new Date(new Date(data.lesson.assignment.dueDate).getTime() + 86400000) && <span className="ml-1 font-semibold text-red-600">· {t("late")}</span>}</p>
                                        {r.submission.text && <p className="mt-1 whitespace-pre-wrap text-gray-800 dark:text-gray-200">{r.submission.text}</p>}
                                        {r.submission.link && <a href={r.submission.link} target="_blank" rel="noreferrer noopener" className="mt-1 inline-flex items-center gap-1 break-all text-blue-600 hover:underline dark:text-blue-400"><ExternalLink className="h-3.5 w-3.5 flex-shrink-0" /> {r.submission.link}</a>}
                                        {r.submission.gradedAt && (
                                            <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">{t("Feedback:")} {r.submission.feedback || "—"} <button type="button" onClick={() => setGrading({ student: r.student._id, grade: r.submission.grade, feedback: r.submission.feedback || "" })} className="ml-2 font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("Change grade")}</button>
                                            </p>
                                        )}
                                        {grading?.student === r.student._id && (
                                            <form onSubmit={grade} className="mt-3 grid gap-2 sm:grid-cols-[110px_1fr_auto]">
                                                <input type="number" min="0" max="100" required value={grading.grade} onChange={(e) => setGrading({ ...grading, grade: e.target.value })} placeholder="0–100" aria-label={t("Grade out of 100")} className={`${inputClass} py-2`} />
                                                <input value={grading.feedback} onChange={(e) => setGrading({ ...grading, feedback: e.target.value })} placeholder={t("Feedback for the student (emailed)")} aria-label={t("Feedback")} className={`${inputClass} py-2`} />
                                                <button type="submit" className={primaryButton}>{t("Save grade")}</button>
                                            </form>
                                        )}
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </Modal>
    );
};

// Online → Lessons & videos (admins and teachers)
const Lessons = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [params, setParams] = useSearchParams();
    const [courses, setCourses] = useState(null);
    const [result, setResult] = useState(null);
    const [round, setRound] = useState(0);
    const [editing, setEditing] = useState(null);     // { lesson } — lesson null for a new one
    const [progressOf, setProgressOf] = useState(null);
    const [message, setMessage] = useState(null);
    const courseId = params.get("course") || "";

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
        OnlineRequest(`/lessons?course=${courseId}`, { method: "GET" }).then((res) => !cancelled && setResult(res));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId, round]);

    const refresh = () => setRound((n) => n + 1);
    const act = async (promise) => {
        const res = await promise;
        setMessage({ ok: res.success, text: res.message });
        if (res.success) refresh();
    };
    const save = async (values) => {
        const res = editing.lesson
            ? await OnlineRequest(`/lessons/${editing.lesson._id}`, { method: "PUT", body: values })
            : await OnlineRequest("/lessons", { body: { ...values, course: courseId } });
        if (!res.success) return res.message;
        setEditing(null);
        setMessage({ ok: true, text: res.message });
        refresh();
        return null;
    };
    const move = (index, by) => {
        const ids = lessons.map((l) => l._id);
        [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
        setResult({ ...result, data: ids.map((id) => lessons.find((l) => l._id === id)) });
        OnlineRequest("/lessons/reorder", { body: { course: courseId, order: ids } });
    };

    if (!courses) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    const lessons = result?.success && result.course?._id === courseId ? result.data : null;
    const enrolled = result?.enrolled || 0;
    const visible = lessons?.filter((l) => l.visible).length || 0;
    const ungraded = lessons?.reduce((n, l) => n + l.stats.ungraded, 0) || 0;

    return (
        <Page>
            <PageHeading title={t("Lessons & videos")} text={t("Build each course lesson by lesson: uploaded videos, materials, quizzes and assignments.")}>
                {courseId && <button type="button" onClick={() => setEditing({ lesson: null })} className={primaryButton}><Plus className="h-4 w-4" /> {t("Add lesson")}</button>}
            </PageHeading>

            {!courses.length ? (
                <div className="rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={BookOpen} title={t("No courses yet")} text={t("Lessons belong to an online course. Create a course first.")} action={<Link to="/online/manage/new" className={primaryButton}>{t("Create a course")}</Link>} />
                </div>
            ) : (
                <>
                    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label={t("Course")}>
                        {courses.map((c) => (
                            <button key={c._id} type="button" role="tab" aria-selected={c._id === courseId} onClick={() => setParams({ course: c._id }, { replace: true })}
                                className={`flex-shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${c._id === courseId ? "bg-gray-900 text-white shadow-lg dark:bg-white dark:text-gray-900" : "border border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"}`}>
                                {c.title}
                            </button>
                        ))}
                    </div>

                    <Notice message={message} />

                    {!lessons ? <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div> : (
                        <>
                            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                                {[
                                    { Icon: PlaySquare, label: t("Lessons"), value: lessons.length },
                                    { Icon: Eye, label: t("Visible to students"), value: visible },
                                    { Icon: Users, label: t("Students enrolled"), value: enrolled },
                                    { Icon: ClipboardCheck, label: t("Assignments to grade"), value: ungraded, alert: ungraded > 0 }
                                ].map(({ Icon, label, value, alert }) => (
                                    <div key={label} className={`flex items-center gap-3 rounded-2xl border p-4 ${alert ? "border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/30" : "border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900"}`}>
                                        <span className={`rounded-xl p-2.5 ${alert ? "bg-amber-500 text-white" : "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"}`}><Icon className="h-5 w-5" /></span>
                                        <span><span className="block text-2xl font-extrabold text-gray-900 dark:text-white">{value}</span><span className="text-xs text-gray-500 dark:text-gray-400">{t(label)}</span></span>
                                    </div>
                                ))}
                            </div>

                            {!lessons.length ? (
                                <div className="rounded-3xl border-2 border-dashed border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                                    <EmptyState Icon={Video} title={t("No lessons in this course yet")} text={t("Add the first lesson: upload its video, attach slides and add a quiz.")}
                                        action={<button type="button" onClick={() => setEditing({ lesson: null })} className={primaryButton}><Plus className="h-4 w-4" /> {t("Add the first lesson")}</button>} />
                                </div>
                            ) : (
                                <ol className="space-y-3">
                                    {lessons.map((l, i) => {
                                        const thumb = videoThumb(l.video);
                                        return (
                                            <li key={l._id} className={`animate-fade-in group flex flex-col gap-4 rounded-3xl border bg-white p-4 transition hover:shadow-lg hover:shadow-blue-900/5 dark:bg-gray-900 lg:flex-row lg:items-center ${l.visible ? "border-gray-200/80 dark:border-gray-800" : "border-dashed border-gray-300 opacity-80 dark:border-gray-700"}`}>
                                                <div className="flex min-w-0 flex-1 items-center gap-4">
                                                    <div className="flex flex-col items-center gap-1">
                                                        <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t("Move up")} className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-20 dark:hover:bg-gray-800"><ArrowUp className="h-4 w-4" /></button>
                                                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white dark:bg-white dark:text-gray-900">{i + 1}</span>
                                                        <button type="button" disabled={i === lessons.length - 1} onClick={() => move(i, 1)} aria-label={t("Move down")} className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-20 dark:hover:bg-gray-800"><ArrowDown className="h-4 w-4" /></button>
                                                    </div>
                                                    <div className="relative hidden h-20 w-36 flex-shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 to-indigo-900 sm:block">
                                                        {thumb && <img src={thumb} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                                                        <span className="absolute inset-0 flex items-center justify-center">
                                                            {l.video?.id || l.videoFile ? <span className="rounded-full bg-black/50 p-2 text-white backdrop-blur"><PlaySquare className="h-5 w-5" /></span> : <FileText className="h-6 w-6 text-white/60" />}
                                                        </span>
                                                        {l.video?.provider === "vimeo" && <span className="absolute bottom-1 right-1 rounded bg-sky-500 px-1.5 text-[10px] font-bold text-white">{t("Vimeo")}</span>}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate font-bold text-gray-900 dark:text-white">{l.title}</p>
                                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                                            {l.video?.id && <Badge tone={l.video.provider === "youtube" ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300" : "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"}><Video className="mr-1 h-3 w-3" /> {l.video.provider === "youtube" ? t("YouTube") : t("Vimeo")}</Badge>}
                                                            {l.videoFile && <Badge tone="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300"><Video className="mr-1 h-3 w-3" /> {t("Uploaded video")}</Badge>}
                                                            {l.durationMinutes > 0 && <Badge tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">{t("{{n}} min", { n: l.durationMinutes })}</Badge>}
                                                            {l.resources.length > 0 && <Badge tone="bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"><FileText className="mr-1 h-3 w-3" /> {l.resources.length === 1 ? t("1 material") : t("{{n}} materials", { n: l.resources.length })}</Badge>}
                                                            {l.quiz.length > 0 && <Badge tone="bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"><ListChecks className="mr-1 h-3 w-3" /> {t("Quiz")} · {l.quiz.length}</Badge>}
                                                            {l.assignment?.instructions && <Badge tone="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"><ClipboardCheck className="mr-1 h-3 w-3" /> {t("Assignment")}{l.assignment.dueDate ? t(" · due {{v0}}", { v0: dateLabel(l.assignment.dueDate) }) : ""}</Badge>}
                                                            {!l.visible && <Badge tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"><EyeOff className="mr-1 h-3 w-3" /> {t("Hidden")}</Badge>}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="grid flex-shrink-0 grid-cols-2 gap-x-5 gap-y-2 lg:w-72">
                                                    <Meter label={t("Watched")} value={l.stats.opened} max={enrolled} display={`${l.stats.opened}/${enrolled}`} />
                                                    <Meter label={t("Completed")} value={l.stats.completed} max={enrolled} display={`${l.stats.completed}/${enrolled}`} tone="bg-emerald-500" />
                                                    {l.quiz.length > 0 && <Meter label={t("Quiz average")} value={l.stats.quizAverage ?? 0} display={l.stats.quizAverage == null ? "—" : `${l.stats.quizAverage}%`} tone="bg-violet-500" />}
                                                    {l.assignment?.instructions && <Meter label={t("Handed in")} value={l.stats.submissions} max={enrolled} display={`${l.stats.submissions}/${enrolled}${l.stats.ungraded ? ` · ${l.stats.ungraded} to grade` : ""}`} tone="bg-amber-500" />}
                                                </div>

                                                <div className="flex flex-shrink-0 items-center gap-1 border-t border-gray-100 pt-3 dark:border-gray-800 lg:border-0 lg:pt-0">
                                                    <button type="button" onClick={() => setProgressOf(l._id)} title={t("Student progress")} aria-label={t("Student progress")} className="relative rounded-xl p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white">
                                                        <BarChart3 className="h-5 w-5" />
                                                        {l.stats.ungraded > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">{l.stats.ungraded}</span>}
                                                    </button>
                                                    <button type="button" onClick={() => act(OnlineRequest(`/lessons/${l._id}/visibility`, { method: "PATCH", body: { visible: !l.visible } }))} title={l.visible ? t("Hide from students") : t("Show to students")} aria-label={l.visible ? t("Hide from students") : t("Show to students")} className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white">
                                                        {l.visible ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                                                    </button>
                                                    <button type="button" onClick={() => setEditing({ lesson: l })} title={t("Edit")} aria-label={t("Edit lesson")} className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white"><Pencil className="h-5 w-5" /></button>
                                                    <button type="button" onClick={() => window.confirm(t("Delete \"{{title}}\"? Students' progress in it is deleted too.", { title: l.title })) && act(OnlineRequest(`/lessons/${l._id}`, { method: "DELETE" }))} title={t("Delete")} aria-label={t("Delete lesson")} className="rounded-xl p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"><Trash2 className="h-5 w-5" /></button>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ol>
                            )}
                            {lessons.length > 0 && <p className="flex items-center gap-1.5 text-xs text-gray-400"><CheckCircle2 className="h-3.5 w-3.5" /> {t("“Watched” counts students who opened the lesson; “Completed” counts students who marked it as finished.")}</p>}
                        </>
                    )}
                </>
            )}

            {editing && <LessonEditor lesson={editing.lesson} courseId={courseId} courseTitle={result?.course?.title || ""} onSave={save} onClose={() => setEditing(null)} />}
            {progressOf && <LessonProgress lessonId={progressOf} onClose={() => setProgressOf(null)} onGraded={refresh} />}
        </Page>
    );
};

export default Lessons;
