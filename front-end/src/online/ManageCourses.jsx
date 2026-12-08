import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarCheck, Eye, ExternalLink, Loader2, Pencil, PlaySquare, Plus, Trash2, Users, ClipboardList, Award, ShieldCheck, PlayCircle, UserPlus, Ban, RotateCcw, Globe2, FilePen, UserRoundCheck, TriangleAlert } from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { APPROVAL, AVAILABILITY, Badge, CATEGORY_TONES, FormField, ScheduleLine, dateLabel, durationLabel, inputClass, priceLabel, teacherNames } from "./onlineKit.jsx";
import { useT, quiet } from "../i18n/online.js";
import { CourseCover } from "./components/OnlineCourseCard.jsx";
import { confirmDialog } from "../components/ConfirmDialog.jsx";
import { deleteCourse } from "../components/deleteCourse.js";
import { Modal, modalActions, secondaryButton } from "./teachingKit.jsx";

// Where a course stands: published (students see it), draft (hidden, still being prepared) or cancelled
const phaseOf = (course) => (course.cancelled?.at ? "cancelled" : course.published ? "published" : "draft");
const PHASES = {
    published: { label: "Published", Icon: Globe2, tone: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300", dot: "bg-blue-500" },
    draft: { label: "Draft", Icon: FilePen, tone: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300", dot: "bg-gray-400" },
    cancelled: { label: "Cancelled", Icon: Ban, tone: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300", dot: "bg-red-500" }
};
const PhaseBadge = ({ phase }) => {
    const t = useT();
    const { Icon, tone, label } = PHASES[phase];
    return <Badge tone={tone}><Icon className="mr-1 h-3.5 w-3.5" />{t(label)}</Badge>;
};

// Admins: cancel a course, with an optional reason that its students and teachers are told
const CancelCourse = ({ course, onClose, onDone }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);
    const people = course.stats.pending + course.stats.approved;
    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await OnlineRequest(`/manage/courses/${course._id}/cancel`, { method: "PATCH", body: { cancelled: true, reason } });
        setBusy(false);
        onDone(res);
    };
    return (
        <Modal title={t("Cancel this course?")} subtitle={quiet(course.title)} Icon={Ban} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <ul className="space-y-2 rounded-2xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200">
                    <li className="flex gap-2"><Ban className="mt-0.5 h-4 w-4 flex-shrink-0" /> {t("It is hidden from Available courses and closed to applications.")}</li>
                    <li className="flex gap-2"><Users className="mt-0.5 h-4 w-4 flex-shrink-0" /> {people ? t("{{n}} student(s) and its teachers get a notification.", { n: people }) : t("Its teachers get a notification.")}</li>
                    <li className="flex gap-2"><RotateCcw className="mt-0.5 h-4 w-4 flex-shrink-0" /> {t("Nothing is deleted: you can restore it later as a draft.")}</li>
                </ul>
                <FormField label={t("Reason (optional)")} hint={t("Shown to the students in the notification")}>
                    <textarea rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} className={`${inputClass} resize-y`} placeholder={t("e.g. Not enough students applied; the next run starts in March.")} />
                </FormField>
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Keep the course")}</button>
                    <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700 disabled:opacity-60">
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />} {t("Cancel course")}</button>
                </div>
            </form>
        </Modal>
    );
};

