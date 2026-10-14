import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpen, Eye, ExternalLink, Loader2, Pencil, Plus, Trash2, Users, ClipboardList, Award, ShieldCheck } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { Page, EmptyState } from "../dashboard/DashboardKit.jsx";
import { APPROVAL, AVAILABILITY, Badge, CATEGORY_TONES, ScheduleLine, priceLabel, teacherNames } from "./onlineKit.jsx";
import { useT, quiet } from "../../i18n/online.js";
import { CourseCover } from "../../components/online/OnlineCourseCard.jsx";

// Online → Courses: teachers start courses from the academy's catalog and send them for approval;
// admins approve, publish, edit and delete them. With their statistics.
const ManageCourses = () => {
    const t = useT();
    const { user, OnlineRequest } = useApi();
    const { state } = useLocation();
    const [courses, setCourses] = useState(null);
    const [message, setMessage] = useState(state?.message ? { ok: true, text: state.message } : null);
    const [waitingOnly, setWaitingOnly] = useState(false);
    const [round, setRound] = useState(0);
    const isAdmin = user?.role === "admin";

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/manage/courses", { method: "GET" }).then((res) => !cancelled && setCourses(res.data || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [round]);

    const act = async (promise) => {
        const res = await promise;
        setMessage({ ok: res.success, text: res.message });
        if (res.success) setRound((n) => n + 1);
    };
    const togglePublish = (course) => act(OnlineRequest(`/manage/courses/${course._id}/publish`, { method: "PATCH", body: { published: !course.published } }));
    const remove = (course) => {
        const count = course.stats.pending + course.stats.approved + course.stats.rejected + course.stats.withdrawn;
        if (!window.confirm(t("Delete \"{{title}}\"?{{v1}} This cannot be undone.", {
            title: course.title,
            v1: count ? ` Its ${count} application(s) will be deleted too.` : ""
        }))) return;
        act(OnlineRequest(`/manage/courses/${course._id}`, { method: "DELETE" }));
    };

    const waiting = (courses || []).filter((c) => c.approval?.status === "pending").length;
    // Courses waiting for approval first
    const shown = (courses || []).filter((c) => !waitingOnly || c.approval?.status === "pending")
        .sort((a, b) => (b.approval?.status === "pending") - (a.approval?.status === "pending"));

    return (
        <Page>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">{t("Online program")}</p>
                    <h1 className="mt-1 text-3xl font-extrabold text-gray-900 dark:text-white">{isAdmin ? t("Courses") : t("My courses")}</h1>
                </div>
                <Link to="/online/manage/new" className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                    <Plus className="h-4 w-4" /> {t("Start a new course")}</Link>
            </div>
            {isAdmin && waiting > 0 && (
                <button type="button" onClick={() => setWaitingOnly((v) => !v)} aria-pressed={waitingOnly}
                    className="flex w-full items-center gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-left text-sm text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                    <ShieldCheck className="h-5 w-5 flex-shrink-0" />
                    <span className="flex-1 font-semibold">{waiting === 1 ? t("1 course is waiting for your approval") : t("{{n}} courses are waiting for your approval", { n: waiting })}</span>
                    <span className="font-semibold underline">{waitingOnly ? t("Show all") : t("Show them")}</span>
                </button>
            )}
            {message && <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"}`}>{message.text}</p>}

            {!courses ? (
                <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : !courses.length ? (
                <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800">
                    <EmptyState Icon={BookOpen} title={t("No online courses yet")} text={isAdmin ? t("Start a course from the academy's catalog, or approve a teacher's course.") : t("Choose one of the academy's courses, add your schedule and send it for approval.")}
                        action={<Link to="/online/manage/new" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">{t("Start a new course")}</Link>} />
                </div>
            ) : (
                <ul className="space-y-4">
                    {shown.map((course) => (
                        <li key={course._id} className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 p-5">
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                                {/* the course card's picture (the cover, or the generated one) */}
                                <CourseCover course={{ ...course, coverImage: course.coverImage ? `/uploads/course-images/${course.coverImage}` : "" }} className="w-full flex-shrink-0 rounded-2xl sm:w-48" />
                                <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap gap-2">
                                        <Badge tone={CATEGORY_TONES[course.category]}>{t(course.category)}</Badge>
                                        <Badge tone={AVAILABILITY[course.availability].tone}>{AVAILABILITY[course.availability].label}</Badge>
                                        {course.approval?.status && course.approval.status !== "approved"
                                            ? <Badge tone={APPROVAL[course.approval.status].tone}>{APPROVAL[course.approval.status].label}</Badge>
                                            : <Badge tone={course.published ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300" : "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300"}>{course.published ? t("Published") : t("Draft")}</Badge>}
                                    </div>
                                    <h2 className="mt-3 text-lg font-bold text-gray-900 dark:text-white">{quiet(course.title)}</h2>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">{priceLabel(course.price)} · {(course.durationWeeks === 1 ? t("1 week") : t("{{n}} weeks", { n: course.durationWeeks }))} · {t(course.level)} · {course.teachers.length ? teacherNames(course.teachers) : t("No teacher assigned")}</p>
                                    <div className="mt-2"><ScheduleLine schedule={course.schedule} /></div>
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
                                {isAdmin && course.approval?.status === "pending"
                                    ? <Link to={`/online/manage/${course._id}`} className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-sm font-semibold text-white hover:bg-amber-600"><ShieldCheck className="h-4 w-4" /> {t("Review")}</Link>
                                    : <Link to={`/online/manage/${course._id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"><Pencil className="h-4 w-4" /> {isAdmin || course.approval?.status !== "approved" ? t("Edit") : t("View")}</Link>}
                                {isAdmin && (!course.approval?.status || course.approval.status === "approved") && (
                                    <button type="button" onClick={() => togglePublish(course)} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800">
                                        {course.published ? t("Unpublish") : t("Publish")}
                                    </button>
                                )}
                                {course.published && <Link to={`/online/courses/${course.slug}`} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"><ExternalLink className="h-4 w-4" /> {t("View page")}</Link>}
                                {isAdmin && <Link to={`/online/applications?course=${course._id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"><ClipboardList className="h-4 w-4" /> {t("Applications")}</Link>}
                                {isAdmin && <button type="button" onClick={() => remove(course)} className="ml-auto inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /> {t("Delete")}</button>}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </Page>
    );
};

export default ManageCourses;
