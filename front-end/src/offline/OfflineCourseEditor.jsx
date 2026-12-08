import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    AlertTriangle, ArrowDown, ArrowLeft, ArrowUp, BookOpen, CheckCircle2, ChevronDown, Clock, Eye, EyeOff, Film, Layers, ListOrdered, Loader2, NotebookPen,
    Link2, Paperclip, Palette, Plus, Save, Send, Settings2, ShieldCheck, Tag, Trash2, Upload, UserRound, X, XCircle
} from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import CourseImageField from "../components/CourseImageField.jsx";
import { Page } from "../components/DashboardKit.jsx";
import { Badge, FormField, inputClass, labelClass } from "../online/onlineKit.jsx";
import { Notice, fileSize, primaryButton, secondaryButton, uploadWithProgress } from "../online/teachingKit.jsx";
import { CATEGORIES, formatMinutes, loadCategories, loadCustomCourses, onCoursesChange, registerCategories } from "./courses.js";
import InstructorPicker from "./InstructorPicker.jsx";
import CategoryManager from "./CategoryManager.jsx";
import NotesEditor from "./NotesEditor.jsx";
import { parseVideoLink, videoLinkOf } from "../utils/videoLink.js";
import Avatar from "../components/Avatar.jsx";
import { COLORS, LEVELS, STATUS } from "./offlineKit.jsx";
import { useT, tr } from "../i18n/online.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";
import VideoLocked from "../components/VideoLocked.jsx";
import { videoAccess } from "../utils/roles.js";
import { MaterialsPanel } from "../online/LessonMaterials.jsx";
import { MAX_LESSON_SECONDS, clock, lessonSeconds, parseDuration } from "../utils/duration.js";

const VIDEO_TYPES = "video/mp4,video/webm,.mp4,.webm";
const smallButton = "inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800";
const iconButton = "rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-30 dark:hover:bg-gray-800 dark:hover:text-gray-200";
const PRICE_PICKS = [0, 5, 10, 20];
let uid = 0;
const key = () => `k${++uid}`;

const blankLesson = () => ({ key: key(), title: "", duration: "", notes: "", videoUrl: "", resources: [] });

// A video's length in seconds, read from the file or address in the browser; null if it cannot be read
const videoSeconds = (src) => new Promise((resolve) => {
    const video = document.createElement("video");
    const done = (value) => {
        video.removeAttribute("src");
        video.load();
        resolve(value);
    };
    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () => done(Number.isFinite(video.duration) && video.duration > 0 ? Math.min(MAX_LESSON_SECONDS, Math.max(1, Math.round(video.duration))) : null);
    video.onerror = () => done(null);
    setTimeout(() => done(null), 15000);
    video.src = src;
});
const blankSection = () => ({ key: key(), title: "", lessons: [blankLesson()] });
const formFrom = (c) => ({
    title: c?.title || "", summary: c?.summary || "", description: c?.description || "",
    category: c?.category || "programming", level: c?.level || "Beginner", color: c?.color || "blue",
    instructor: c?.instructor || "", price: c?.price ?? 5, coverImage: c?.coverImageUrl || "",
    // the chosen teacher (id) and how they look (photo, title) for the preview
    instructorId: c?.instructorId?._id || c?.instructorId || "",
    instructorProfile: c?.instructorId?._id ? { _id: c.instructorId._id, name: c.instructorId.fullName, avatar: c.instructorId.avatar, title: c.instructorId.teacher?.academicTitle || c.instructorId.teacher?.specialization || "" } : null,
    sections: c?.sections?.length
        ? c.sections.map((s) => ({ key: key(), id: s.id, title: s.title, lessons: s.lessons.map((l) => ({ key: key(), id: l.id, title: l.title, duration: clock(lessonSeconds(l)), notes: l.notes || "", videoUrl: l.videoUrl || videoLinkOf(l.video), resources: l.resources || [] })) }))
        : [blankSection()]
});
// what is sent to the server (React keys left out)
// eslint-disable-next-line no-unused-vars -- instructorProfile is only for the preview
const payload = ({ instructorProfile, ...form }) => ({
    ...form, price: Number(form.price), instructorId: form.instructorId || null,
    sections: form.sections.map((s) => ({ id: s.id, title: s.title, lessons: s.lessons.map((l) => ({ id: l.id, title: l.title, durationSeconds: parseDuration(l.duration), notes: l.notes, videoUrl: (l.videoUrl || "").trim(), resources: l.resources || [] })) }))
});
const move = (list, index, by) => {
    const next = [...list];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    return next;
};

// ---------- building blocks ----------