// Admins: who teaches the course
const AssignedBox = ({ course }) => {
    const t = useT();
    if (!course.teachers.length) return (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/70 px-3.5 py-2.5 dark:border-amber-800 dark:bg-amber-950/20">
            <TriangleAlert className="h-4 w-4 flex-shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="flex-1 text-sm font-medium text-amber-900 dark:text-amber-200">{t("No teacher assigned yet")}</span>
            <Link to="/online/teachers" className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"><UserPlus className="h-3.5 w-3.5" /> {t("Assign a teacher")}</Link>
        </div>
    );
    return (
        <div className="mt-3 rounded-xl border border-gray-200/80 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/40">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
                <UserRoundCheck className="h-3.5 w-3.5" /> {t("Assigned to")}
            </p>
            <ul className="flex flex-wrap gap-2">
                {course.teachers.map((teacher) => (
                        <li key={teacher._id}>
                            <Link to={`/online/teachers/${teacher._id}`} title={t("Open the teacher's profile")}
                                className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white py-1.5 pl-1.5 pr-3 transition hover:border-blue-300 hover:shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:hover:border-blue-700">
                                <Avatar user={teacher} size="sm" />
                                <span className="min-w-0 leading-tight">
                                    <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{teacher.fullName || `${teacher.firstName} ${teacher.lastName || ""}`.trim()}</span>
                                    <span className="mt-0.5 block text-[11px] text-gray-500 dark:text-gray-400">{t("Teacher")}</span>
                                </span>
                            </Link>
                        </li>
                ))}
            </ul>
        </div>
    );
};

