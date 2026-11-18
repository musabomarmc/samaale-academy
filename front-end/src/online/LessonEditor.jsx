import { useRef, useState } from "react";
import { AlertTriangle, AppWindow, CheckCircle2, Clock, FileText, Link2, Loader2, Radio, Upload, Video, BookOpen } from "lucide-react";
import { FormField, inputClass } from "./onlineKit.jsx";
import { Modal, VideoEmbed, durationText, fileSize, primaryButton, secondaryButton, uploadWithProgress, modalActions } from "./teachingKit.jsx";
import { useT } from "../i18n/online.js";
import { parseVideoLink } from "../utils/videoLink.js";
import { useApi } from "../context/api.context.jsx";
import { videoAccess } from "../utils/roles.js";
import VideoLocked from "../components/VideoLocked.jsx";
import { lessonForm, lessonPayload } from "./lessonForm.js";
import { LessonLiveSection, liveFormOf, livePayload } from "./LessonLive.jsx";
import { MaterialUploadButtons, MaterialsEditorList, canUploadPrograms, materialFromUpload } from "./LessonMaterials.jsx";

const VIDEO_TYPES = "video/mp4,video/webm,.mp4,.webm";

// Uploads one file for the course, reporting progress. Videos need no approval; videos and materials stay private on the server.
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