// A numbered card with an icon header (same look as the online course form)
const Section = ({ n, Icon, title, text, children, aside }) => (
    <section className="rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <header className="flex items-start gap-4 border-b border-gray-100 px-6 py-5 dark:border-gray-800">
            <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/20">
                <Icon className="h-5 w-5" aria-hidden />
                <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-white text-[10px] font-extrabold text-violet-700 ring-2 ring-violet-100 dark:bg-gray-900 dark:text-violet-300 dark:ring-violet-900">{n}</span>
            </span>
            <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-gray-900 dark:text-white">{title}</h2>
                {text && <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{text}</p>}
            </div>
            {aside}
        </header>
        <div className="p-6">{children}</div>
    </section>
);

const ChipChoice = ({ options, value, onChange, label }) => (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {options.map(([v, text]) => (
            <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
                className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition active:scale-95 ${value === v
                    ? "border-violet-600 bg-violet-600 text-white shadow-md shadow-violet-600/20"
                    : "border-gray-200 bg-gray-50 text-gray-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300 dark:hover:border-violet-700 dark:hover:bg-violet-950/40"}`}>
                {text}
            </button>
        ))}
    </div>
);

// Category chips; admins can add a new category right here
const CategoryChoice = ({ value, onChange, canAdd, onMessage }) => {
    const t = useT();
    const { OfflineRequest } = useApi();
    const [list, setList] = useState(() => [...CATEGORIES]);
    const [adding, setAdding] = useState(false);
    const [label, setLabel] = useState("");
    const [busy, setBusy] = useState(false);
    const [managing, setManaging] = useState(false);
    useEffect(() => {
        loadCategories();
        return onCoursesChange(() => setList([...CATEGORIES]));
    }, []);
    const add = async () => {
        if (label.trim().length < 2) return;
        setBusy(true);
        const res = await OfflineRequest("/manage/categories", { body: { label } });
        setBusy(false);
        onMessage({ ok: res.success, text: res.message });
        if (!res.success) return;
        registerCategories([...CATEGORIES.map((c) => ({ id: c.id, label: c.name || c.label })), res.data]);
        setList([...CATEGORIES]);
        onChange(res.data.id);
        setLabel("");
        setAdding(false);
    };
    return (
        <div className="flex flex-wrap items-center gap-2">
            <ChipChoice label={t("Category")} options={list.map((c) => [c.id, c.label])} value={value} onChange={onChange} />
            {canAdd && (adding ? (
                <span className="inline-flex items-center gap-1 rounded-xl border border-violet-300 bg-white p-1 shadow-sm dark:border-violet-800 dark:bg-gray-900">
                    <Tag className="ml-2 h-3.5 w-3.5 text-violet-500" />
                    <input autoFocus value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} placeholder={t("e.g. Data science")} aria-label={t("New category name")}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } if (e.key === "Escape") setAdding(false); }}
                        className="w-40 bg-transparent px-1 py-1 text-sm outline-none dark:text-white" />
                    <button type="button" onClick={add} disabled={busy || label.trim().length < 2} className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} {t("Add")}</button>
                    <button type="button" onClick={() => setAdding(false)} aria-label={t("Cancel")} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-3.5 w-3.5" /></button>
                </span>
            ) : (
                <button type="button" onClick={() => setAdding(true)} className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dashed border-gray-300 px-3.5 py-1.5 text-sm font-semibold text-gray-600 transition hover:border-violet-400 hover:text-violet-700 dark:border-gray-700 dark:text-gray-400">
                    <Plus className="h-4 w-4" /> {t("New category")}</button>
            ))}
            {canAdd && (
                <button type="button" onClick={() => setManaging(true)} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200">
                    <Settings2 className="h-4 w-4" /> {t("Manage")}</button>
            )}
            {managing && <CategoryManager onClose={() => setManaging(false)} onChanged={() => {
                setList([...CATEGORIES]);
                // the chosen category was deleted: fall back to the first one
                if (!CATEGORIES.some((c) => c.id === value)) onChange(CATEGORIES[0].id);
            }} />}
        </div>
    );
};

const Counter = ({ value, max }) => (
    <span className={`text-[11px] font-normal tabular-nums ${value.length > max * 0.9 ? "text-amber-600" : "text-gray-400"}`}>{value.length}/{max}</span>
);

// A lesson's length: "10" (minutes), "37:42" or "1:20:43". A clock icon, and a red edge while it cannot be read.
const LessonTime = ({ value, onChange }) => {
    const t = useT();
    const bad = Number.isNaN(parseDuration(value));
    return (
        <label className="relative w-32 flex-shrink-0" title={t("Time: 10, 37:42 or 1:20:43")}>
            <Clock className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${bad ? "text-red-500" : "text-gray-400"}`} />
            <input value={value} onChange={(e) => onChange(e.target.value)} onBlur={() => { const s = parseDuration(value); if (s) onChange(clock(s)); }}
                inputMode="numeric" maxLength={8} placeholder="mm:ss" aria-label={t("Lesson time (minutes:seconds)")} aria-invalid={bad}
                className={`${inputClass} py-2 pl-9 text-center font-semibold tabular-nums ${bad ? "!border-red-400 focus:!border-red-500" : ""}`} />
        </label>
    );
};

// The video of one saved lesson: its state and an upload button (a teacher's video waits for an admin)
const LessonVideo = ({ course, lesson, videos, admin, canUpload, onUploaded, onDuration }) => {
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
        // the lesson's time comes from the video itself
        const local = URL.createObjectURL(file);
        videoSeconds(local).then((seconds) => {
            URL.revokeObjectURL(local);
            if (seconds) onDuration?.(seconds);
        });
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
        <div className={`flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 ${approved ? "bg-emerald-50/70 dark:bg-emerald-950/20" : "bg-gray-50 dark:bg-gray-800/50"}`}>
            <Film className={`h-4 w-4 ${approved ? "text-emerald-600" : "text-gray-400"}`} />
            {approved ? <Badge tone="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"><CheckCircle2 className="mr-1 h-3 w-3" /> {t("Approved video")} · {fileSize(approved.file.size)}</Badge>
                : <span className="text-xs text-gray-500 dark:text-gray-400">{t("No video yet")}</span>}
            {pending && <Badge tone="bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"><Clock className="mr-1 h-3 w-3" /> {t("Waiting for approval")}</Badge>}
            <span className="ml-auto inline-flex items-center gap-2">
                {canUpload ? (
                    <>
                        <input ref={input} type="file" accept={VIDEO_TYPES} onChange={pick} className="hidden" aria-label={`${t("Upload video")}: ${lesson.title}`} />
                        <button type="button" disabled={progress !== null} onClick={() => input.current?.click()} className={smallButton}>
                            {progress !== null ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> {progress}%</> : <><Upload className="h-3.5 w-3.5" /> {approved || pending ? t("Replace video") : admin ? t("Upload video") : t("Upload for approval")}</>}
                        </button>
                    </>
                ) : <VideoLocked className="">{t("Video uploads are turned off for your account")}</VideoLocked>}
                {progress !== null && <span className="inline-block h-1.5 w-16 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"><span className="block h-full bg-violet-600" style={{ width: `${progress}%` }} /></span>}
            </span>
        </div>
    );
};

