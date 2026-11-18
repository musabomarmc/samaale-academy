import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Search, SearchX } from "lucide-react";
import PageHero from "../components/PageHero.jsx";
import { useApi } from "../context/api.context.jsx";
import { CATEGORIES, LEVELS, inputClass, priceLabel, durationLabel } from "./onlineKit.jsx";
import { useT, quiet } from "../i18n/online.js";
import OnlineCourseCard, { CourseCover } from "./components/OnlineCourseCard.jsx";

const PRICES = [["", "Any price"], ["0", "Free"], ["25", "Up to $25 a month"], ["50", "Up to $50 a month"], ["100", "Up to $100 a month"]];
const DURATIONS = [["", "Any length"], ["1", "Up to 1 month"], ["3", "Up to 3 months"], ["6", "Up to 6 months"], ["12", "Up to 12 months"]];

// Online → Available courses: scheduled classes open (or soon open) for applications
const AvailableCourses = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [filters, setFilters] = useState({ q: "", category: "", level: "", teacher: "", maxPrice: "", maxMonths: "" });
    const [result, setResult] = useState(null);
    const [catalog, setCatalog] = useState(null);

    // Every course the academy offers online, with or without a class scheduled yet
    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/catalog", { method: "GET" }).then((res) => !cancelled && setCatalog(res.data || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        let cancelled = false;
        const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== "")).toString();
        const timer = setTimeout(() => {
            OnlineRequest(`/courses${query ? `?${query}` : ""}`, { method: "GET" }).then((res) => !cancelled && setResult(res));
        }, filters.q ? 300 : 0);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters]);

    const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
    const courses = result?.data || [];

    return (
        <div>
            <PageHero eyebrow={t("Online program")} title={t("Available online courses")}
                subtitle={t("Live, scheduled classes with a teacher and a group of fellow students. Choose a course and apply for a place.")} />

            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
                <div className="grid gap-3 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 p-4 sm:grid-cols-2 lg:grid-cols-6">
                    <label className="relative lg:col-span-2">
                        <span className="sr-only">{t("Search courses")}</span>
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input type="search" value={filters.q} onChange={set("q")} placeholder={t("Search courses…")} className={`${inputClass} pl-9`} />
                    </label>
                    <select aria-label={t("Category")} value={filters.category} onChange={set("category")} className={inputClass}>
                        <option value="">{t("All categories")}</option>
                        {CATEGORIES.map((c) => <option key={c} value={c}>{t(c)}</option>)}
                    </select>
                    <select aria-label={t("Teacher")} value={filters.teacher} onChange={set("teacher")} className={inputClass}>
                        <option value="">{t("All teachers")}</option>
                        {(result?.teachers || []).map((teacher) => <option key={teacher._id} value={teacher._id}>{teacher.fullName}</option>)}
                    </select>
                    <select aria-label={t("Price")} value={filters.maxPrice} onChange={set("maxPrice")} className={inputClass}>
                        {PRICES.map(([value, label]) => <option key={label} value={value}>{t(label)}</option>)}
                    </select>
                    <select aria-label={t("Duration")} value={filters.maxMonths} onChange={set("maxMonths")} className={inputClass}>
                        {DURATIONS.map(([value, label]) => <option key={label} value={value}>{t(label)}</option>)}
                    </select>
                    <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-6">
                        {["", ...LEVELS].map((level) => (
                            <button key={level || "all"} type="button" onClick={() => setFilters((f) => ({ ...f, level }))} aria-pressed={filters.level === level}
                                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${filters.level === level ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"}`}>
                                {level ? t(level) : t("All levels")}
                            </button>
                        ))}
                    </div>
                </div>

                {!result ? (
                    <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
                ) : !courses.length ? (
                    <div className="py-12 sm:py-20 text-center">
                        <SearchX className="mx-auto h-10 w-10 text-gray-300 dark:text-gray-700" />
                        <p className="mt-3 font-semibold text-gray-900 dark:text-white">{t("No courses match these filters")}</p>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t("Try another category or price, or check back soon.")}</p>
                    </div>
                ) : (
                    <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {courses.map((course) => <li key={course._id}><OnlineCourseCard course={course} /></li>)}
                    </ul>
                )}
            </section>

            {catalog?.length > 0 && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-16">
                    <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">{t("All our online courses")}</h2>
                    <p className="mt-1 text-gray-500 dark:text-gray-400">{t("Each course below has a class you can join now or soon.")}</p>
                    <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {catalog.map((c) => {
                            const next = c.classes[0];
                            return (
                                <li key={c.id} className="group flex flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:border-gray-800 dark:bg-gray-900">
                                    <CourseCover course={c} />
                                    <div className="flex flex-1 flex-col p-5">
                                        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-600 dark:text-sky-400">{t(c.level)} · {durationLabel(c)}</p>
                                        <h3 className="mt-1 text-lg font-extrabold text-gray-900 dark:text-white">{quiet(c.title)}</h3>
                                        <p className="mt-1 line-clamp-2 flex-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{quiet(c.summary)}</p>
                                        {next ? (
                                            <Link to={`/online/courses/${next.slug}`} className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-blue-50 px-3 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-sky-300">
                                                <span className="flex min-w-0 items-center gap-1.5 truncate">
                                                    <span className={`h-2 w-2 flex-shrink-0 rounded-full ${next.availability === "open" ? "bg-emerald-500" : "bg-amber-500"}`} />
                                                    {next.availability === "open" ? t("Open now") : t("Opening soon")}
                                                </span>
                                                <span className="whitespace-nowrap">{priceLabel(next.price)}</span>
                                            </Link>
                                        ) : (
                                            <span className="mt-3 rounded-xl bg-gray-50 px-3 py-2 text-sm font-medium text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">{t("Next class coming soon")}</span>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}
        </div>
    );
};

export default AvailableCourses;
