import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, Film, Loader2, PlayCircle, ShieldCheck, Trash2, Upload, XCircle } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, dateLabel, inputClass } from "../online/onlineKit.jsx";
import { Modal, Notice, PageHeading, fileSize, primaryButton, secondaryButton, uploadWithProgress } from "../online/teachingKit.jsx";
import { iconFor } from "../components/techIcons.js";
import { useT } from "../i18n/online.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";
import VideoLocked from "../components/VideoLocked.jsx";
import { videoAccess } from "../utils/roles.js";

// The lesson outline of a course created in Offline → Courses (drafts too, for staff)
const outlineOf = async (id) => {
    const res = await fetch(`/api/offline/courses/${id}`, { credentials: "include" }).then((r) => r.json()).catch(() => ({}));
    return res.data?.sections || [];
};

const VIDEO_TYPES = "video/mp4,video/webm,.mp4,.webm";
const smallButton = "inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800";

const Player = ({ src, title }) => (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-black/5">
        <video src={src} title={title} controls preload="metadata" playsInline controlsList="nodownload" className="absolute inset-0 h-full w-full" />
    </div>
);

// Picks a video and uploads it for one lesson, showing the progress
const UploadVideo = ({ course, lesson, admin, replace, onDone }) => {
    const t = useT();
    const { user } = useApi();
    const input = useRef(null);
    const [progress, setProgress] = useState(null);
    if (!videoAccess(user).upload) return <VideoLocked className="">{t("Video uploads are turned off for your account")}</VideoLocked>;
    const pick = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        setProgress(0);
        // the lesson fields go first so the server knows where the video belongs before the file arrives
        const form = new FormData();
        form.append("course", course);
        form.append("lessonId", lesson.id);
        form.append("lessonTitle", lesson.title);
        form.append("video", file);
        const res = await uploadWithProgress("/api/course-videos/upload", form, setProgress);
        setProgress(null);
        onDone(res);
    };
    const label = admin ? (replace ? t("Replace video") : t("Upload video")) : replace ? t("Upload a new video") : t("Upload for approval");
    return (
        <span className="inline-flex items-center gap-2">
            <input ref={input} type="file" accept={VIDEO_TYPES} onChange={pick} className="hidden" aria-label={`${label}: ${lesson.title}`} />
            <button type="button" disabled={progress !== null} onClick={() => input.current?.click()} className={smallButton}>
                {progress !== null ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> {progress}%</> : <><Upload className="h-3.5 w-3.5" /> {label}</>}
            </button>
            {progress !== null && <span className="inline-block h-1.5 w-20 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"><span className="block h-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} /></span>}
        </span>
    );
};

// A teacher's video waiting for an admin: watch it, then approve it or say why not
const ReviewCard = ({ video, onReviewed }) => {
    const t = useT();
    const { CourseVideosRequest } = useApi();
    const [rejecting, setRejecting] = useState(false);
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const decide = async (decision) => {
        setBusy(true);
        const res = await CourseVideosRequest(`/${video._id}/review`, { method: "PATCH", body: { decision, note } });
        setBusy(false);
        onReviewed(res);
    };
    return (
        <li className="flex flex-col overflow-hidden rounded-2xl border border-amber-200 bg-white dark:border-amber-900/60 dark:bg-gray-900">
            <Player src={video.url} title={video.lessonTitle} />
            <div className="flex flex-1 flex-col p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600 dark:text-sky-400">{video.courseName}</p>
                <h3 className="mt-1 font-bold text-gray-900 dark:text-white">{t(video.lessonTitle)}</h3>
                <div className="mt-2 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    {video.uploadedBy && <Avatar user={video.uploadedBy} size="sm" />}
                    <span className="min-w-0 truncate">{video.uploadedBy?.fullName} · {dateLabel(video.createdAt)} · {fileSize(video.file.size)}</span>
                </div>
                {video.note && <p className="mt-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300">{video.note}</p>}
                {rejecting ? (
                    <div className="mt-3 space-y-2">
                        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("Why is this video not approved? The teacher will see this.")} className={inputClass} autoFocus />
                        <div className="flex gap-2">
                            <button type="button" disabled={busy || note.trim().length < 3} onClick={() => decide("reject")} className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">{busy && <Loader2 className="h-4 w-4 animate-spin" />} {t("Reject video")}</button>
                            <button type="button" onClick={() => setRejecting(false)} className={secondaryButton}>{t("Cancel")}</button>
                        </div>
                    </div>
                ) : (
                    <div className="mt-auto flex gap-2 pt-4">
                        <button type="button" disabled={busy} onClick={() => decide("approve")} className={`${primaryButton} flex-1`}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} {t("Approve")}</button>
                        <button type="button" onClick={() => setRejecting(true)} className={secondaryButton}><XCircle className="h-4 w-4" /> {t("Reject")}</button>
                    </div>
                )}
            </div>
        </li>
    );
};