// Online → Courses: teachers start courses from the academy's catalog and send them for approval;
// admins approve, publish, edit and delete them. With their statistics.
const ManageCourses = () => {
    const t = useT();
    const { user, OnlineRequest } = useApi();
    const { state } = useLocation();
    const [courses, setCourses] = useState(null);
    const [message, setMessage] = useState(state?.message ? { ok: true, text: state.message } : null);
    const [waitingOnly, setWaitingOnly] = useState(false);
    const [tab, setTab] = useState("published");
    const [cancelling, setCancelling] = useState(null);
    const [round, setRound] = useState(0);
    const live = useLiveRound();
    const isAdmin = user?.role === "admin";

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/manage/courses", { method: "GET" }).then((res) => !cancelled && setCourses((old) => res.data || old || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [round, live]);

    const act = async (promise) => {
        const res = await promise;
        setMessage({ ok: res.success, text: res.message });
        if (res.success) setRound((n) => n + 1);
    };
    const restore = (course) => act(OnlineRequest(`/manage/courses/${course._id}/cancel`, { method: "PATCH", body: { cancelled: false } }));
    const togglePublish = (course) => act(OnlineRequest(`/manage/courses/${course._id}/publish`, { method: "PATCH", body: { published: !course.published } }));
    const remove = async (course) => {
        const count = course.stats.pending + course.stats.approved + course.stats.rejected + course.stats.withdrawn;
        const ok = await confirmDialog({
            title: t("Delete \"{{title}}\"?", { title: quiet(course.title) }),
            message: `${count ? t("Its {{n}} application(s), lessons and attendance are deleted too.", { n: count }) : t("Its lessons and attendance are deleted too.")} ${t("This cannot be undone.")}${!course.cancelled?.at ? ` ${t("To keep its history, cancel the course instead.")}` : ""}`,
            confirmLabel: t("Delete course"), tone: "danger"
        });
        if (ok) act(deleteCourse(OnlineRequest, `/manage/courses/${course._id}`, "online"));
    };

    const waiting = (courses || []).filter((c) => c.approval?.status === "pending").length;
    // Courses waiting for approval first
    const counts = { published: 0, draft: 0, cancelled: 0 };
    for (const c of courses || []) counts[phaseOf(c)] += 1;
    // Waiting for approval first, then published, drafts and cancelled at the end
    const ORDER = { published: 0, draft: 1, cancelled: 2 };
    const shown = (courses || [])
        .filter((c) => (!waitingOnly || c.approval?.status === "pending") && phaseOf(c) === tab)
        .sort((a, b) => (b.approval?.status === "pending") - (a.approval?.status === "pending") || ORDER[phaseOf(a)] - ORDER[phaseOf(b)]);

    return (
        <Page>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">{t("Online program")}</p>
                    <h1 className="mt-1 text-3xl font-extrabold text-gray-900 dark:text-white">{isAdmin ? t("Courses") : t("My courses")}</h1>
                </div>
                {isAdmin && (
                    <Link to="/online/manage/new" className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                        <Plus className="h-4 w-4" /> {t("Start a new course")}</Link>
                )}
            </div>
            {isAdmin && waiting > 0 && (
                <button type="button" onClick={() => { setWaitingOnly((v) => !v); setTab("draft"); }} aria-pressed={waitingOnly}
                    className="flex w-full items-center gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-left text-sm text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                    <ShieldCheck className="h-5 w-5 flex-shrink-0" />
                    <span className="flex-1 font-semibold">{waiting === 1 ? t("1 course is waiting for your approval") : t("{{n}} courses are waiting for your approval", { n: waiting })}</span>
                    <span className="font-semibold underline">{waitingOnly ? t("Show all") : t("Show them")}</span>
                </button>
            )}
            {courses?.length > 0 && (
                <div role="tablist" aria-label={t("Course status")} className="flex gap-1 overflow-x-auto rounded-2xl border border-gray-200/80 bg-white p-1.5 dark:border-gray-800 dark:bg-gray-900">
                    {Object.entries(PHASES).map(([key, p]) => [key, p.label, p.Icon, p.dot]).map(([key, label, Icon, dot]) => (
                        <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                            className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === key ? "bg-gray-900 text-white shadow-md dark:bg-white dark:text-gray-900" : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"}`}>
                            <Icon className="h-4 w-4" /> {t(label)}
                            <span className={`inline-flex min-w-[1.5rem] items-center justify-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-bold ${tab === key ? "bg-white/20 dark:bg-gray-900/10" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"}`}>
                                {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}{counts[key]}
                            </span>
                        </button>
                    ))}
                </div>
            )}
            {message && <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"}`}>{message.text}</p>}

            {!courses ? (
                <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : !courses.length ? (
                <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800">
                    <EmptyState Icon={BookOpen} title={t("No online courses yet")} text={isAdmin ? t("Start a course from the academy's catalog, or approve a teacher's course.") : t("An admin assigns you to the courses you teach. They appear here as soon as you are assigned.")}
                        action={isAdmin && <Link to="/online/manage/new" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">{t("Start a new course")}</Link>} />
                </div>
            ) : (
                <ul className="space-y-4">
                    {!shown.length && (
                        <li className="rounded-2xl border border-dashed border-gray-300 p-6 sm:p-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                            {tab === "cancelled" ? t("No cancelled courses") : tab === "draft" ? t("No drafts") : t("No published courses")}
                        </li>
                    )}
                    {shown.map((course) => {
                        const phase = phaseOf(course);
                        const isCancelled = phase === "cancelled";
                        return (
                        <li key={course._id} className={`relative overflow-hidden rounded-2xl border bg-white p-5 dark:bg-gray-900 ${isCancelled ? "border-red-200 dark:border-red-900/60" : "border-gray-200/80 dark:border-gray-800"}`}>
                            <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${PHASES[phase].dot}`} />
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                                {/* the course card's picture (the cover, or the generated one) */}
                                <CourseCover course={{ ...course, coverImage: course.coverImage ? `/uploads/course-images/${course.coverImage}` : "" }} className={`w-full flex-shrink-0 rounded-2xl sm:w-48 ${isCancelled ? "opacity-60 grayscale" : ""}`} />
                                <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap gap-2">
                                        <Badge tone={CATEGORY_TONES[course.category]}>{t(course.category)}</Badge>
                                        {!isCancelled && <Badge tone={AVAILABILITY[course.availability].tone}>{AVAILABILITY[course.availability].label}</Badge>}
                                        {!isCancelled && course.approval?.status && course.approval.status !== "approved"
                                            ? <Badge tone={APPROVAL[course.approval.status].tone}>{APPROVAL[course.approval.status].label}</Badge>
                                            : <PhaseBadge phase={phase} />}
                                    </div>
                                    <h2 className="mt-3 text-lg font-bold text-gray-900 dark:text-white">{quiet(course.title)}</h2>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">{priceLabel(course.price)} · {durationLabel(course)} · {t(course.level)}{!isAdmin && ` · ${teacherNames(course.teachers)}`}</p>
                                    <div className="mt-2"><ScheduleLine schedule={course.schedule} /></div>
                                    {isCancelled && (
                                        <p className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200">
                                            <Ban className="mt-0.5 h-4 w-4 flex-shrink-0" />
                                            <span>{t("Cancelled on {{date}}", { date: dateLabel(course.cancelled.at) })}{course.cancelled.reason ? ` · ${course.cancelled.reason}` : ""}</span>
                                        </p>
                                    )}
                                    {isAdmin && <AssignedBox course={course} />}
                                </div>
                                <dl className="grid grid-cols-4 gap-3 text-center lg:w-80">
                                    {[[Eye, "Views", course.stats.views], [ClipboardList, "Pending", course.stats.pending], [Users, "Enrolled", course.stats.approved], [Award, "Completed", course.stats.completions]].map(([Icon, label, value]) => (
                                        <div key={label} className="rounded-xl bg-gray-50 dark:bg-gray-800/60 p-2">
                                            <Icon className="mx-auto h-4 w-4 text-gray-400" />
                                            <dd className="text-lg font-bold text-gray-900 dark:text-white">{value}</dd>
                                            <dt className="text-[11px] text-gray-500 dark:text-gray-400">{t(label)}</dt>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                            <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 dark:border-gray-800 pt-4">
                                {/* Admins edit the course; teachers go straight to their work in it (the course editor is admin-only) */}
                                {isAdmin ? (course.approval?.status === "pending"
                                    ? <Link to={`/online/manage/${course._id}`} className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-sm font-semibold text-white hover:bg-amber-600"><ShieldCheck className="h-4 w-4" /> {t("Review")}</Link>
                                    : <Link to={`/online/manage/${course._id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"><Pencil className="h-4 w-4" /> {t("Edit")}</Link>
                                ) : !isCancelled && <Link to={`/online/teach/${course._id}`} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.98]"><PlayCircle className="h-4 w-4" /> {t("Start")} <ArrowRight className="h-4 w-4" /></Link>}
                                {!isCancelled && [[PlaySquare, "Lessons & videos", "/online/lessons"], [Users, "Students", "/online/students"], [CalendarCheck, "Attendance", "/online/attendance"]].map(([Icon, label, to]) => (
                                    <Link key={to} to={`${to}?course=${course._id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"><Icon className="h-4 w-4" /> {t(label)}</Link>
                                ))}
                                {isAdmin && !isCancelled && (!course.approval?.status || course.approval.status === "approved") && (
                                    <button type="button" onClick={() => togglePublish(course)} disabled={!course.published && !course.teachers.length} title={!course.published && !course.teachers.length ? t("Assign a teacher before publishing the course") : undefined} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50">
                                        {course.published ? t("Unpublish") : t("Publish")}
                                    </button>
                                )}
                                {course.published && <Link to={`/online/courses/${course.slug}`} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"><ExternalLink className="h-4 w-4" /> {t("View page")}</Link>}
                                {isAdmin && <Link to={`/online/applications?course=${course._id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"><ClipboardList className="h-4 w-4" /> {t("Applications")}</Link>}
                                {isAdmin && (isCancelled
                                    ? <button type="button" onClick={() => restore(course)} className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"><RotateCcw className="h-4 w-4" /> {t("Restore")}</button>
                                    : <button type="button" onClick={() => setCancelling(course)} className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-amber-200 px-3 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50 dark:border-amber-900 dark:text-amber-300 dark:hover:bg-amber-950/30"><Ban className="h-4 w-4" /> {t("Cancel course")}</button>)}
                                {isAdmin && <button type="button" onClick={() => remove(course)} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /> {t("Delete")}</button>}
                            </div>
                        </li>
                        );
                    })}
                </ul>
            )}
            {cancelling && <CancelCourse course={cancelling} onClose={() => setCancelling(null)} onDone={(res) => { setCancelling(null); setMessage({ ok: res.success, text: res.message }); if (res.success) setRound((n) => n + 1); }} />}
        </Page>
    );
};

export default ManageCourses;