// What the course card will look like to learners
const Preview = ({ form, lessons, minutes }) => {
    const t = useT();
    const category = CATEGORIES.find((c) => c.id === form.category);
    const price = Number(form.price) || 0;
    return (
        <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className={`relative aspect-[16/10] overflow-hidden bg-gradient-to-br ${COLORS[form.color] || COLORS.blue}`}>
                {form.coverImage
                    ? <img src={form.coverImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    : (
                        <div className="absolute inset-0 grid place-items-center">
                            <div className="absolute h-36 w-36 rounded-full bg-white/30 blur-2xl" />
                            <BookOpen className="relative h-14 w-14 text-white drop-shadow-md" />
                        </div>
                    )}
                <span className="absolute left-3 top-3 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">{category?.label}</span>
            </div>
            <div className="p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-violet-600 dark:text-violet-300">{t(form.level)}</p>
                <h3 className="mt-1 line-clamp-2 text-lg font-extrabold leading-snug text-gray-900 dark:text-white">{form.title || t("Course title")}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">{form.summary || t("A short summary of the course appears here.")}</p>
                <div className="mt-4 flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1"><ListOrdered className="h-3.5 w-3.5" /> {t("{{n}} lessons", { n: lessons })}</span>
                    {minutes > 0 && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {formatMinutes(minutes)}</span>}
                </div>
                <div className="mt-4 flex items-end justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
                    <span className="text-2xl font-black text-gray-900 dark:text-white">{price > 0 ? `$${price}` : <span className="text-emerald-600 dark:text-emerald-400">{t("Free")}</span>}</span>
                    {(form.instructorProfile || form.instructor) && (
                        <span className="flex min-w-0 items-center gap-2 pl-3">
                            <Avatar user={{ fullName: form.instructorProfile?.name || form.instructor, avatar: form.instructorProfile?.avatar }} size="sm" />
                            <span className="truncate text-xs font-semibold text-gray-600 dark:text-gray-300">{form.instructorProfile?.name || form.instructor}</span>
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

// Offline → Create a new course / edit a course: details, cover picture, sections and lessons (with their videos)
const OfflineCourseEditor = () => {
    const t = useT();
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, OfflineRequest, CourseVideosRequest } = useApi();
    const access = videoAccess(user);
    const admin = user?.role === "admin";
    const [course, setCourse] = useState(id ? null : {});      // the saved course ({} for a new one)
    const [form, setForm] = useState(() => formFrom(null));
    const [saved, setSaved] = useState(() => JSON.stringify(payload(formFrom(null))));
    const [videos, setVideos] = useState([]);
    const [busy, setBusy] = useState("");
    const [message, setMessage] = useState(null);
    const [reviewNote, setReviewNote] = useState("");
    const [videoRound, setVideoRound] = useState(0);
    const live = useLiveRound();
    const [openNotes, setOpenNotes] = useState({});           // lesson key → notes shown
    const [openFiles, setOpenFiles] = useState({});           // lesson key → files shown
    const probed = useRef(new Set());                         // video addresses already measured

    // Sets a lesson's time only while it is still empty (the teacher's own number always wins)
    const fillDuration = (lessonKey, seconds) => setForm((f) => ({
        ...f,
        sections: f.sections.map((s) => ({ ...s, lessons: s.lessons.map((l) => (l.key === lessonKey && !l.duration ? { ...l, duration: clock(seconds) } : l)) }))
    }));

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
        CourseVideosRequest(`/manage?course=${course.slug}`, { method: "GET" }).then((res) => !cancelled && setVideos((old) => res.data || old));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [course?.slug, videoRound, live]);

    // Approved or sent back meanwhile: the status and the admin's note change, never what is being typed
    useEffect(() => {
        if (!id || !live) return;
        let cancelled = false;
        OfflineRequest(`/manage/courses/${id}`, { method: "GET" }).then((res) => {
            if (cancelled || !res.success) return;
            setCourse((c) => (c?._id ? { ...c, status: res.data.status, review: res.data.review, canEdit: res.data.canEdit } : c));
            if (course?.status && course.status !== res.data.status) loadCustomCourses();
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, live]);

    // Lessons without a time get it from their approved video (or a direct MP4 / WebM link)
    useEffect(() => {
        let cancelled = false;
        const jobs = form.sections.flatMap((s) => s.lessons).filter((l) => !l.duration).map((l) => {
            const approved = videos.find((v) => v.lessonId === l.id && v.status === "approved" && v.url);
            const direct = parseVideoLink(l.videoUrl)?.provider === "file" ? l.videoUrl.trim() : null;
            return { key: l.key, src: approved?.url || direct };
        }).filter((job) => job.src && !probed.current.has(job.src));
        if (!jobs.length) return;
        (async () => {
            let filled = 0;
            for (const job of jobs) {
                probed.current.add(job.src);
                const seconds = await videoSeconds(job.src);
                if (cancelled) return;
                if (seconds) {
                    fillDuration(job.key, seconds);
                    filled++;
                }
            }
            if (filled && (!course?._id || course?.canEdit)) setMessage({ ok: true, text: tr("Lesson times were filled in from the videos. Save the course to keep them.") });
        })();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [videos, form.sections.length, course?._id]);
    if (!course) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    if (course.missing) return <Page><Notice message={{ ok: false, text: t("Course not found") }} /><Link to="/offline/courses" className={secondaryButton}>{t("Back to courses")}</Link></Page>;

    const isNew = !course._id;
    const canEdit = isNew || course.canEdit;
    const dirty = JSON.stringify(payload(form)) !== saved;
    const savedLessonIds = new Set((course.sections || []).flatMap((s) => s.lessons.map((l) => l.id)));
    const lessonTotal = form.sections.reduce((n, s) => n + s.lessons.length, 0);
    const minutesTotal = Math.round(form.sections.reduce((n, s) => n + s.lessons.reduce((m, l) => m + (parseDuration(l.duration) || 0), 0), 0) / 60);
    const videoCount = new Set(videos.filter((v) => v.status === "approved").map((v) => v.lessonId)).size;

    const set = (patch) => setForm((f) => ({ ...f, ...patch }));
    const setSection = (si, patch) => set({ sections: form.sections.map((s, i) => (i === si ? { ...s, ...patch } : s)) });
    const setLesson = (si, li, patch) => setSection(si, { lessons: form.sections[si].lessons.map((l, i) => (i === li ? { ...l, ...patch } : l)) });

    // Saves the form; resolves to the saved course or null
    const save = async () => {
        if (form.title.trim().length < 3) {
            setMessage({ ok: false, text: t("Give the course a title (at least 3 characters)") });
            return null;
        }
        const badTime = form.sections.flatMap((s) => s.lessons).find((l) => Number.isNaN(parseDuration(l.duration)));
        if (badTime) {
            setMessage({ ok: false, text: t("\"{{title}}\": write the time like 10, 37:42 or 1:20:43", { title: badTime.title.trim() || "—" }) });
            return null;
        }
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
        if (!await confirmDialog({ title: t("Delete this course?"), message: t("Its sections, lessons and notes are deleted. This cannot be undone."), confirmLabel: t("Delete course"), tone: "danger" })) return;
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
            {/* Header */}
            <div>
                <Link to="/offline/courses" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {t("Courses")}</Link>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400">{t("Self-paced courses")}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-3">
                            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{isNew ? t("Create a new course") : course.title}</h1>
                            {status && <Badge tone={status.tone}>{status.label}</Badge>}
                        </div>
                        {isNew && <p className="mt-1 text-gray-500 dark:text-gray-400">{t("Give the course a title and its lessons. You can upload the videos once the course is saved.")}</p>}
                    </div>
                    {!isNew && (
                        <div className="flex flex-wrap gap-2">
                            <Link to={`/learn/${course.slug}`} className={secondaryButton}><Eye className="h-4 w-4" /> {t("Preview")}</Link>
                            <Link to={`/offline/videos?course=${course.slug}`} className={secondaryButton}><Upload className="h-4 w-4" /> {t("Upload videos")}</Link>
                        </div>
                    )}
                </div>
            </div>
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
                <div className="rounded-3xl border-2 border-amber-300 bg-amber-50/60 p-5 dark:border-amber-800 dark:bg-amber-950/20">
                    <p className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200"><ShieldCheck className="h-5 w-5" /> {t("Review this course")}</p>
                    <p className="mb-3 mt-1 text-sm text-amber-900/80 dark:text-amber-200/80">{t("Sent by {{name}}. Check the lessons (Preview), then publish it or ask for changes.", { name: course.createdBy?.fullName || "" })}</p>
                    <textarea rows={2} value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} placeholder={t("A note for the teacher (needed when asking for changes)")} className={inputClass} />
                    <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" disabled={Boolean(busy)} onClick={() => review("publish")} className={primaryButton}>{spin("publish", CheckCircle2)} {t("Approve and publish")}</button>
                        <button type="button" disabled={Boolean(busy) || reviewNote.trim().length < 3} onClick={() => review("changes")} className={secondaryButton}>{spin("changes", XCircle)} {t("Ask for changes")}</button>
                    </div>
                </div>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <fieldset disabled={!canEdit} className="min-w-0 space-y-6">
                    {/* 1 · Details */}
                    <Section n="1" Icon={BookOpen} title={t("Course details")} text={t("What learners see first: the name, a short summary and the full description.")}>
                        <div className="space-y-5">
                            <FormField label={<span className="flex items-center justify-between">{t("Course title")}<Counter value={form.title} max={100} /></span>} required>
                                <input value={form.title} onChange={(e) => set({ title: e.target.value })} maxLength={100} autoFocus={isNew} placeholder={t("e.g. Python for beginners")} className={`${inputClass} text-base font-semibold`} />
                            </FormField>
                            <FormField label={<span className="flex items-center justify-between">{t("Short summary")}<Counter value={form.summary} max={300} /></span>} hint={t("One or two sentences shown on the course card")}>
                                <textarea rows={2} maxLength={300} value={form.summary} onChange={(e) => set({ summary: e.target.value })} className={`${inputClass} resize-y`} />
                            </FormField>
                            <FormField label={t("Description (optional)")}>
                                <textarea rows={4} maxLength={3000} value={form.description} onChange={(e) => set({ description: e.target.value })} className={`${inputClass} resize-y leading-relaxed`} placeholder={t("What learners will be able to do after the course.")} />
                            </FormField>
                            <div><p className={labelClass}>{t("Category")}</p><CategoryChoice value={form.category} onChange={(v) => set({ category: v })} canAdd={admin} onMessage={setMessage} /></div>
                            <div><p className={labelClass}>{t("Level")}</p><ChipChoice label={t("Level")} options={LEVELS.map((l) => [l, t(l)])} value={form.level} onChange={(v) => set({ level: v })} /></div>
                        </div>
                    </Section>

                    {/* 2 · Instructor */}
                    <Section n="2" Icon={UserRound} title={t("Instructor")} text={admin ? t("Who teaches this course. Learners see their photo, title and bio. New instructors are added to the teachers and the Instructors page.") : t("You teach this course. Learners see your photo and bio from your profile.")}>
                        {admin ? (
                            <InstructorPicker value={form.instructorId} current={form.instructorProfile} onMessage={setMessage}
                                onChange={(teacher) => set(teacher
                                    ? { instructorId: teacher._id, instructor: teacher.fullName, instructorProfile: { _id: teacher._id, name: teacher.fullName, avatar: teacher.avatar, title: teacher.teacher?.specialization || "" } }
                                    : { instructorId: "", instructorProfile: null })} />
                        ) : (
                            <div className="flex items-center gap-4 rounded-2xl border border-violet-200 bg-violet-50/60 p-4 dark:border-violet-900 dark:bg-violet-950/20">
                                <Avatar user={form.instructorProfile ? { fullName: form.instructorProfile.name, avatar: form.instructorProfile.avatar } : user} size="lg" />
                                <div>
                                    <p className="font-bold text-gray-900 dark:text-white">{form.instructorProfile?.name || user?.fullName}</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">{form.instructorProfile?.title || user?.teacher?.specialization || t("Teacher")}</p>
                                    <Link to="/edit-user" className="mt-1 inline-block text-xs font-semibold text-violet-600 hover:text-violet-700 dark:text-violet-400">{t("Change your photo or bio")}</Link>
                                </div>
                            </div>
                        )}
                    </Section>

                    {/* 3 · Look and price */}
                    <Section n="3" Icon={Palette} title={t("Look and price")} text={t("The card's picture and colour, and the price to buy the course on its own.")}>
                        <div className="grid gap-6 md:grid-cols-2">
                            <CourseImageField kind="cover" value={form.coverImage} onChange={(v) => set({ coverImage: v })} disabled={!canEdit} program="offline" />
                            <div className="space-y-5">
                                <div>
                                    <p className={labelClass}>{t("Colour")} <span className="font-normal text-gray-400">· {t("used when there is no picture, and in the lesson player")}</span></p>
                                    <div className="grid grid-cols-8 gap-2">
                                        {Object.entries(COLORS).map(([name, gradient]) => (
                                            <button key={name} type="button" onClick={() => set({ color: name })} aria-label={name} title={name} aria-pressed={form.color === name}
                                                className={`relative aspect-square rounded-xl bg-gradient-to-br ${gradient} ring-offset-2 transition dark:ring-offset-gray-900 ${form.color === name ? "scale-105 ring-2 ring-violet-600 dark:ring-violet-400" : "hover:scale-110"}`}>
                                                {form.color === name && <CheckCircle2 className="absolute inset-0 m-auto h-4 w-4 text-white drop-shadow" />}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <FormField label={t("Price (USD)")} hint={t("To buy this course on its own; plans include it")}>
                                    <span className="relative block">
                                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-gray-400">$</span>
                                        <input type="number" min={0} max={1000} step={0.5} value={form.price} onChange={(e) => set({ price: e.target.value })} className={`${inputClass} pl-8 text-base font-semibold`} />
                                    </span>
                                </FormField>
                                <div className="-mt-2 flex flex-wrap gap-1.5">
                                    {PRICE_PICKS.map((p) => (
                                        <button key={p} type="button" onClick={() => set({ price: p })}
                                            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${Number(form.price) === p ? "bg-violet-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-violet-50 hover:text-violet-700 dark:bg-gray-800 dark:text-gray-300"}`}>
                                            {p === 0 ? t("Free") : `$${p}`}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </Section>

                    {/* 4 · Curriculum */}
                    <Section n="4" Icon={Layers} title={t("Sections and lessons")} text={t("Group the lessons into sections. Each lesson can have notes and a video.")}
                        aside={<span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">{t("{{n}} lessons", { n: lessonTotal })}</span>}>
                        <div className="space-y-5">
                            {form.sections.map((section, si) => (
                                <div key={section.key} className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
                                    <div className="flex items-center gap-2 bg-gradient-to-r from-violet-50 to-transparent px-4 py-3 dark:from-violet-950/30">
                                        <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-violet-600 text-sm font-bold text-white shadow-sm">{si + 1}</span>
                                        <input value={section.title} onChange={(e) => setSection(si, { title: e.target.value })} maxLength={120} placeholder={t("Section title, e.g. Getting started")} aria-label={t("Section {{n}} title", { n: si + 1 })}
                                            className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-[15px] font-bold text-gray-900 outline-none transition placeholder:font-medium placeholder:text-gray-400 hover:border-gray-200 focus:border-violet-400 focus:bg-white dark:text-white dark:hover:border-gray-700 dark:focus:bg-gray-900" />
                                        <span className="hidden text-xs text-gray-400 sm:inline">{t("{{n}} lessons", { n: section.lessons.length })}</span>
                                        <button type="button" className={iconButton} disabled={si === 0} onClick={() => set({ sections: move(form.sections, si, -1) })} aria-label={t("Move up")}><ArrowUp className="h-4 w-4" /></button>
                                        <button type="button" className={iconButton} disabled={si === form.sections.length - 1} onClick={() => set({ sections: move(form.sections, si, 1) })} aria-label={t("Move down")}><ArrowDown className="h-4 w-4" /></button>
                                        <button type="button" className={`${iconButton} hover:!bg-red-50 hover:!text-red-600`} disabled={form.sections.length === 1} onClick={() => set({ sections: form.sections.filter((_, i) => i !== si) })} aria-label={t("Remove section")}><Trash2 className="h-4 w-4" /></button>
                                    </div>
                                    <ol className="space-y-2 p-3">
                                        {section.lessons.map((lesson, li) => {
                                            const notesOpen = openNotes[lesson.key] ?? Boolean(lesson.notes);
                                            const filesOpen = openFiles[lesson.key] ?? lesson.resources.length > 0;
                                            return (
                                                <li key={lesson.key} className="rounded-xl border border-gray-100 bg-white p-3 transition hover:border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700">
                                                    <div className="flex items-center gap-2">
                                                        <span className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-full bg-gray-100 text-xs font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">{li + 1}</span>
                                                        <input value={lesson.title} onChange={(e) => setLesson(si, li, { title: e.target.value })} maxLength={140} placeholder={t("Lesson title")} aria-label={t("Section {{s}}, lesson {{n}} title", { s: si + 1, n: li + 1 })} className={`${inputClass} py-2`} />
                                                        <LessonTime value={lesson.duration} onChange={(duration) => setLesson(si, li, { duration })} />
                                                        <span className="flex flex-shrink-0">
                                                            <button type="button" className={iconButton} disabled={li === 0} onClick={() => setSection(si, { lessons: move(section.lessons, li, -1) })} aria-label={t("Move up")}><ArrowUp className="h-4 w-4" /></button>
                                                            <button type="button" className={iconButton} disabled={li === section.lessons.length - 1} onClick={() => setSection(si, { lessons: move(section.lessons, li, 1) })} aria-label={t("Move down")}><ArrowDown className="h-4 w-4" /></button>
                                                            <button type="button" className={`${iconButton} hover:!bg-red-50 hover:!text-red-600`} onClick={() => setSection(si, { lessons: section.lessons.filter((_, i) => i !== li) })} aria-label={t("Remove lesson")}><Trash2 className="h-4 w-4" /></button>
                                                        </span>
                                                    </div>
                                                    <div className="mt-2 pl-9">
                                                        <button type="button" onClick={() => setOpenNotes((o) => ({ ...o, [lesson.key]: !notesOpen }))} aria-expanded={notesOpen}
                                                            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200">
                                                            <NotebookPen className="h-3.5 w-3.5" /> {lesson.notes ? t("Notes ({{n}} characters)", { n: lesson.notes.length }) : t("Add notes")}
                                                            <ChevronDown className={`h-3.5 w-3.5 transition ${notesOpen ? "rotate-180" : ""}`} />
                                                        </button>
                                                        <button type="button" onClick={() => setOpenFiles((o) => ({ ...o, [lesson.key]: !filesOpen }))} aria-expanded={filesOpen}
                                                            className="ml-1 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200">
                                                            <Paperclip className="h-3.5 w-3.5" /> {lesson.resources.length ? t("Files and programs ({{n}})", { n: lesson.resources.length }) : t("Add files or programs")}
                                                            <ChevronDown className={`h-3.5 w-3.5 transition ${filesOpen ? "rotate-180" : ""}`} />
                                                        </button>
                                                        {notesOpen && (
                                                            <NotesEditor value={lesson.notes} onChange={(notes) => setLesson(si, li, { notes })} className="mt-2" />
                                                        )}
                                                        {filesOpen && (
                                                            <div className="mt-2 rounded-xl border border-dashed border-violet-200 bg-violet-50/30 p-3 dark:border-violet-900/60 dark:bg-violet-950/10">
                                                                <MaterialsPanel resources={lesson.resources} admin={admin} onError={(text) => setMessage({ ok: false, text })}
                                                                    uploadUrl={`/api/offline/manage/materials${course._id ? `?course=${course._id}` : ""}`}
                                                                    onChange={(next) => setForm((f) => ({ ...f, sections: f.sections.map((sec) => ({ ...sec, lessons: sec.lessons.map((l) => (l.key === lesson.key ? { ...l, resources: typeof next === "function" ? next(l.resources) : next } : l)) })) }))} />
                                                            </div>
                                                        )}
                                                        <div className="mt-2 space-y-2">
                                                            {/* the uploaded video plays first; the link is the backup (or the only video) */}
                                                            {lesson.id && savedLessonIds.has(lesson.id) && course.slug
                                                                ? <LessonVideo course={course.slug} lesson={lesson} videos={videos} admin={admin} canUpload={access.upload} onUploaded={videoUploaded} onDuration={(seconds) => fillDuration(lesson.key, seconds)} />
                                                                : <p className="flex items-center gap-1.5 rounded-xl bg-gray-50 px-3 py-2 text-xs text-gray-500 dark:bg-gray-800/50 dark:text-gray-400"><Film className="h-4 w-4" /> {t("Save the course to upload this lesson's video.")}</p>}
                                                            <div className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 ${lesson.videoUrl && !parseVideoLink(lesson.videoUrl) ? "border-amber-300 bg-amber-50/60 dark:border-amber-800 dark:bg-amber-950/20" : "border-gray-200 dark:border-gray-700"}`}>
                                                                <Link2 className={`h-4 w-4 flex-shrink-0 ${parseVideoLink(lesson.videoUrl) ? "text-blue-600" : "text-gray-400"}`} />
                                                                <input type="url" value={lesson.videoUrl} onChange={(e) => setLesson(si, li, { videoUrl: e.target.value })} placeholder={t("Or paste a video link: YouTube, Vimeo, Google Drive, MP4")} aria-label={t("Video link")} disabled={!access.link}
                                                                    className="min-w-0 flex-1 bg-transparent py-1 text-sm text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed disabled:opacity-60 dark:text-gray-100" />
                                                                {!access.link && lesson.videoUrl && <button type="button" onClick={() => setLesson(si, li, { videoUrl: "" })} className="flex-shrink-0 text-xs font-semibold text-red-600 hover:underline">{t("Remove link")}</button>}
                                                                {parseVideoLink(lesson.videoUrl) && <span className="flex-shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">{videos.some((v) => v.lessonId === lesson.id && v.status === "approved") ? t("Backup") : parseVideoLink(lesson.videoUrl).provider}</span>}
                                                            </div>
                                                            {!access.link && <VideoLocked className="">{t("An admin has turned off video links for your account.")}</VideoLocked>}
                                                            {lesson.videoUrl && !parseVideoLink(lesson.videoUrl) && <p className="text-xs text-amber-700 dark:text-amber-300">{t("Paste a YouTube, Vimeo or Google Drive link, or a direct link to an MP4 / WebM file")}</p>}
                                                        </div>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                    <div className="px-3 pb-3">
                                        <button type="button" onClick={() => setSection(si, { lessons: [...section.lessons, blankLesson()] })}
                                            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-300 py-2 text-xs font-semibold text-gray-500 transition hover:border-violet-400 hover:bg-violet-50/50 hover:text-violet-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-violet-950/20">
                                            <Plus className="h-3.5 w-3.5" /> {t("Add lesson")}</button>
                                    </div>
                                </div>
                            ))}
                            <button type="button" onClick={() => set({ sections: [...form.sections, blankSection()] })}
                                className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 py-4 text-sm font-semibold text-gray-600 transition hover:border-violet-400 hover:bg-violet-50/50 hover:text-violet-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-violet-950/20">
                                <Plus className="h-4 w-4" /> {t("Add section")}</button>
                        </div>
                    </Section>
                </fieldset>

                {/* Right: live preview, numbers and the actions (stays in view) */}
                <aside className="space-y-4 lg:sticky lg:top-24">
                    <div>
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"><Eye className="h-3.5 w-3.5" />{t("Live preview")}</p>
                        <Preview form={form} lessons={lessonTotal} minutes={minutesTotal} />
                    </div>

                    <dl className="grid grid-cols-3 gap-2 text-center">
                        {[[t("Sections"), form.sections.length], [t("Lessons"), lessonTotal], [t("Videos"), isNew ? "—" : `${videoCount}/${lessonTotal}`]].map(([label, value]) => (
                            <div key={label} className="rounded-2xl border border-gray-200/80 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
                                <dd className="text-lg font-extrabold text-gray-900 dark:text-white">{value}</dd>
                                <dt className="text-[11px] text-gray-500 dark:text-gray-400">{label}</dt>
                            </div>
                        ))}
                    </dl>

                    <div className="space-y-2 rounded-3xl border border-gray-200/80 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                        {dirty && canEdit && <p className="flex items-center gap-2 pb-1 text-xs font-medium text-amber-600 dark:text-amber-400"><span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" /> {t("Unsaved changes")}</p>}
                        {canEdit && <button type="button" disabled={Boolean(busy) || (!dirty && !isNew)} onClick={save} className={`${primaryButton} w-full py-3 text-base !from-violet-600 !to-indigo-600`}>{spin("save", Save)} {isNew ? t("Create course") : t("Save changes")}</button>}
                        {!isNew && !admin && course.status === "draft" && canEdit && <button type="button" disabled={Boolean(busy)} onClick={submit} className={`${secondaryButton} w-full`}>{spin("submit", Send)} {t("Send for approval")}</button>}
                        {!isNew && admin && course.status !== "published" && course.status !== "pending" && <button type="button" disabled={Boolean(busy)} onClick={() => publish(true)} className={`${secondaryButton} w-full`}>{spin("publish", CheckCircle2)} {t("Publish")}</button>}
                        {!isNew && admin && course.status === "published" && <button type="button" disabled={Boolean(busy)} onClick={() => publish(false)} className={`${secondaryButton} w-full`}>{spin("publish", EyeOff)} {t("Hide from the catalog")}</button>}
                        {isNew && <p className="pt-1 text-center text-xs text-gray-500 dark:text-gray-400">{t("You can upload the videos once the course is saved.")}</p>}
                        {!isNew && (admin || (canEdit && !course.publishedAt)) && (
                            <button type="button" disabled={Boolean(busy)} onClick={remove} className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40">{spin("delete", Trash2)} {t("Delete course")}</button>
                        )}
                    </div>
                </aside>
            </div>
        </Page>
    );
};

export default OfflineCourseEditor;
