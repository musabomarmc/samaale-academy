import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, Clock, Eye, EyeOff, Film, Layers, Loader2, Plus, Save, Send, ShieldCheck, Trash2, Upload, XCircle
} from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import CourseImageField from "../../components/online/CourseImageField.jsx";
import { Page, Panel } from "../dashboard/DashboardKit.jsx";
import { Badge, FormField, inputClass } from "../online/onlineKit.jsx";
import { Notice, PageHeading, fileSize, primaryButton, secondaryButton, uploadWithProgress } from "../online/teachingKit.jsx";
import { CATEGORIES, loadCustomCourses } from "../Courses/courses.js";
import { COLORS, LEVELS, STATUS } from "./offlineKit.jsx";
import { useT } from "../../i18n/online.js";

const VIDEO_TYPES = "video/mp4,video/webm,.mp4,.webm";
const smallButton = "inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800";
const iconButton = "rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-30 dark:hover:bg-gray-800 dark:hover:text-gray-200";
let uid = 0;
const key = () => `k${++uid}`;

const blankLesson = () => ({ key: key(), title: "", durationMinutes: "", notes: "" });
const blankSection = () => ({ key: key(), title: "", lessons: [blankLesson()] });
const formFrom = (c) => ({
    title: c?.title || "", summary: c?.summary || "", description: c?.description || "",
    category: c?.category || "programming", level: c?.level || "Beginner", color: c?.color || "blue",
    instructor: c?.instructor || "", price: c?.price ?? 5, coverImage: c?.coverImageUrl || "",
    sections: c?.sections?.length
        ? c.sections.map((s) => ({ key: key(), id: s.id, title: s.title, lessons: s.lessons.map((l) => ({ key: key(), id: l.id, title: l.title, durationMinutes: l.durationMinutes ?? "", notes: l.notes || "" })) }))
        : [blankSection()]
});
// what is sent to the server (React keys left out)
const payload = (form) => ({
    ...form, price: Number(form.price),
    sections: form.sections.map((s) => ({ id: s.id, title: s.title, lessons: s.lessons.map((l) => ({ id: l.id, title: l.title, durationMinutes: l.durationMinutes === "" ? null : Number(l.durationMinutes), notes: l.notes })) }))
});
const move = (list, index, by) => {
    const next = [...list];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    return next;
};

// The video of one saved lesson: its state and an upload button (a teacher's video waits for an admin)
const LessonVideo = ({ course, lesson, videos, admin, onUploaded }) => {
    const t = useT();
    const input = useRef(null);
    const [progress, setProgress] = useState(null);
    const mine = videos.filter((v) => v.lessonId === lesson.id);
    const approved = mine.find((v) => v.status === "approved");
    const pending = mine.find((v) => v.status === "pending");
    const pick = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        setProgress(0);
        const form = new FormData();
        form.append("course", course);
        form.append("lessonId", lesson.id);
        form.append("lessonTitle", lesson.title);
        form.append("video", file);
        const res = await uploadWithProgress("/api/course-videos/upload", form, setProgress);
        setProgress(null);
        onUploaded(res);
    };
    return (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 px-3 py-2 dark:bg-gray-800/50">
            <Film className="h-4 w-4 text-gray-400" />
            {approved ? <Badge tone="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"><CheckCircle2 className="mr-1 h-3 w-3" /> {t("Approved video")} · {fileSize(approved.file.size)}</Badge>
                : <span className="text-xs text-gray-500 dark:text-gray-400">{t("No video yet")}</span>}
            {pending && <Badge tone="bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"><Clock className="mr-1 h-3 w-3" /> {t("Waiting for approval")}</Badge>}
            <span className="ml-auto inline-flex items-center gap-2">
                <input ref={input} type="file" accept={VIDEO_TYPES} onChange={pick} className="hidden" aria-label={`${t("Upload video")}: ${lesson.title}`} />
                <button type="button" disabled={progress !== null} onClick={() => input.current?.click()} className={smallButton}>
                    {progress !== null ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> {progress}%</> : <><Upload className="h-3.5 w-3.5" /> {approved || pending ? t("Replace video") : admin ? t("Upload video") : t("Upload for approval")}</>}
                </button>
                {progress !== null && <span className="inline-block h-1.5 w-16 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"><span className="block h-full bg-blue-600" style={{ width: `${progress}%` }} /></span>}
            </span>
        </div>
    );
};

