import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, FileText, Link2, ListChecks, Loader2, Plus, Trash2, Upload, Video } from "lucide-react";
import { FormField, inputClass } from "./onlineKit.jsx";
import { Modal, VideoEmbed, fileSize, primaryButton, secondaryButton, uploadWithProgress } from "./teachingKit.jsx";
import { useT } from "../../i18n/online.js";

const blankQuestion = () => ({ question: "", options: ["", ""], answer: 0 });

const DOCUMENT_TYPES = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx";
const VIDEO_TYPES = "video/mp4,video/webm,.mp4,.webm";

// Uploads one file for the course, reporting progress. Videos are saved in the site's public videos folder
// (front-end/public/videos/online) and need no approval; materials stay private on the server.
const uploadFile = (courseId, file, onProgress, video) => {
    const form = new FormData();
    form.append(video ? "video" : "file", file);
    return uploadWithProgress(`/api/online/lessons/${video ? "upload-video" : "upload"}?course=${courseId}`, form, onProgress);
};

// A file picker button that uploads straight away
const UploadButton = ({ courseId, accept, label, onUploaded, onError, video = false }) => {
    const input = useRef(null);
    const [progress, setProgress] = useState(null);
    const pick = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        setProgress(0);
        const res = await uploadFile(courseId, file, setProgress, video);
        setProgress(null);
        if (res.success) onUploaded(res.data);
        else onError(res.message);
    };
    return (
        <span className="inline-flex items-center gap-2">
            <input ref={input} type="file" accept={accept} onChange={pick} className="hidden" aria-label={label} />
            <button type="button" disabled={progress !== null} onClick={() => input.current?.click()} className={smallButton}>
                {progress !== null ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> {progress}%</> : <><Upload className="h-3.5 w-3.5" /> {label}</>}
            </button>
            {progress !== null && <span className="inline-block h-1.5 w-20 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"><span className="block h-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} /></span>}
        </span>
    );
};

const lessonForm = (lesson) => ({
    title: lesson?.title || "",
    description: lesson?.description || "",
    // a lesson saved before videos had to be uploaded may still have a YouTube / Vimeo link: it stays until replaced
    oldLink: lesson?.video?.id ? lesson.video : null,
    videoFile: lesson?.videoFile?.filename ? lesson.videoFile : null,
    durationMinutes: lesson?.durationMinutes ?? "",
    resources: lesson?.resources?.length ? lesson.resources : [],
    quiz: lesson?.quiz?.length ? lesson.quiz : [],
    assignment: { instructions: lesson?.assignment?.instructions || "", dueDate: lesson?.assignment?.dueDate ? lesson.assignment.dueDate.slice(0, 10) : "" },
    visible: lesson ? lesson.visible : true
});

const Section = ({ Icon, title, hint, children, action }) => (
    <section className="rounded-2xl border border-gray-200 p-4 dark:border-gray-800">
        <div className="mb-3 flex items-start justify-between gap-3">
            <span className="flex items-start gap-2">
                <span className="rounded-lg bg-blue-50 p-1.5 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"><Icon className="h-4 w-4" /></span>
                <span>
                    <span className="block text-sm font-bold text-gray-900 dark:text-white">{title}</span>
                    {hint && <span className="block text-xs text-gray-500 dark:text-gray-400">{hint}</span>}
                </span>
            </span>
            {action}
        </div>
        {children}
    </section>
);

const smallButton = "inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800";

