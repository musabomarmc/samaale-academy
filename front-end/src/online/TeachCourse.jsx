import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    ArrowLeft, ArrowRight, Award, CalendarCheck, ClipboardCheck, ListChecks, CalendarClock, CalendarPlus, ExternalLink, Loader2, MessagesSquare,
    PlaySquare, Radio, Repeat, Users
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { Page } from "../components/DashboardKit.jsx";
import { CourseCover } from "./components/OnlineCourseCard.jsx";
import { CATEGORY_TONES, Badge, durationLabel, dateLabel } from "./onlineKit.jsx";
import { whenText } from "./teachingKit.jsx";
import CoursePlan from "./components/CoursePlan.jsx";
import { useT, quiet, verbatim } from "../i18n/online.js";

// ---------- the next class from the timetable (Somalia time, UTC+3) ----------

const JS_DAY = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const toMinutes = (hhmm) => {
    const [h, m] = String(hhmm || "").split(":").map(Number);
    return Number.isFinite(h) ? h * 60 + (m || 0) : null;
};
// slots: [{ days, start, end }] → the soonest { offset (days from today), start, end, now (running) }
const nextClass = (slots, nowMs) => {
    const somali = new Date(nowMs + 3 * 3600000);
    const today = somali.getUTCDay();
    const nowMin = somali.getUTCHours() * 60 + somali.getUTCMinutes();
    let best = null;
    for (const slot of slots) {
        const start = toMinutes(slot.start);
        const end = toMinutes(slot.end) ?? (start === null ? null : start + 60);
        if (start === null) continue;
        for (let offset = 0; offset < 8; offset += 1) {
            const day = (today + offset) % 7;
            if (!(slot.days || []).some((d) => JS_DAY[d] === day)) continue;
            if (offset === 0 && nowMin >= end) continue;
            const score = offset * 1440 + start;
            if (!best || score < best.score) best = { ...slot, offset, score, day: Object.keys(JS_DAY).find((d) => JS_DAY[d] === day), now: offset === 0 && nowMin >= start && nowMin < end };
            break;
        }
    }
    return best;
};

const Stat = ({ Icon, label, value, tone }) => (
    <div className="flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
        <span>
            <span className="block text-xl font-extrabold tabular-nums text-gray-900 dark:text-white">{value}</span>
            <span className="block text-xs text-gray-500 dark:text-gray-400">{label}</span>
        </span>
    </div>
);

