import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Download, Loader2, Search, Users } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, GROUPS, inputClass, rateTone } from "./onlineKit.jsx";
import CourseBackLink from "./components/CourseBackLink.jsx";
import { useT } from "../i18n/online.js";
import ExportLink from "../components/ExportLink.jsx";

// Online → Students: every enrolled (or applying) student, in groups
const Students = () => {
    const t = useT();
    const { user, OnlineRequest } = useApi();
    const [params, setParams] = useSearchParams();
    const [result, setResult] = useState(null);
    const [courses, setCourses] = useState([]);
    const filters = { group: params.get("group") || "", course: params.get("course") || "", q: params.get("q") || "" };
    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/manage/courses", { method: "GET" }).then((res) => !cancelled && setCourses(res.data || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(() => OnlineRequest(`/students${query ? `?${query}` : ""}`, { method: "GET" }).then((res) => !cancelled && setResult(res)), filters.q ? 300 : 0);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query]);

    const setFilter = (key, value) => {
        const next = new URLSearchParams(params);
        if (value) next.set(key, value);
        else next.delete(key);
        setParams(next, { replace: true });
    };
    const counts = result?.counts || {};

    return (
        <Page>
            <CourseBackLink />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">{t("Online program")}</p>
                    <h1 className="mt-1 text-3xl font-extrabold text-gray-900 dark:text-white">{t("Students")}</h1>
                    <p className="mt-1 text-gray-500 dark:text-gray-400">{user?.role === "admin" ? t("Every student in the online courses.") : t("Students in your courses.")}</p>
                </div>
                <ExportLink href={`/api/online/students/export.csv${query ? `?${query}` : ""}`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <Download className="h-4 w-4" /> {t("Export to Excel (CSV)")}</ExportLink>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7">
                {[["", { label: t("Everyone"), hint: t("All groups") }], ...Object.entries(GROUPS)].map(([key, g]) => {
                    const selected = filters.group === key;
                    return (
                        <button key={key || "all"} type="button" onClick={() => setFilter("group", key)} aria-pressed={selected} title={g.hint}
                            className={`rounded-2xl border p-3 text-left transition ${selected ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40" : "border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-gray-300"}`}>
                            <span className="block text-2xl font-extrabold text-gray-900 dark:text-white">{result ? (key ? counts[key] ?? 0 : result.total ?? 0) : "–"}</span>
                            <span className="block text-sm font-semibold text-gray-700 dark:text-gray-300">{t(g.label)}</span>
                            <span className="block text-[11px] leading-tight text-gray-500 dark:text-gray-400">{g.hint}</span>
                        </button>
                    );
                })}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <label className="relative">
                    <span className="sr-only">{t("Search students")}</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input type="search" value={filters.q} onChange={(e) => setFilter("q", e.target.value)} placeholder={t("Name, email or APP-…")} className={`${inputClass} pl-9`} />
                </label>
                <select aria-label={t("Course")} value={filters.course} onChange={(e) => setFilter("course", e.target.value)} className={inputClass}>
                    <option value="">{t("All courses")}</option>
                    {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
            </div>

            {!result ? (
                <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : !result.data?.length ? (
                <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800">
                    <EmptyState Icon={Users} title={t("No students here")} text={query ? t("Try another group or search.") : t("Students appear here once they apply for an online course.")} />
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800">
                    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                        {result.data.map((row) => (
                            <li key={row._id}>
                                <Link to={`/online/students/${row.student._id}`} className="flex flex-col gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 sm:flex-row sm:items-center">
                                    <span className="flex min-w-0 flex-1 items-center gap-3">
                                        <Avatar user={row.student} size="sm" />
                                        <span className="min-w-0">
                                            <span className="block truncate font-semibold text-gray-900 dark:text-white">
                                                {row.student.fullName}{row.student.status === "suspended" && <span className="ml-2 text-xs font-semibold text-red-600">{t("Suspended")}</span>}
                                            </span>
                                            <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{row.course?.title} · <span className="font-mono">{row.code}</span></span>
                                        </span>
                                    </span>
                                    <span className="flex flex-wrap items-center gap-2">
                                        {row.groups.map((g) => <Badge key={g} tone={GROUPS[g].tone}>{GROUPS[g].label}</Badge>)}
                                        <span className={`w-20 text-right text-sm font-bold ${rateTone(row.attendance.rate)}`} title={t("Attendance (present + late, excused not counted)")}>
                                            {row.attendance.rate === null ? t("No classes") : `${row.attendance.rate}%`}
                                        </span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </Page>
    );
};

export default Students;