// Add or edit a lesson: uploaded video, materials, quiz and assignment
const LessonEditor = ({ lesson, courseId, courseTitle, onSave, onClose }) => {
    const t = useT();
    const [form, setForm] = useState(() => lessonForm(lesson));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const set = (patch) => setForm((f) => ({ ...f, ...patch }));
    const setQuestion = (i, patch) => set({ quiz: form.quiz.map((q, j) => (j === i ? { ...q, ...patch } : q)) });

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const { oldLink, ...rest } = form;
        const message = await onSave({ ...rest, keepVideoLink: Boolean(oldLink && !form.videoFile), durationMinutes: form.durationMinutes === "" ? null : Number(form.durationMinutes), assignment: { ...form.assignment, dueDate: form.assignment.dueDate || null } });
        setBusy(false);
        if (message) setError(message);
    };

    return (
        <Modal title={lesson ? t("Edit lesson") : t("New lesson · {{courseTitle}}", { courseTitle })} onClose={onClose} wide>
            <form onSubmit={submit} className="space-y-5">
                <FormField label={t("Lesson title")}><input required minLength={3} maxLength={120} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder={t("e.g. Week 1 · Introduction to HTML")} className={inputClass} autoFocus /></FormField>
                <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
                    <FormField label={t("What students will learn (optional)")}><textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} className={inputClass} /></FormField>
                    <FormField label={t("Duration")} hint={t("Minutes (optional)")}>
                        <span className="relative block">
                            <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input type="number" min={1} max={600} value={form.durationMinutes} onChange={(e) => set({ durationMinutes: e.target.value })} placeholder="45" className={`${inputClass} w-32 pl-9`} />
                        </span>
                    </FormField>
                </div>

                <Section Icon={Video} title={t("Video")} hint={t("Upload the lesson video from your computer: MP4 or WebM. It is shown to the course's students as soon as the lesson is visible.")}
                    action={courseId && <UploadButton video courseId={courseId} accept={VIDEO_TYPES} label={form.videoFile || form.oldLink ? t("Replace video") : t("Upload video")} onUploaded={(file) => set({ videoFile: file, oldLink: null })} onError={setError} />}>
                    {form.videoFile ? (
                        <div className="max-w-md">
                            <VideoEmbed file={form.videoFile} title={form.title} />
                            <p className="mt-1.5 flex items-center justify-between gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                                <span className="inline-flex min-w-0 items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0" /> <span className="truncate">{form.videoFile.originalName} · {fileSize(form.videoFile.size)}</span></span>
                                <button type="button" onClick={() => set({ videoFile: null })} className="font-semibold text-red-600 hover:underline">{t("Remove")}</button>
                            </p>
                        </div>
                    ) : form.oldLink ? (
                        <div className="max-w-md">
                            <VideoEmbed video={form.oldLink} title={form.title} />
                            <p className="mt-1.5 flex items-start justify-between gap-2 text-xs text-amber-700 dark:text-amber-300">
                                <span className="inline-flex items-start gap-1"><AlertTriangle className="mt-px h-3.5 w-3.5 flex-shrink-0" /> {t("This lesson still uses an old video link. Upload the video to replace it.")}</span>
                                <button type="button" onClick={() => set({ oldLink: null })} className="flex-shrink-0 font-semibold text-red-600 hover:underline">{t("Remove")}</button>
                            </p>
                        </div>
                    ) : (
                        <p className="rounded-xl border border-dashed border-gray-300 px-4 py-6 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">{t("No video yet. Press Upload video to choose the file.")}</p>
                    )}
                </Section>

                <Section Icon={FileText} title={t("Materials")} hint={t("Upload PDF, Word, PowerPoint or Excel files (up to 25 MB), or add links (Google Drive, Dropbox…)")}
                    action={form.resources.length < 10 && (
                        <span className="flex flex-wrap justify-end gap-1.5">
                            {courseId && <UploadButton courseId={courseId} accept={DOCUMENT_TYPES} label={t("Upload file")} onUploaded={(file) => set({ resources: [...form.resources, { label: file.originalName.replace(/\.[^.]+$/, "").slice(0, 80), file }] })} onError={setError} />}
                            <button type="button" onClick={() => set({ resources: [...form.resources, { label: "", url: "" }] })} className={smallButton}><Link2 className="h-3.5 w-3.5" /> {t("Add link")}</button>
                        </span>
                    )}>
                    {!form.resources.length ? <p className="text-xs text-gray-400">{t("No materials.")}</p> : (
                        <ul className="space-y-2">
                            {form.resources.map((r, i) => (
                                <li key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
                                    <input value={r.label} onChange={(e) => set({ resources: form.resources.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} placeholder={t("Name, e.g. Slides")} aria-label={t("Material {{v0}} name", { v0: i + 1 })} className={inputClass} />
                                    {r.file ? (
                                        <span className="flex min-w-0 items-center gap-2 rounded-xl bg-gray-50 px-3.5 py-2.5 text-sm text-gray-700 dark:bg-gray-800/60 dark:text-gray-300">
                                            <FileText className="h-4 w-4 flex-shrink-0 text-blue-600" /> <span className="truncate">{r.file.originalName}</span> <span className="ml-auto flex-shrink-0 text-xs text-gray-400">{fileSize(r.file.size)}</span>
                                        </span>
                                    ) : <input type="url" value={r.url} onChange={(e) => set({ resources: form.resources.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} placeholder={t("https://…")} aria-label={t("Material {{v0}} link", { v0: i + 1 })} className={inputClass} />}
                                    <button type="button" onClick={() => set({ resources: form.resources.filter((_, j) => j !== i) })} aria-label={t("Remove material")} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
                                </li>
                            ))}
                        </ul>
                    )}
                </Section>

                <Section Icon={ListChecks} title={t("Quiz")} hint={t("Multiple-choice questions, marked automatically. Choose the correct answer with the circle.")}
                    action={form.quiz.length < 20 && <button type="button" onClick={() => set({ quiz: [...form.quiz, blankQuestion()] })} className={smallButton}><Plus className="h-3.5 w-3.5" /> {t("Question")}</button>}>
                    {!form.quiz.length ? <p className="text-xs text-gray-400">{t("No quiz.")}</p> : (
                        <ol className="space-y-4">
                            {form.quiz.map((q, i) => (
                                <li key={i} className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/50">
                                    <div className="flex gap-2">
                                        <span className="mt-2.5 text-sm font-bold text-gray-500">{i + 1}.</span>
                                        <input value={q.question} onChange={(e) => setQuestion(i, { question: e.target.value })} placeholder={t("Question")} aria-label={t("Question {{v0}}", { v0: i + 1 })} className={inputClass} />
                                        <button type="button" onClick={() => set({ quiz: form.quiz.filter((_, j) => j !== i) })} aria-label={t("Remove question {{v0}}", { v0: i + 1 })} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
                                    </div>
                                    <ul className="mt-2 space-y-1.5 pl-6">
                                        {q.options.map((o, k) => (
                                            <li key={k} className="flex items-center gap-2">
                                                <input type="radio" name={`answer-${i}`} checked={q.answer === k} onChange={() => setQuestion(i, { answer: k })} aria-label={t("Answer {{v0}} is correct", { v0: k + 1 })} className="h-4 w-4 accent-emerald-600" />
                                                <input value={o} onChange={(e) => setQuestion(i, { options: q.options.map((x, m) => (m === k ? e.target.value : x)) })} placeholder={t("Answer {{v0}}", { v0: k + 1 })} aria-label={t("Question {{v0}} answer {{v1}}", { v0: i + 1, v1: k + 1 })}
                                                    className={`${inputClass} py-2 ${q.answer === k ? "border-emerald-400 dark:border-emerald-700" : ""}`} />
                                                {q.options.length > 2 && (
                                                    <button type="button" aria-label={t("Remove answer")} onClick={() => setQuestion(i, { options: q.options.filter((_, m) => m !== k), answer: q.answer === k ? 0 : q.answer > k ? q.answer - 1 : q.answer })} className="rounded-lg p-1.5 text-gray-400 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                    {q.options.length < 6 && <button type="button" onClick={() => setQuestion(i, { options: [...q.options, ""] })} className="ml-6 mt-2 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("+ Add answer")}</button>}
                                </li>
                            ))}
                        </ol>
                    )}
                </Section>

                <Section Icon={FileText} title={t("Assignment")} hint={t("Optional. Students answer in writing or send a link to their work; you grade it out of 100.")}>
                    <textarea rows={3} value={form.assignment.instructions} onChange={(e) => set({ assignment: { ...form.assignment, instructions: e.target.value } })} placeholder={t("Instructions for the assignment")} aria-label={t("Assignment instructions")} className={inputClass} />
                    {form.assignment.instructions && (
                        <label className="mt-2 flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">{t("Due date")} <input type="date" value={form.assignment.dueDate} onChange={(e) => set({ assignment: { ...form.assignment, dueDate: e.target.value } })} className={`${inputClass} w-auto py-2`} />
                        </label>
                    )}
                </Section>

                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/50">
                    <span>
                        <span className="block text-sm font-bold text-gray-900 dark:text-white">{t("Visible to students")}</span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400">{t("Hidden lessons stay in your list but students cannot see them.")}</span>
                    </span>
                    <input type="checkbox" checked={form.visible} onChange={(e) => set({ visible: e.target.checked })} className="peer sr-only" />
                    <span className="relative h-6 w-11 flex-shrink-0 rounded-full bg-gray-300 transition after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-emerald-500 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 dark:bg-gray-700" />
                </label>

                {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {lesson ? t("Save lesson") : t("Add lesson")}</button>
                </div>
            </form>
        </Modal>
    );
};

export default LessonEditor;