const Tile = ({ to, Icon, title, text, tone, badge, external }) => {
    const body = (
        <>
            <span className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-110 ${tone}`}><Icon className="h-6 w-6" /></span>
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-bold text-gray-900 dark:text-white">{title}{badge}</span>
                <span className="mt-0.5 block text-sm text-gray-500 dark:text-gray-400">{text}</span>
            </span>
            {external ? <ExternalLink className="h-4 w-4 text-gray-300 group-hover:text-blue-600" /> : <ArrowRight className="h-4 w-4 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />}
        </>
    );
    const className = "group flex items-center gap-4 rounded-2xl border border-gray-200/80 bg-white p-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-500/5 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-blue-900";
    return <Link to={to} className={className}>{body}</Link>;
};

// Online → My courses → Start: a teacher's workspace for one course
const TeachCourse = () => {
    const t = useT();
    const { courseId } = useParams();
    const { OnlineRequest } = useApi();
    const [course, setCourse] = useState(undefined);
    const [live, setLive] = useState([]);
    const [lessons, setLessons] = useState(null);
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/manage/courses", { method: "GET" }).then((res) => !cancelled && setCourse((res.data || []).find((c) => c._id === courseId) || null));
        OnlineRequest(`/live?course=${courseId}`, { method: "GET" }).then((res) => !cancelled && setLive(res.data || []));
        OnlineRequest(`/lessons?course=${courseId}`, { method: "GET" }).then((res) => !cancelled && res.success && setLessons(res.data || []));
        // the "next class" and the live buttons move on by themselves
        const timer = setInterval(() => setNow(Date.now()), 60000);
        return () => { cancelled = true; clearInterval(timer); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId]);

    if (course === undefined) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    if (!course) return (
        <Page>
            <p className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-8 text-center text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
                {t("This course was not found, or you are not one of its teachers.")} <Link to="/online/manage" className="font-semibold text-blue-600">{t("Back to my courses")}</Link>
            </p>
        </Page>
    );

    const q = `?course=${course._id}`;
    const s = course.schedule || {};
    const [from, to] = (s.time || "").match(/\d{1,2}:\d{2}/g) || [];
    const slots = [{ days: s.days, start: from, end: to }];
    const next = nextClass(slots, now);
    const upcoming = live.filter((l) => !l.cancelled && l.state !== "ended");
    const openNow = upcoming.find((l) => l.platform === "samaale" && new Date(l.startsAt).getTime() - now < 3600000);
    const cover = { ...course, coverImage: course.coverImage ? `/uploads/course-images/${course.coverImage}` : "" };

    const nextText = !next ? t("No class time set")
        : next.now ? t("Class is on now · until {{end}}", { end: next.end })
            : next.offset === 0 ? t("Today at {{time}}", { time: next.start })
                : next.offset === 1 ? t("Tomorrow at {{time}}", { time: next.start })
                    : t("{{day}} at {{time}}", { day: t(next.day), time: next.start });

    return (
        <Page>
            <Link to="/online/manage" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {t("My courses")}</Link>

            {/* Hero: the course and its next class */}
            <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 text-white shadow-xl">
                <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_20rem]">
                    <div className="flex flex-col gap-5 sm:flex-row">
                        <CourseCover course={cover} className="w-full flex-shrink-0 rounded-2xl ring-1 ring-white/10 sm:w-56" />
                        <div className="min-w-0">
                            <div className="flex flex-wrap gap-2">
                                <Badge tone={CATEGORY_TONES[course.category]}>{t(course.category)}</Badge>
                                <Badge tone="bg-white/10 text-white ring-1 ring-white/15">{t(course.level)} · {durationLabel(course)}</Badge>
                            </div>
                            <h1 className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">{quiet(course.title)}</h1>
                            <div className="mt-3 space-y-1.5 text-sm text-slate-300">
                                {s.days?.length > 0 && <p className="flex items-center gap-2"><Repeat className="h-4 w-4 text-sky-300" /> {s.days.map((d) => t(d)).join(", ")}{s.time ? ` · ${s.time}` : ""}</p>}
                                {s.startDate && <p className="flex items-center gap-2"><CalendarClock className="h-4 w-4 text-sky-300" /> {dateLabel(s.startDate)}{s.endDate ? ` – ${dateLabel(s.endDate)}` : ""}</p>}
                            </div>
                            {course.stats?.approved != null && (
                                <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white/10 px-2.5 py-1 text-sm font-semibold"><Users className="h-4 w-4 text-sky-300" /> {course.stats.approved === 1 ? t("1 student") : t("{{n}} students", { n: course.stats.approved })}</p>
                            )}
                        </div>
                    </div>

                    {/* Next class + the main action */}
                    <div className="flex flex-col justify-between gap-4 rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-300">{t("Next class")}</p>
                            <p className="mt-1.5 flex items-center gap-2 text-xl font-extrabold">
                                {next?.now && <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" /></span>}
                                {nextText}
                            </p>
                        </div>
                        {openNow ? (
                            <Link to={`/online/live/${openNow._id}/room`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500 px-5 py-3 font-bold text-white shadow-lg shadow-red-500/30 transition hover:bg-red-600 active:scale-[0.98]">
                                <Radio className="h-5 w-5" /> {openNow.state === "live" || openNow.startedAt ? t("Open room") : t("Start class")}
                            </Link>
                        ) : (
                            <Link to={`/online/lessons${q}`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500 active:scale-[0.98]">
                                <CalendarPlus className="h-5 w-5" /> {t("Add a live class to a lesson")}
                            </Link>
                        )}
                    </div>
                </div>
            </section>

            {/* Numbers */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat Icon={Users} label={t("Students")} value={course.stats.approved} tone="bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300" />
                <Stat Icon={PlaySquare} label={t("Lessons")} value={lessons ? lessons.length : "…"} tone="bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300" />
                <Stat Icon={Radio} label={t("Live classes coming")} value={upcoming.length} tone="bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-300" />
                <Stat Icon={Award} label={t("Completed")} value={course.stats.completions} tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300" />
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                {/* What to do in the course */}
                <div>
                    <h2 className="mb-3 text-lg font-bold text-gray-900 dark:text-white">{t("Teach")}</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Tile to={`/online/lessons${q}`} Icon={PlaySquare} tone="bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300"
                            title={t("Lessons & videos")} text={t("Each lesson: video, documents and a live class")} />
                        <Tile to={`/online/quizzes${q}`} Icon={ListChecks} tone="bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300"
                            title={t("Quizzes")} text={t("Live quizzes: everyone starts together")} />
                        <Tile to={`/online/assignments${q}`} Icon={ClipboardCheck} tone="bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300"
                            title={t("Assignments")} text={t("Timed or at their own pace, marked automatically")} />
                        <Tile to={`/online/attendance${q}`} Icon={CalendarCheck} tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300"
                            title={t("Attendance")} text={t("Mark who came to today's class")} />
                        <Tile to={`/online/students${q}`} Icon={Users} tone="bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300"
                            title={t("Students")} text={t("{{n}} enrolled · progress and contact", { n: course.stats.approved })} />
                        <Tile to={`/online/forum/${course._id}`} Icon={MessagesSquare} tone="bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300"
                            title={t("Course forum")} text={t("Answer your students' questions")} />
                        {course.published && <Tile to={`/online/courses/${course.slug}`} Icon={ExternalLink} tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                            title={t("Course page")} text={t("What students see before they apply")} />}
                    </div>
                </div>

                {/* Side: the lessons' upcoming live classes (each one is scheduled in its lesson) */}
                <aside className="space-y-6">
                    <section>
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t("Upcoming live classes")}</h2>
                            <Link to={`/online/lessons${q}`} className="text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-sky-400">{t("Lessons")}</Link>
                        </div>
                        {!upcoming.length ? (
                            <div className="rounded-2xl border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                                <CalendarClock className="mx-auto mb-2 h-6 w-6 text-gray-400" />
                                {t("No live classes scheduled")}
                            </div>
                        ) : (
                            <ul className="space-y-2">
                                {upcoming.slice(0, 4).map((l) => (
                                    <li key={l._id}><Link to={`/online/lessons${q}`} className="flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-white p-3 transition hover:border-red-300 dark:border-gray-800 dark:bg-gray-900">
                                        <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${l.state === "live" ? "bg-red-500 text-white" : "bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-300"}`}><Radio className="h-4 w-4" /></span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{verbatim(l.lesson?.title || l.title)}</span>
                                            <span className="block text-xs text-gray-500 dark:text-gray-400">{whenText(l.startsAt)}</span>
                                        </span>
                                    </Link></li>
                                ))}
                            </ul>
                        )}
                    </section>

                </aside>
            </div>

            {/* What the class has learned and what is left: topics 1 … n, ticked after each class */}
            <CoursePlan courseId={course._id} />
        </Page>
    );
};

export default TeachCourse;