// Offline → Create a new course / edit a course: details, cover picture, sections and lessons (with their videos)
const OfflineCourseEditor = () => {
    const t = useT();
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, OfflineRequest, CourseVideosRequest } = useApi();
    const admin = user?.role === "admin";
    const [course, setCourse] = useState(id ? null : {});      // the saved course ({} for a new one)
    const [form, setForm] = useState(() => formFrom(null));
    const [saved, setSaved] = useState(() => JSON.stringify(payload(formFrom(null))));
    const [videos, setVideos] = useState([]);
    const [busy, setBusy] = useState("");
    const [message, setMessage] = useState(null);
    const [reviewNote, setReviewNote] = useState("");
    const [videoRound, setVideoRound] = useState(0);

    const adopt = (c) => {
        setCourse(c);
        const next = formFrom(c);
        setForm(next);
        setSaved(JSON.stringify(payload(next)));
    };

    useEffect(() => {
        if (!id) return;
        let cancelled = false;
        OfflineRequest(`/manage/courses/${id}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) adopt(res.data);
            else setCourse({ missing: true });
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    useEffect(() => {
        if (!course?.slug) return;
        let cancelled = false;
        CourseVideosRequest(`/manage?course=${course.slug}`, { method: "GET" }).then((res) => !cancelled && setVideos(res.data || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [course?.slug, videoRound]);

    if (!course) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    if (course.missing) return <Page><Notice message={{ ok: false, text: t("Course not found") }} /><Link to="/offline/courses" className={secondaryButton}>{t("Back to courses")}</Link></Page>;

    const isNew = !course._id;
    const canEdit = isNew || course.canEdit;
    const dirty = JSON.stringify(payload(form)) !== saved;
    const savedLessonIds = new Set((course.sections || []).flatMap((s) => s.lessons.map((l) => l.id)));
    const lessonTotal = form.sections.reduce((n, s) => n + s.lessons.length, 0);

    const set = (patch) => setForm((f) => ({ ...f, ...patch }));
    const setSection = (si, patch) => set({ sections: form.sections.map((s, i) => (i === si ? { ...s, ...patch } : s)) });
    const setLesson = (si, li, patch) => setSection(si, { lessons: form.sections[si].lessons.map((l, i) => (i === li ? { ...l, ...patch } : l)) });

    // Saves the form; resolves to the saved course or null
    const save = async () => {
        setBusy("save");
        const res = isNew
            ? await OfflineRequest("/manage/courses", { body: payload(form) })
            : await OfflineRequest(`/manage/courses/${course._id}`, { method: "PUT", body: payload(form) });
        setBusy("");
        setMessage({ ok: res.success, text: res.message });
        if (!res.success) return null;
        if (isNew) {
            navigate(`/offline/courses/${res.data._id}`, { replace: true });
            return res.data;
        }
        adopt({ ...res.data, canEdit: course.canEdit });
        if (res.data.status === "published") loadCustomCourses();
        return res.data;
    };

    const act = async (name, request, after) => {
        if (dirty && canEdit && !(await save())) return;
        setBusy(name);
        const res = await request();
        setBusy("");
        setMessage({ ok: res.success, text: res.message });
        if (res.success) {
            after?.();
            const fresh = await OfflineRequest(`/manage/courses/${course._id}`, { method: "GET" });
            if (fresh.success) adopt(fresh.data);
            loadCustomCourses();
        }
    };
    const submit = () => act("submit", () => OfflineRequest(`/manage/courses/${course._id}/submit`, { method: "POST" }));
    const publish = (published) => act("publish", () => OfflineRequest(`/manage/courses/${course._id}/publish`, { method: "PATCH", body: { published } }));
    const review = (decision) => act(decision, () => OfflineRequest(`/manage/courses/${course._id}/review`, { method: "PATCH", body: { decision, note: reviewNote } }), () => setReviewNote(""));
    const remove = async () => {
        if (!window.confirm(t("Delete this course? This cannot be undone."))) return;
        setBusy("delete");
        const res = await OfflineRequest(`/manage/courses/${course._id}`, { method: "DELETE" });
        setBusy("");
        if (res.success) {
            loadCustomCourses();
            navigate("/offline/courses");
        } else setMessage({ ok: false, text: res.message });
    };
    const videoUploaded = (res) => {
        setMessage({ ok: res.success, text: res.message });
        if (res.success) setVideoRound((n) => n + 1);
    };

    const status = STATUS[course.status];
    const spin = (name, Icon) => (busy === name ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />);

    return (
        <Page>
            <PageHeading eyebrow={t("Self-paced courses")} title={isNew ? t("Create a new course") : course.title}
                text={isNew ? t("Give the course a title and its lessons. You can upload the videos once the course is saved.") : null}>
                {status && <Badge tone={status.tone}>{status.label}</Badge>}
                {!isNew && <Link to={`/learn/${course.slug}`} className={secondaryButton}><Eye className="h-4 w-4" /> {t("Preview")}</Link>}
                {!isNew && <Link to={`/offline/videos?course=${course.slug}`} className={secondaryButton}><Upload className="h-4 w-4" /> {t("Upload videos")}</Link>}
            </PageHeading>
            <Notice message={message} />

            {/* the admin asked for changes */}
            {!isNew && course.status === "draft" && course.review?.note && (
                <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
                    <span><strong className="block">{t("Changes requested by an admin")}</strong>{course.review.note}</span>
                </div>
            )}
            {!canEdit && (
                <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200">
                    <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0" />
                    <span>{t("This course is published, so only an admin can change it. You can still add videos with Upload videos.")}</span>
                </div>
            )}

            {/* an admin reviews a teacher's course */}
            {admin && course.status === "pending" && (
                <Panel title={t("Review this course")}>
                    <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">{t("Sent by {{name}}. Check the lessons (Preview), then publish it or ask for changes.", { name: course.createdBy?.fullName || "" })}</p>
                    <textarea rows={2} value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} placeholder={t("A note for the teacher (needed when asking for changes)")} className={inputClass} />
                    <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" disabled={Boolean(busy)} onClick={() => review("publish")} className={primaryButton}>{spin("publish", CheckCircle2)} {t("Approve and publish")}</button>
                        <button type="button" disabled={Boolean(busy) || reviewNote.trim().length < 3} onClick={() => review("changes")} className={secondaryButton}>{spin("changes", XCircle)} {t("Ask for changes")}</button>
                    </div>
                </Panel>
            )}

            <fieldset disabled={!canEdit} className="space-y-6">
                <Panel title={t("Course details")}>
                    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
                        <div className="space-y-4">
                            <FormField label={t("Course title")}><input value={form.title} onChange={(e) => set({ title: e.target.value })} maxLength={100} placeholder={t("e.g. Python for beginners")} className={inputClass} /></FormField>
                            <FormField label={t("Short summary")} hint={t("One or two sentences shown on the course card")}><textarea rows={2} maxLength={300} value={form.summary} onChange={(e) => set({ summary: e.target.value })} className={inputClass} /></FormField>
                            <FormField label={t("Description (optional)")}><textarea rows={3} maxLength={3000} value={form.description} onChange={(e) => set({ description: e.target.value })} className={inputClass} /></FormField>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <FormField label={t("Category")}>
                                    <select value={form.category} onChange={(e) => set({ category: e.target.value })} className={inputClass}>
                                        {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                                    </select>
                                </FormField>
                                <FormField label={t("Level")}>
                                    <select value={form.level} onChange={(e) => set({ level: e.target.value })} className={inputClass}>
                                        {LEVELS.map((l) => <option key={l} value={l}>{t(l)}</option>)}
                                    </select>
                                </FormField>
                                <FormField label={t("Instructor")} hint={t("Shown to learners (your name if empty)")}><input value={form.instructor} maxLength={80} onChange={(e) => set({ instructor: e.target.value })} className={inputClass} /></FormField>
                                <FormField label={t("Price (USD)")} hint={t("To buy this course on its own; plans include it")}>
                                    <input type="number" min={0} max={1000} step={0.5} value={form.price} onChange={(e) => set({ price: e.target.value })} className={inputClass} />
                                </FormField>
                            </div>
                            <FormField label={t("Colour")}>
                                <span className="flex flex-wrap gap-2">
                                    {Object.entries(COLORS).map(([name, gradient]) => (
                                        <button key={name} type="button" onClick={() => set({ color: name })} aria-label={name} aria-pressed={form.color === name}
                                            className={`h-9 w-9 rounded-full bg-gradient-to-br ${gradient} ring-offset-2 transition dark:ring-offset-gray-900 ${form.color === name ? "ring-2 ring-blue-600 dark:ring-sky-400" : "hover:scale-110"}`} />
                                    ))}
                                </span>
                            </FormField>
                        </div>
                        <div>
                            <CourseImageField kind="cover" value={form.coverImage} onChange={(v) => set({ coverImage: v })} disabled={!canEdit} program="offline" />
                        </div>
                    </div>
                </Panel>

                <Panel title={t("Sections and lessons")} action={<span className="text-xs text-gray-500 dark:text-gray-400">{t("{{n}} lessons", { n: lessonTotal })}</span>}>
                    <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">{t("Notes: write paragraphs; start a line with ## for a heading or - for a list; put code between lines of ```.")}</p>
                    <div className="space-y-5">
                        {form.sections.map((section, si) => (
                            <div key={section.key} className="rounded-2xl border border-gray-200 dark:border-gray-800">
                                <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/70 px-4 py-3 dark:border-gray-800 dark:bg-gray-800/40">
                                    <Layers className="h-4 w-4 flex-shrink-0 text-violet-500" />
                                    <span className="flex-shrink-0 text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-300">{t("Section {{n}}", { n: si + 1 })}</span>
                                    <input value={section.title} onChange={(e) => setSection(si, { title: e.target.value })} maxLength={120} placeholder={t("Section title, e.g. Getting started")} aria-label={t("Section {{n}} title", { n: si + 1 })} className={`${inputClass} py-1.5`} />
                                    <button type="button" className={iconButton} disabled={si === 0} onClick={() => set({ sections: move(form.sections, si, -1) })} aria-label={t("Move up")}><ArrowUp className="h-4 w-4" /></button>
                                    <button type="button" className={iconButton} disabled={si === form.sections.length - 1} onClick={() => set({ sections: move(form.sections, si, 1) })} aria-label={t("Move down")}><ArrowDown className="h-4 w-4" /></button>
                                    <button type="button" className={iconButton} onClick={() => set({ sections: form.sections.filter((_, i) => i !== si) })} aria-label={t("Remove section")}><Trash2 className="h-4 w-4" /></button>
                                </div>
                                <ol className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {section.lessons.map((lesson, li) => (
                                        <li key={lesson.key} className="space-y-3 px-4 py-4">
                                            <div className="flex items-start gap-2">
                                                <span className="mt-2 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">{li + 1}</span>
                                                <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_120px]">
                                                    <input value={lesson.title} onChange={(e) => setLesson(si, li, { title: e.target.value })} maxLength={140} placeholder={t("Lesson title")} aria-label={t("Section {{s}}, lesson {{n}} title", { s: si + 1, n: li + 1 })} className={inputClass} />
                                                    <input type="number" min={1} max={600} value={lesson.durationMinutes} onChange={(e) => setLesson(si, li, { durationMinutes: e.target.value })} placeholder={t("Minutes")} aria-label={t("Duration in minutes")} className={inputClass} />
                                                </div>
                                                <button type="button" className={`${iconButton} mt-1.5`} disabled={li === 0} onClick={() => setSection(si, { lessons: move(section.lessons, li, -1) })} aria-label={t("Move up")}><ArrowUp className="h-4 w-4" /></button>
                                                <button type="button" className={`${iconButton} mt-1.5`} disabled={li === section.lessons.length - 1} onClick={() => setSection(si, { lessons: move(section.lessons, li, 1) })} aria-label={t("Move down")}><ArrowDown className="h-4 w-4" /></button>
                                                <button type="button" className={`${iconButton} mt-1.5`} onClick={() => setSection(si, { lessons: section.lessons.filter((_, i) => i !== li) })} aria-label={t("Remove lesson")}><Trash2 className="h-4 w-4" /></button>
                                            </div>
                                            <textarea rows={4} value={lesson.notes} onChange={(e) => setLesson(si, li, { notes: e.target.value })} maxLength={20000} placeholder={t("Lesson notes for the learners")} aria-label={t("Lesson notes")} className={`${inputClass} font-mono text-[13px]`} />
                                            {lesson.id && savedLessonIds.has(lesson.id) && course.slug
                                                ? <LessonVideo course={course.slug} lesson={lesson} videos={videos} admin={admin} onUploaded={videoUploaded} />
                                                : <p className="flex items-center gap-1.5 rounded-xl bg-gray-50 px-3 py-2 text-xs text-gray-500 dark:bg-gray-800/50 dark:text-gray-400"><Film className="h-4 w-4" /> {t("Save the course to upload this lesson's video.")}</p>}
                                        </li>
                                    ))}
                                </ol>
                                <div className="px-4 pb-4">
                                    <button type="button" onClick={() => setSection(si, { lessons: [...section.lessons, blankLesson()] })} className={smallButton}><Plus className="h-3.5 w-3.5" /> {t("Add lesson")}</button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <button type="button" onClick={() => set({ sections: [...form.sections, blankSection()] })} className={`${secondaryButton} mt-5`}><Plus className="h-4 w-4" /> {t("Add section")}</button>
                </Panel>
            </fieldset>

            {/* actions */}
            <div className="sticky bottom-4 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-gray-200 bg-white/95 p-3 shadow-xl backdrop-blur dark:border-gray-800 dark:bg-gray-900/95">
                {canEdit && <button type="button" disabled={Boolean(busy) || (!dirty && !isNew)} onClick={save} className={primaryButton}>{spin("save", Save)} {isNew ? t("Create course") : t("Save changes")}</button>}
                {!isNew && !admin && course.status === "draft" && canEdit && <button type="button" disabled={Boolean(busy)} onClick={submit} className={secondaryButton}>{spin("submit", Send)} {t("Send for approval")}</button>}
                {!isNew && admin && course.status !== "published" && course.status !== "pending" && <button type="button" disabled={Boolean(busy)} onClick={() => publish(true)} className={secondaryButton}>{spin("publish", CheckCircle2)} {t("Publish")}</button>}
                {!isNew && admin && course.status === "published" && <button type="button" disabled={Boolean(busy)} onClick={() => publish(false)} className={secondaryButton}>{spin("publish", EyeOff)} {t("Hide from the catalog")}</button>}
                {dirty && canEdit && <span className="text-xs font-medium text-amber-600 dark:text-amber-400">{t("Unsaved changes")}</span>}
                {!isNew && (admin || (canEdit && !course.publishedAt)) && (
                    <button type="button" disabled={Boolean(busy)} onClick={remove} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40">{spin("delete", Trash2)} {t("Delete")}</button>
                )}
            </div>
        </Page>
    );
};

export default OfflineCourseEditor;
