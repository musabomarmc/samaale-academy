import { useEffect, useState } from "react";
import { BarChart3, ClipboardCheck, ExternalLink, ListChecks, Loader2, Users } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { EmptyState } from "../components/DashboardKit.jsx";
import { Badge, dateLabel, inputClass } from "./onlineKit.jsx";
import { Modal, Notice, primaryButton } from "./teachingKit.jsx";
import { useT } from "../i18n/online.js";

// Who opened a lesson, finished it, took the quiz and handed in the assignment; grade assignments here.
// focus = "quiz" shows only quiz results, "assignment" only the work handed in (Quizzes and Assignments pages).
const LessonProgress = ({ lessonId, onClose, onGraded, focus }) => {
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
            onGraded?.();
        }
    };

    return (
        <Modal title={data?.lesson ? (focus === "quiz" ? t("Quiz results · {{title}}", { title: data.lesson.title }) : focus === "assignment" ? t("Submissions · {{title}}", { title: data.lesson.title }) : t("Progress · {{title}}", { title: data.lesson.title })) : t("Progress")} Icon={focus === "quiz" ? ListChecks : focus === "assignment" ? ClipboardCheck : BarChart3} onClose={onClose} wide>
            {!data ? <div className="flex justify-center py-6 sm:py-10"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div> : !data.rows.length ? (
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
                                    {!focus && r.completedAt && <Badge tone="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">{t("Completed")}</Badge>}
                                    {focus !== "assignment" && data.lesson.quiz > 0 && <Badge tone={r.quiz ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"}>{r.quiz ? t("Quiz {{score}}/{{total}}", { score: r.quiz.score, total: r.quiz.total }) : t("No quiz")}</Badge>}
                                    {focus !== "quiz" && data.lesson.assignment?.instructions && (
                                        r.submission ? (r.submission.gradedAt
                                            ? <Badge tone="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">{t("Grade")} {r.submission.grade}/100</Badge>
                                            : <button type="button" onClick={() => setGrading({ student: r.student._id, grade: "", feedback: "" })} className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-600">{t("Grade")}</button>)
                                            : <Badge tone="bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">{t("Not submitted")}</Badge>
                                    )}
                                </div>
                                {focus !== "quiz" && r.submission && (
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

export default LessonProgress;
