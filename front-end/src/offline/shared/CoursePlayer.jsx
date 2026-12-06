import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Clock, FileText, X } from "lucide-react";

import CourseHeader from "./CourseHeader.jsx";
import CourseSidebar from "./CourseSidebar.jsx";
import VideoPlayer from "./VideoPlayer.jsx";
import { embedUrl } from "../../online/teachingKit.jsx";
import { themeStyle } from "./themes.js";
import { courses } from "../courses.js";
import { useProgress } from "../../context/progress.context.jsx";
import LessonGate from "../components/LessonGate.jsx";
import { LessonAdBreak, useAdsEnabled } from "../../components/ads/ads.jsx";
import Recommendations from "../../components/Recommendations.jsx";
import { useT } from "../../i18n/online.js";
import { LessonDocuments } from "../../online/LessonMaterials.jsx";

const formatTime = (value) =>
    `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;

const trackMouse = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
};

const CoursePlayer = ({ course }) => {
    const t = useT();
    const allLessons = course.sections.flatMap((section) => section.lessons);

    const videoRef = useRef(null);
    const videoFrameRef = useRef(null);
    const [activeLessonId, setActiveLessonId] = useState(allLessons[0].id);
    const [expandedSectionId, setExpandedSectionId] = useState(course.sections[0].id);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    // Phones and tablets: the outline opens as a panel over the page (the side column is for wide screens)
    const [isOutlineOpen, setIsOutlineOpen] = useState(false);
    useEffect(() => {
        if (!isOutlineOpen) return;
        const onKey = (e) => e.key === "Escape" && setIsOutlineOpen(false);
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOutlineOpen]);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [videoProgress, setVideoProgress] = useState(0);
    const [currentTime, setCurrentTime] = useState("0:00");
    const [duration, setDuration] = useState("0:00");
    const [resumed, setResumed] = useState(false);
    // Videos teachers uploaded and an admin approved: which lessons have one (sidebar icons), and the address of each
    // lesson's video once the learner is allowed to open it
    const [uploadedLessons, setUploadedLessons] = useState(() => new Set());
    const [uploaded, setUploaded] = useState({});
    // How long each lesson's video plays, in seconds: uploaded videos (measured on the server) and direct MP4 / WebM links (measured here)
    const [seconds, setSeconds] = useState({});
    // Learners without a paid plan see an ad before each video; this is the lesson whose ad they have closed
    const [adClosedFor, setAdClosedFor] = useState(null);

    // Progress is saved per course on the server (see context/progress.context.jsx)
    // created courses (Offline → Courses) carry their id; the built-in ones are found in the catalog
    const courseId = course.id || courses.find((c) => c.courseLink === course.basePath)?.id;
    const { loaded, records, markComplete, unmarkComplete, setLastLesson } = useProgress();
    const record = records[courseId];
    const completedLessons = new Set(record?.completedLessons || []);

    // Once progress has loaded, reopen the lesson the learner was on last time
    if (loaded && !resumed) {
        setResumed(true);
        if (record?.lastLessonId && allLessons.some((lesson) => lesson.id === record.lastLessonId)) {
            setActiveLessonId(record.lastLessonId);
            setExpandedSectionId(course.sections.find((s) => s.lessons.some((l) => l.id === record.lastLessonId))?.id);
        }
    }

    useEffect(() => {
        if (!courseId) return;
        let cancelled = false;
        fetch(`/api/course-videos/lessons/${courseId}`).then((r) => r.json()).then((res) => {
            if (cancelled || !res.success) return;
            setUploadedLessons(new Set(res.data));
            if (res.durations) setSeconds((current) => ({ ...res.durations, ...current }));
        }).catch(() => {});
        return () => { cancelled = true; };
    }, [courseId]);

    // Direct video links (MP4 / WebM): the browser reads just the start of the file to learn its length.
    // YouTube, Vimeo and Drive do not tell their length without their own keys: those keep the teacher's time.
    useEffect(() => {
        const probes = allLessons.filter((l) => l.link?.provider === "file" && l.link.id).map((lesson) => {
            const video = document.createElement("video");
            video.preload = "metadata";
            video.muted = true;
            video.onloadedmetadata = () => {
                if (Number.isFinite(video.duration) && video.duration > 0) setSeconds((current) => (current[lesson.id] ? current : { ...current, [lesson.id]: Math.round(video.duration) }));
                video.removeAttribute("src");
                video.load();
            };
            video.src = lesson.link.id;
            return video;
        });
        return () => probes.forEach((video) => { video.onloadedmetadata = null; video.removeAttribute("src"); video.load(); });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [course]);
    // "4:05", "1:02:09"
    const durationOf = (lesson) => {
        const s = seconds[lesson.id];
        if (!s) return "";
        const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
        return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
    };
    const hasVideo = (lesson) => Boolean(lesson.video || lesson.link) || uploadedLessons.has(lesson.id);

    // Opening a lesson the plan allows saves the resume point (the first one also starts the course)
    const rememberLesson = (result) => {
        const video = result?.video || null;
        if (video !== (uploaded[activeLessonId] || null)) setUploaded((current) => ({ ...current, [activeLessonId]: video }));
        if (courseId && record?.lastLessonId !== activeLessonId) setLastLesson(courseId, activeLessonId);
    };

    const activeLesson = allLessons.find((lesson) => lesson.id === activeLessonId) || allLessons[0];
    const activeSection = course.sections.find((section) =>
        section.lessons.some((lesson) => lesson.id === activeLesson.id)
    );
    const activeIndex = allLessons.findIndex((lesson) => lesson.id === activeLesson.id);
    const previousLesson = allLessons[activeIndex - 1];
    const nextLesson = allLessons[activeIndex + 1];
    const courseProgress = Math.min(100, Math.round((completedLessons.size / allLessons.length) * 100));
    const isCompleted = completedLessons.has(activeLesson.id);
    const LessonComponent = activeLesson.component;
    // the uploaded video plays first; then a direct MP4 / WebM link; YouTube, Vimeo and Drive links use their own player
    const linkEmbed = !uploadedLessons.has(activeLesson.id) && !uploaded[activeLesson.id] ? embedUrl(activeLesson.link) : null;
    const videoSrc = uploaded[activeLesson.id] || activeLesson.video || (activeLesson.link?.provider === "file" ? activeLesson.link.id : null);
    const adsEnabled = useAdsEnabled(courseId);
    const adBreak = adsEnabled && Boolean(videoSrc) && adClosedFor !== activeLesson.id;
    const presentationLink = LessonComponent && course.presentation !== false ? `${course.basePath}/presentation/${activeLesson.slug}` : null;

    // The server decides when a lesson may be marked done (opened through the plan check, enough time spent);
    // its reason is shown under the button for a few seconds
    const [completionNote, setCompletionNote] = useState(null);
    const explain = (res) => {
        if (!res || res.success || !res.message) return;
        setCompletionNote({ lessonId: activeLesson.id, text: res.message });
        window.setTimeout(() => setCompletionNote((note) => (note?.text === res.message ? null : note)), 6000);
    };
    const markCompleted = (lessonId, { quiet = false } = {}) => {
        if (courseId && !completedLessons.has(lessonId)) markComplete(courseId, lessonId).then((res) => !quiet && explain(res));
    };

    const toggleCompleted = () => {
        if (!courseId) return;
        if (isCompleted) unmarkComplete(courseId, activeLesson.id);
        else markComplete(courseId, activeLesson.id).then(explain);
    };

    const selectLesson = (lesson) => {
        // changing to another lesson brings the ad break back before its video
        if (lesson.id !== activeLessonId) setAdClosedFor(null);
        setActiveLessonId(lesson.id);
        setIsPlaying(false);
        setVideoProgress(0);
        setCurrentTime("0:00");
        setDuration("0:00");

        const section = course.sections.find((item) => item.lessons.some(({ id }) => id === lesson.id));
        if (section) setExpandedSectionId(section.id);

        window.requestAnimationFrame(() =>
            videoFrameRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
        );
    };

    const toggleSection = (sectionId) => setExpandedSectionId((current) => (current === sectionId ? null : sectionId));

    const togglePlay = async () => {
        if (!videoRef.current) return;
        if (videoRef.current.paused) await videoRef.current.play();
        else videoRef.current.pause();
    };

    const seek = (event) => {
        if (videoRef.current?.duration)
            videoRef.current.currentTime = (Number(event.target.value) / 100) * videoRef.current.duration;
    };

    const skip = (seconds) => {
        if (videoRef.current)
            videoRef.current.currentTime = Math.max(
                0,
                Math.min(videoRef.current.duration || 0, videoRef.current.currentTime + seconds)
            );
    };

    const toggleMute = () => {
        if (videoRef.current) {
            videoRef.current.muted = !videoRef.current.muted;
            setIsMuted(videoRef.current.muted);
        }
    };

    const goToNext = () => {
        if (!nextLesson) return;
        markCompleted(activeLesson.id, { quiet: true });
        selectLesson(nextLesson);
    };

    const toggleButtonClass = (active) =>
        `p-2.5 rounded-lg border transition ${active
            ? "bg-(--tint) dark:bg-(--tint-dark) border-(--solid)/30 text-(--ink) dark:text-(--ink-dark)"
            : "border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60"
        }`;

    return (
        <div
            style={themeStyle(course.theme)}
            className="min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-6 sm:p-6 lg:p-8"
        >
            <CourseHeader
                course={course}
                progress={courseProgress}
                onToggleSidebar={() => (window.matchMedia("(min-width: 1024px)").matches ? setIsSidebarOpen((open) => !open) : setIsOutlineOpen(true))}
            />

            {/* Phones and tablets: the course outline as a panel from the left */}
            {isOutlineOpen && (
                <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label={t("Course outline")}>
                    <button type="button" aria-label={t("Close")} onClick={() => setIsOutlineOpen(false)} className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" />
                    <div className="absolute inset-y-0 left-0 flex w-[86vw] max-w-sm flex-col bg-white shadow-2xl dark:bg-slate-900">
                        <button type="button" onClick={() => setIsOutlineOpen(false)} aria-label={t("Close")} className="absolute right-3 top-3 z-10 rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                            <X size={18} />
                        </button>
                        <CourseSidebar
                            sections={course.sections}
                            activeLessonId={activeLesson.id}
                            expandedSectionId={expandedSectionId}
                            onToggleSection={toggleSection}
                            onSelectLesson={(lesson) => { selectLesson(lesson); setIsOutlineOpen(false); }}
                            progress={courseProgress}
                            completedLessons={completedLessons}
                            hasVideo={hasVideo}
                            durationOf={durationOf}
                        />
                    </div>
                </div>
            )}

            <div className="flex items-start gap-6 px-3 py-4 sm:px-0 sm:py-6">
                {isSidebarOpen && (
                    <aside className="hidden lg:flex w-80 shrink-0 sticky top-6 h-[calc(100dvh-3rem)] max-h-[calc(100dvh-3rem)] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                        <CourseSidebar
                            sections={course.sections}
                            activeLessonId={activeLesson.id}
                            expandedSectionId={expandedSectionId}
                            onToggleSection={toggleSection}
                            onSelectLesson={selectLesson}
                            progress={courseProgress}
                            completedLessons={completedLessons}
                            hasVideo={hasVideo}
                            durationOf={durationOf}
                        />
                    </aside>
                )}

                <main className="flex-1 min-w-0 max-w-4xl mx-auto space-y-6">
                    {/* Breadcrumb */}
                    <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <span>{t("Module")}{" "}
                            {String(activeSection ? course.sections.indexOf(activeSection) + 1 : 1).padStart(2, "0")}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">/</span>
                        <span className="text-slate-700 dark:text-slate-300 font-medium">
                            {t(activeSection?.label)}
                        </span>
                    </div>

                    {/* Lesson hero */}
                    <section className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="flex-1 min-w-0">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-(--ink) dark:text-(--ink-dark) bg-(--tint) dark:bg-(--tint-dark) px-2.5 py-1 rounded-full mb-3">{t("Lesson {{n}} of {{total}}", { n: activeIndex + 1, total: allLessons.length })}
                            </span>
                            {activeLesson.duration && (
                                <span className="ml-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full mb-3">
                                    <Clock size={12} /> {t(activeLesson.duration)}
                                </span>
                            )}

                            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 mb-2">
                                {t(activeLesson.title)}
                            </h2>

                            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">{t("Understand the idea, see it in context, and use it in a small piece of working code.")}</p>
                        </div>

                        <button
                            type="button"
                            onClick={toggleCompleted}
                            aria-pressed={isCompleted}
                            className={`${toggleButtonClass(isCompleted)} shrink-0 inline-flex items-center gap-2 px-4 text-sm font-semibold`}
                        >
                            {isCompleted ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                            {isCompleted ? t("Completed") : t("Mark as complete")}
                        </button>
                        {completionNote?.lessonId === activeLesson.id && !isCompleted && (
                            <p role="status" className="w-full text-xs font-medium text-amber-700 dark:text-amber-300 sm:text-right">{t(completionNote.text)}</p>
                        )}
                    </section>

                    {/* Plans decide which lessons a student may open */}
                    <LessonGate courseId={courseId} lessonId={activeLesson.id} onAllowed={rememberLesson}>
                    <div className="space-y-6">
                    {/* Video */}
                    {adBreak ? <LessonAdBreak key={activeLesson.id} onDone={() => setAdClosedFor(activeLesson.id)} /> : linkEmbed ? (
                        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-lg">
                            <iframe key={activeLesson.id} src={linkEmbed} title={activeLesson.title} className="absolute inset-0 h-full w-full" loading="lazy"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                        </div>
                    ) : (
                    <VideoPlayer
                        key={`${activeLesson.id}-${uploaded[activeLesson.id] || ""}`}
                        src={videoSrc}
                        title={activeLesson.title}
                        videoRef={videoRef}
                        frameRef={videoFrameRef}
                        isPlaying={isPlaying}
                        isMuted={isMuted}
                        progress={videoProgress}
                        currentTime={currentTime}
                        duration={duration}
                        onTogglePlay={togglePlay}
                        onToggleMute={toggleMute}
                        onSeek={seek}
                        onSkip={skip}
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => setIsPlaying(false)}
                        onTimeUpdate={() => {
                            setCurrentTime(formatTime(videoRef.current.currentTime));
                            setVideoProgress((videoRef.current.currentTime / videoRef.current.duration) * 100 || 0);
                        }}
                        onLoadedMetadata={() => {
                            setDuration(formatTime(videoRef.current.duration));
                            // the playing video's length also goes on its lesson in "Your path"
                            const length = Math.round(videoRef.current.duration);
                            if (Number.isFinite(length) && length > 0) setSeconds((current) => (current[activeLesson.id] === length ? current : { ...current, [activeLesson.id]: length }));
                        }}
                        onEnded={() => {
                            setIsPlaying(false);
                            markCompleted(activeLesson.id);
                        }}
                    />
                    )}

                    {/* Notes */}
                    <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-8">
                        <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
                            <div>
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                    <FileText size={15} /> {t("Lesson notes")}</span>
                                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                                    {t(activeLesson.title)}
                                </h3>
                            </div>

                            {/* Only what the lesson really has: its documents, and a presentation if there is one (never a dead button) */}
                            <div className="flex flex-wrap items-center gap-3">
                                <LessonDocuments key={activeLesson.id} resources={activeLesson.resources} />
                                {presentationLink && (
                                    <Link
                                        to={presentationLink}
                                        className="inline-flex items-center gap-1.5 text-sm font-medium text-(--ink) dark:text-(--ink-dark) hover:brightness-90 dark:hover:brightness-125 hover:underline"
                                    >{t("Open presentation")} <ArrowRight size={15} />
                                    </Link>
                                )}
                            </div>
                        </div>

                        {LessonComponent ? (
                            <div className="max-w-none">
                                <LessonComponent />
                            </div>
                        ) : (
                            <div
                                onMouseMove={trackMouse}
                                className="group relative rounded-2xl p-4 sm:p-6 md:p-8
                                    bg-gradient-to-br from-(--deep) via-(--deep2) to-slate-900
                                    border border-(--accent)/30 shadow-xl overflow-hidden
                                    transition-all duration-300 hover:border-(--accent)/60 hover:shadow-[0_0_30px_rgba(var(--accent-rgb),0.3)]"
                            >
                                {/* Mouse-Following Glowing Border-Trace */}
                                <div
                                    className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-0"
                                    style={{
                                        background: "radial-gradient(220px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(var(--accent-rgb), 0.8), transparent 70%)",
                                        maskImage: "linear-gradient(black, black) content-box, linear-gradient(black, black)",
                                        maskComposite: "exclude",
                                        padding: "2px",
                                        borderRadius: "inherit",
                                    }}
                                />

                                {/* Soft Water-Ripple Wave Effect Under Mouse */}
                                <div
                                    className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-0"
                                    style={{
                                        background: "radial-gradient(250px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(var(--accent-rgb), 0.25), transparent 80%)",
                                    }}
                                />

                                <div className="relative z-10 space-y-5">
                                    {/* Headline */}
                                    <div>
                                        <strong className="block text-base font-bold text-white mb-2 tracking-wide drop-shadow-sm">{t("Keep strengthening your knowledge")}</strong>
                                        <p className="text-sm leading-relaxed text-slate-100/90">{t("The students who progress most are not the ones with the most time;")}<br />{t("they are the ones who make the best use of the time they have.")}<br />{t("Use this moment to strengthen what you have already learned.")}<br />{t("Deep understanding and real skill are built in small moments like this one.")}</p>
                                    </div>

                                    {/* Actionable Advice Box */}
                                    <div className="relative group/box overflow-hidden rounded-xl bg-black/30 border border-(--accent)/25 p-4 backdrop-blur-sm transition-colors hover:border-(--accent)/50">
                                        {/* Subtle Rising Water Glow Layer */}
                                        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-(--accent)/20 via-(--accent2)/10 to-transparent translate-y-full group-hover/box:translate-y-0 transition-transform duration-500 ease-out z-0" />

                                        <p className="relative z-10 text-xs font-bold text-(--accent) mb-3 tracking-wide">{t("Make this break worthwhile:")}</p>

                                        <ul className="relative z-10 space-y-2.5 text-xs text-slate-100/90">
                                            {[
                                                [t("Recall the last lesson"), t("bringing back from memory what you learned strengthens it far more than simply reading it again.")],
                                                [t("Explain the idea out loud"), t("if you can explain an idea simply to someone else, it shows you have truly understood it.")],
                                                [t("Try the problem yourself first"), t("try to solve it on your own first, then check the answer.")],
                                                [t("Write down one question"), t("the curiosity you show today can become clear understanding tomorrow.")],
                                            ].map(([title, text]) => (
                                                <li key={title} className="flex gap-2.5 items-start group/item">
                                                    <span className="text-(--accent) font-bold transition-transform duration-200 group-hover/item:translate-x-1">→</span>
                                                    <span>
                                                        <strong className="text-white font-semibold">{t(title)}</strong> — {t(text)}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    {/* Mindset Reminder Box */}
                                    <div className="relative rounded-xl bg-amber-500/10 border border-amber-400/30 p-4 transition-colors hover:border-amber-300/50">
                                        <p className="text-xs text-amber-100 leading-relaxed">
                                            <strong className="font-bold text-amber-300 block mb-1">{t("Keep this in mind:")}</strong>{t("Progress does not always show.")}<br />{t("It is built in small, quiet moments — the review you nearly skipped and the question you nearly didn't ask.")}<br />{t("You don't need to know everything perfectly today.")}<br />{t("All you need is to keep showing up, keep learning and keep trying.")}</p>
                                    </div>

                                    {/* Closing Encouragement */}
                                    <div className="pt-1">
                                        <p className="text-sm font-semibold text-(--accent)">{t("Be patient. Keep up your effort. Every small effort builds the knowledgeable person you are becoming. 💙")}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Footer nav */}
                        <div className="flex items-center justify-between gap-4 mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
                            {/* Previous Button (Spin-on-Hover Gradient Border + Water Rise) */}
                            <button
                                disabled={!previousLesson}
                                onClick={() => previousLesson && selectLesson(previousLesson)}
                                className="group relative inline-flex items-center justify-center p-[2px] rounded-xl text-sm font-semibold
                                    overflow-hidden transition-all duration-300
                                    hover:scale-105 hover:shadow-[0_0_30px_rgba(var(--accent-rgb),0.6)]
                                    active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
                            >
                                {/* Animated Conic Border - Only spins on hover */}
                                <span className="absolute inset-[-1000%] bg-[conic-gradient(from_0deg,var(--accent),var(--accent2),var(--solid),var(--accent))]
                                    opacity-0 group-hover:opacity-100 group-hover:animate-[spin_2.5s_linear_infinite]
                                    transition-opacity duration-300" />

                                {/* Static subtle border when not hovered */}
                                <span className="absolute inset-0 rounded-xl border border-slate-300 dark:border-slate-700 group-hover:opacity-0 transition-opacity" />

                                {/* Content Canvas */}
                                <span className="relative flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-slate-900 text-slate-100 dark:bg-slate-950 w-full h-full overflow-hidden z-10">
                                    {/* Water Rising Layer */}
                                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-(--accent)/40 via-(--accent2)/20 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out" />

                                    <ArrowLeft
                                        size={16}
                                        className="relative z-10 transition-transform duration-300 group-hover:-translate-x-1 group-hover:text-(--accent)"
                                    />
                                    <span className="relative z-10 group-hover:text-(--accent) transition-colors">{t("Previous")}</span>
                                </span>
                            </button>

                            {/* Next Button (Interactive Mouse-Glow Follower + Water Effect) */}
                            <button
                                disabled={!nextLesson}
                                onClick={goToNext}
                                onMouseMove={trackMouse}
                                className="group relative inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold
                                    text-white bg-slate-900 border border-(--accent)/30 overflow-hidden
                                    shadow-[0_0_15px_rgba(var(--accent-rgb),0.2)]
                                    transition-all duration-300
                                    hover:border-(--accent) hover:shadow-[0_0_35px_rgba(var(--accent-rgb),0.7)]
                                    hover:scale-105 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
                            >
                                {/* Interactive Mouse-Tracking Fluid Glow */}
                                <span
                                    className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-0"
                                    style={{
                                        background: "radial-gradient(180px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(var(--accent-rgb), 0.45), rgba(147, 51, 234, 0.3), transparent 80%)",
                                    }}
                                />

                                {/* Liquid Water Arise Effect */}
                                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-(--accent)/30 via-(--solid)/20 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out z-0" />

                                {/* Shimmer Wave Pass */}
                                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-in-out z-0" />

                                <span className="relative z-10 tracking-wide">{t("Next lesson")}</span>
                                <ArrowRight
                                    size={16}
                                    className="relative z-10 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-(--accent)"
                                />
                            </button>
                        </div>
                    </article>
                    <Recommendations limit={2} title={t("What to learn next")} exclude={courseId} />
                    </div>
                    </LessonGate>
                </main>
            </div>
        </div>
    );
};

export default CoursePlayer;