// Online → Course videos: the self-paced courses' lesson videos. Teachers upload; a video plays in its lesson once an admin approves it.
const CourseVideos = () => {
    const t = useT();
    const { user, CourseVideosRequest, OfflineRequest } = useApi();
    const admin = user?.role === "admin";
    const [params, setParams] = useSearchParams();
    const [created, setCreated] = useState([]);         // courses made in Offline → Courses (drafts too)
    const [loaded, setLoaded] = useState(false);
    const setCourse = (id) => setParams({ course: id }, { replace: true });
    // teachers: only their own courses (created by them or they are the instructor); admins: every course
    const courses = created.filter((c) => admin || c.mine).map((c) => ({ id: c.slug, courseName: c.title, icon: iconFor(c.title), draft: c.status !== "published" }));
    const course = params.get("course") || courses[0]?.id || "";
    const [outline, setOutline] = useState(null);       // { course, sections }
    const [outlineError, setOutlineError] = useState(null);
    const [videos, setVideos] = useState(null);         // { course, data }
    const [queue, setQueue] = useState([]);             // admins: every video waiting for approval
    const [round, setRound] = useState(0);
    const live = useLiveRound();
    const [message, setMessage] = useState(null);
    const [watching, setWatching] = useState(null);     // { src, title }

    useEffect(() => {
        let cancelled = false;
        OfflineRequest("/manage/courses", { method: "GET" }).then((res) => {
            if (cancelled) return;
            setCreated(res.data || []);
            setLoaded(true);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!course) return;
        let cancelled = false;
        outlineOf(course).then((sections) => !cancelled && setOutline({ course, sections })).catch((error) => {
            if (!cancelled) setOutlineError({ course, message: error.message });
        });
        return () => { cancelled = true; };
    }, [course]);

    useEffect(() => {
        let cancelled = false;
        if (course) CourseVideosRequest(`/manage?course=${course}`, { method: "GET" }).then((res) => !cancelled && setVideos((old) => (res.data || old?.course !== course ? { course, data: res.data || [] } : old)));
        if (admin) CourseVideosRequest("/manage?status=pending", { method: "GET" }).then((res) => !cancelled && setQueue((old) => res.data || old));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [course, round, admin, live]);

    const refresh = () => setRound((n) => n + 1);
    const done = (res) => {
        setMessage({ ok: res.success, text: res.message });
        if (res.success) refresh();
    };
    const remove = async (video, confirmText) => {
        if (!await confirmDialog(confirmText)) return;
        done(await CourseVideosRequest(`/${video._id}`, { method: "DELETE" }));
    };

    const ready = outline?.course === course && videos?.course === course;
    const currentOutlineError = outlineError?.course === course ? outlineError.message : "";
    const rows = videos?.data || [];
    const lessonsOf = (section) => section.lessons;
    const total = ready ? outline.sections.reduce((n, s) => n + s.lessons.length, 0) : 0;
    const withVideo = ready ? outline.sections.flatMap(lessonsOf).filter((l) => l.video || rows.some((v) => v.lessonId === l.id && v.status === "approved")).length : 0;
    // lessons are numbered through the whole course
    const firstNumber = ready ? outline.sections.map((_, i) => outline.sections.slice(0, i).reduce((n, s) => n + s.lessons.length, 0) + 1) : [];

    return (
        <Page>
            <PageHeading eyebrow={t("Self-paced courses")} title={t("Course videos")}
                text={admin
                    ? t("Videos for the self-paced courses. Teachers upload them here; a video appears in its lesson only after you approve it.")
                    : t("Upload the videos for the self-paced courses' lessons. A video appears in its lesson once an admin approves it.")} />
            <Notice message={message} />
            {!videoAccess(user).upload && <VideoLocked className="mb-4">{t("An admin has turned off video uploads for your account. Ask an admin if you need them.")}</VideoLocked>}
            {currentOutlineError && <Notice message={{ ok: false, text: currentOutlineError }} />}
            {loaded && courses.length === 0 && (
                <EmptyState Icon={Film} title={admin ? t("No self-paced courses yet") : t("You have no self-paced courses yet")}
                    text={admin ? t("Create a course in Offline → Courses first, then upload its lesson videos here.") : t("Create a course in Offline → Courses (or ask an admin to make you a course's instructor), then upload its lesson videos here.")} />
            )}

            {admin && queue.length > 0 && (
                <section className="mb-8">
                    <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white">
                        <ShieldCheck className="h-5 w-5 text-amber-500" /> {t("Waiting for your approval")}
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">{queue.length}</span>
                    </h2>
                    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {queue.map((v) => <ReviewCard key={v._id} video={v} onReviewed={done} />)}
                    </ul>
                </section>
            )}

            {/* course tabs */}
            <div role="tablist" aria-label={t("Courses")} className="mb-5 flex gap-2 overflow-x-auto pb-1">
                {courses.map((c) => {
                    const active = c.id === course;
                    return (
                        <button key={c.id} type="button" role="tab" aria-selected={active} onClick={() => setCourse(c.id)}
                            className={`inline-flex flex-shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition ${active ? "border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/25" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"}`}>
                            <c.icon className="h-4 w-4" /> {c.courseName}
                            {c.draft && <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-white/20" : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"}`}>{t("Draft")}</span>}
                        </button>
                    );
                })}
            </div>

            {currentOutlineError || (loaded && !course) ? null : !ready ? (
                <div className="flex justify-center py-14 sm:py-24"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : (
                <>
                    <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">{t("{{n}} of {{total}} lessons have a video", { n: withVideo, total })}</p>
                    {total === 0 ? <EmptyState Icon={Film} title={t("This course has no lessons yet")} /> : (
                        <div className="space-y-6">
                            {outline.sections.map((section, si) => (
                                <section key={section.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                                    <h2 className="border-b border-gray-100 bg-gray-50/70 px-4 py-3 text-sm font-bold text-gray-900 dark:border-gray-800 dark:bg-gray-800/40 dark:text-white">
                                        <span className="mr-2 text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600 dark:text-sky-400">{section.label ? t(section.label) : ""}</span>{t(section.title)}
                                    </h2>
                                    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {section.lessons.map((lesson, li) => {
                                            const number = firstNumber[si] + li;
                                            const mine = rows.filter((v) => v.lessonId === lesson.id);
                                            const approved = mine.find((v) => v.status === "approved");
                                            const pending = mine.filter((v) => v.status === "pending");
                                            const rejected = !pending.length && mine.find((v) => v.status === "rejected" && (!approved || new Date(v.createdAt) > new Date(approved.createdAt)));
                                            const src = approved?.url || lesson.video;
                                            return (
                                                <li key={lesson.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
                                                    <button type="button" disabled={!src} onClick={() => setWatching({ src, title: lesson.title })}
                                                        aria-label={src ? t("Watch: {{title}}", { title: lesson.title }) : t("No video")}
                                                        className={`flex h-12 w-20 flex-shrink-0 items-center justify-center rounded-lg ${src ? "bg-gradient-to-br from-slate-900 to-blue-950 text-white hover:from-blue-900" : "bg-gray-100 text-gray-400 dark:bg-gray-800"}`}>
                                                        {src ? <PlayCircle className="h-6 w-6" /> : <Film className="h-5 w-5" />}
                                                    </button>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="font-semibold text-gray-900 dark:text-white"><span className="mr-1.5 text-gray-400">{number}.</span>{t(lesson.title)}</p>
                                                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                            {approved ? (
                                                                <Badge tone="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"><CheckCircle2 className="mr-1 h-3 w-3" /> {t("Approved video")} · {fileSize(approved.file.size)}</Badge>
                                                            ) : lesson.video ? (
                                                                <Badge tone="bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"><Film className="mr-1 h-3 w-3" /> {t("Built-in video")}</Badge>
                                                            ) : (
                                                                <Badge tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">{t("No video")}</Badge>
                                                            )}
                                                            {pending.map((v) => (
                                                                <span key={v._id} className="inline-flex items-center gap-1">
                                                                    <Badge tone="bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"><Clock className="mr-1 h-3 w-3" /> {admin ? t("Waiting for approval · {{name}}", { name: v.uploadedBy?.fullName || "" }) : t("Waiting for approval")}</Badge>
                                                                    <button type="button" onClick={() => setWatching({ src: v.url, title: lesson.title })} className="text-xs font-semibold text-blue-600 hover:underline dark:text-sky-400">{t("Watch")}</button>
                                                                    {!admin && <button type="button" onClick={() => remove(v, t("Withdraw this video?"))} className="text-xs font-semibold text-red-600 hover:underline">{t("Withdraw")}</button>}
                                                                </span>
                                                            ))}
                                                            {rejected && <Badge tone="bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"><XCircle className="mr-1 h-3 w-3" /> {t("Not approved")}</Badge>}
                                                        </div>
                                                        {rejected?.review?.note && <p className="mt-1.5 text-xs text-red-700 dark:text-red-300">{t("Admin's note:")} {rejected.review.note}</p>}
                                                    </div>
                                                    <div className="flex flex-shrink-0 items-center gap-2">
                                                        <UploadVideo course={course} lesson={lesson} admin={admin} replace={Boolean(src)} onDone={done} />
                                                        {admin && approved && (
                                                            <button type="button" onClick={() => remove(approved, t("Remove this video from the lesson?"))} title={t("Remove video")} aria-label={t("Remove video")} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
                                                        )}
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </section>
                            ))}
                        </div>
                    )}
                </>
            )}

            {watching && (
                <Modal title={t(watching.title)} Icon={PlayCircle} onClose={() => setWatching(null)} wide>
                    <Player src={watching.src} title={watching.title} />
                </Modal>
            )}
        </Page>
    );
};

export default CourseVideos;