// Add or edit a lesson: title, video and materials. Quizzes and assignments are separate activities of the course
// (online/assess/); a quiz or assignment saved on an older lesson is sent back unchanged from here.
// onSave(values) saves the lesson and returns the server's answer; onDone(message, ok) closes the window afterwards
const LessonEditor = ({ lesson, courseId, courseTitle, onSave, onDone, onClose }) => {
    const t = useT();
    const { user, OnlineRequest } = useApi();
    const access = videoAccess(user);
    const [form, setForm] = useState(() => lessonForm(lesson));
    // the live class: what is saved, and the form
    const [savedLive, setSavedLive] = useState(lesson?.live || null);
    const [live, setLive] = useState(() => liveFormOf(lesson?.live || null));
    // a new lesson that was saved while its live class was not: saving again updates it, never adds a second one
    const [createdId, setCreatedId] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const set = (patch) => setForm((f) => ({ ...f, ...patch }));
    // The duration is kept as total minutes; the form shows it as hours + minutes
    const total = Number(form.durationMinutes) || 0;
    const hours = form.durationMinutes === "" ? "" : String(Math.floor(total / 60) || "");
    const minutes = form.durationMinutes === "" ? "" : String(total % 60 || "");
    const setDuration = (h, m) => {
        const sum = (Math.max(0, Number(h) || 0)) * 60 + Math.max(0, Math.min(59, Number(m) || 0));
        set({ durationMinutes: h === "" && m === "" ? "" : sum ? Math.min(600, sum) : "" });
    };

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        if (form.videoLink.trim() && !parseVideoLink(form.videoLink)) {
            setBusy(false);
            return setError(t("Paste a YouTube, Vimeo or Google Drive link, or a direct link to an MP4 / WebM file"));
        }
        // 1. the lesson itself
        const res = await onSave(lessonPayload(form), lesson?._id || createdId);
        if (!res.success) {
            setBusy(false);
            return setError(res.message);
        }
        // 2. its live class: scheduled / changed, or removed
        const lessonId = lesson?._id || createdId || res.data?._id;
        if (!lesson && !createdId) setCreatedId(lessonId);
        const before = JSON.stringify(liveFormOf(savedLive));
        let text = res.message, ok = true;
        if (live.on && JSON.stringify(live) !== before) {
            const r = await OnlineRequest(`/lessons/${lessonId}/live`, { method: "PUT", body: livePayload(live) });
            if (!r.success) {
                setBusy(false);
                // the lesson is saved: keep the window open on the saved lesson to fix the live class
                return setError(t("The lesson was saved, but not the live class: {{reason}}", { reason: r.message }));
            }
            text = `${text} · ${r.message}`;
        } else if (!live.on && savedLive) {
            const r = await OnlineRequest(`/lessons/${lessonId}/live`, { method: "DELETE" });
            text = `${text} · ${r.message}`;
            ok = r.success;
        }
        setBusy(false);
        onDone(text, ok);
    };

    return (
        <Modal title={lesson ? t("Edit lesson") : t("New lesson · {{courseTitle}}", { courseTitle })} Icon={BookOpen} onClose={onClose} wide>
            <form onSubmit={submit} className="space-y-5">
                <FormField label={t("Lesson title")}><input required minLength={3} maxLength={120} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder={t("e.g. Week 1 · Introduction to HTML")} className={inputClass} autoFocus /></FormField>
                <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
                    <FormField label={t("What students will learn (optional)")}><textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} className={inputClass} /></FormField>
                    {/* Hours and minutes; saved as total minutes (up to 10 hours) */}
                    <FormField label={t("Duration (optional)")} hint={total > 0 ? `= ${durationText(total)}` : t("Hours and minutes")}>
                        <span className="flex items-center gap-2">
                            <Clock className="h-4 w-4 flex-shrink-0 text-gray-400" />
                            <span className="relative block">
                                <input type="number" min={0} max={10} value={hours} onChange={(e) => setDuration(e.target.value, minutes)} placeholder="1" aria-label={t("Hours")} className={`${inputClass} w-20 pr-7`} />
                                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">{t("h")}</span>
                            </span>
                            <span className="relative block">
                                <input type="number" min={0} max={59} value={minutes} onChange={(e) => setDuration(hours, e.target.value)} placeholder="30" aria-label={t("Minutes")} className={`${inputClass} w-24 pr-10`} />
                                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">{t("min")}</span>
                            </span>
                        </span>
                    </FormField>
                </div>

                <Section Icon={Video} title={t("Video")} hint={t("Upload a video, paste a link, or both. When there are both, students see the uploaded video and the link is the backup.")}>
                    <div className="grid gap-4 md:grid-cols-2">
                        {/* the upload (plays first) */}
                        <div className={`rounded-xl border p-3 ${form.videoFile ? "border-emerald-300 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20" : "border-gray-200 dark:border-gray-700"}`}>
                            <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-200"><Upload className="h-4 w-4 text-emerald-600" /> {t("Uploaded video")}</span>
                                {form.videoFile && form.videoLink.trim() && <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">{t("Plays first")}</span>}
                            </div>
                            {form.videoFile ? (
                                <>
                                    <VideoEmbed file={form.videoFile} title={form.title} />
                                    <p className="mt-1.5 flex items-center justify-between gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                                        <span className="inline-flex min-w-0 items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0" /> <span className="truncate">{form.videoFile.originalName} · {fileSize(form.videoFile.size)}</span></span>
                                        <button type="button" onClick={() => set({ videoFile: null })} className="font-semibold text-red-600 hover:underline">{t("Remove")}</button>
                                    </p>
                                </>
                            ) : <p className="rounded-lg border border-dashed border-gray-300 px-3 py-5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">{t("MP4 or WebM from your computer")}</p>}
                            {!access.upload && <VideoLocked>{t("An admin has turned off video uploads for your account.")}</VideoLocked>}
                            {courseId && access.upload && <div className="mt-2"><UploadButton video courseId={courseId} accept={VIDEO_TYPES} label={form.videoFile ? t("Replace video") : t("Upload video")} onUploaded={(file) => set({ videoFile: file })} onError={setError} /></div>}
                        </div>
                        {/* the link */}
                        <div className={`rounded-xl border p-3 ${parseVideoLink(form.videoLink) && !form.videoFile ? "border-blue-300 bg-blue-50/40 dark:border-blue-900 dark:bg-blue-950/20" : "border-gray-200 dark:border-gray-700"}`}>
                            <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-200"><Link2 className="h-4 w-4 text-blue-600" /> {t("Video link")}</span>
                                {form.videoFile && parseVideoLink(form.videoLink) && <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-600 dark:bg-gray-700 dark:text-gray-300">{t("Backup")}</span>}
                            </div>
                            <input type="url" value={form.videoLink} onChange={(e) => set({ videoLink: e.target.value })} placeholder="https://youtu.be/…" className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-60`} aria-label={t("Video link")} disabled={!access.link} />
                            {form.videoLink.trim() && !parseVideoLink(form.videoLink)
                                ? <p className="mt-1.5 flex items-start gap-1 text-xs text-amber-700 dark:text-amber-300"><AlertTriangle className="mt-px h-3.5 w-3.5 flex-shrink-0" /> {t("Paste a YouTube, Vimeo or Google Drive link, or a direct link to an MP4 / WebM file")}</p>
                                : parseVideoLink(form.videoLink)
                                    ? <div className="mt-2"><VideoEmbed video={parseVideoLink(form.videoLink)} title={form.title} /></div>
                                    : access.link && <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{t("YouTube, Vimeo, Google Drive or a direct MP4 / WebM link")}</p>}
                            {!access.link && (
                                <VideoLocked>
                                    {t("An admin has turned off video links for your account.")}
                                    {form.videoLink && <> <button type="button" onClick={() => set({ videoLink: "" })} className="font-semibold text-red-600 hover:underline">{t("Remove link")}</button></>}
                                </VideoLocked>
                            )}
                        </div>
                    </div>
                </Section>

                <Section Icon={FileText} title={t("Materials")} hint={canUploadPrograms(user)
                    ? t("Upload files up to 4 GB, a whole folder (sent as one ZIP) or a program installer, or add links.")
                    : t("Upload files up to 4 GB or a whole folder (sent as one ZIP), or add links. Add programs like Photoshop with their official download link.")}
                    action={form.resources.length < 20 && (
                        <span className="flex flex-wrap justify-end gap-1.5">
                            {courseId && <MaterialUploadButtons uploadUrl={`/api/online/lessons/upload?course=${courseId}`} buttonClass={smallButton} onError={setError}
                                onUploaded={(file) => setForm((f) => ({ ...f, resources: [...f.resources, materialFromUpload(file)] }))} />}
                            <button type="button" onClick={() => set({ resources: [...form.resources, { label: "", url: "" }] })} className={smallButton}><Link2 className="h-3.5 w-3.5" /> {t("Add link")}</button>
                            <button type="button" onClick={() => set({ resources: [...form.resources, { label: "", url: "", kind: "software", platform: "any", note: "" }] })} className={smallButton}><AppWindow className="h-3.5 w-3.5" /> {t("Program link")}</button>
                        </span>
                    )}>
                    {!form.resources.length ? <p className="text-xs text-gray-400">{t("No materials.")}</p> : <MaterialsEditorList resources={form.resources} onChange={(resources) => set({ resources })} />}
                </Section>

                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/50">
                    <span>
                        <span className="block text-sm font-bold text-gray-900 dark:text-white">{t("Visible to students")}</span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400">{t("Hidden lessons stay in your list but students cannot see them.")}</span>
                    </span>
                    <input type="checkbox" checked={form.visible} onChange={(e) => set({ visible: e.target.checked })} className="peer sr-only" />
                    <span className="relative h-6 w-11 flex-shrink-0 rounded-full bg-gray-300 transition after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-emerald-500 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 dark:bg-gray-700" />
                </label>

                <Section Icon={Radio} title={t("Live class")} hint={t("Optional. A live class of this lesson: students see a countdown in the lesson and join from there.")}>
                    <LessonLiveSection value={live} onChange={setLive} saved={savedLive} lessonId={lesson?._id || createdId}
                        onSaved={(saved) => { setSavedLive(saved); setLive((l) => ({ ...l, ...liveFormOf(saved), on: true })); }} onError={setError} />
                </Section>

                {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {lesson ? t("Save lesson") : t("Add lesson")}</button>
                </div>
            </form>
        </Modal>
    );
};

export default LessonEditor;
