import { AdBanner } from "../components/ads/ads.jsx";
import { useState } from "react";
import { Link, NavLink, Navigate, useParams } from "react-router-dom";
import { Search, X, PackageOpen } from "lucide-react";
import { courses, CATEGORIES, catalogStats, categoriesReady } from "../offline/courses.js";
import CourseCard from "../components/CourseCard.jsx";
import PageHero from "../components/PageHero.jsx";
import { useProgress } from "../context/progress.context.jsx";
import ImageSlideshow from "../components/ImageSlideshow.jsx";
import { courseSlides } from "../components/slideshowData.js";
import TaglineBand from "./components/TaglineBand.jsx";
import CodeTyping from "./components/animations/CodeTyping.jsx";
import { useT } from "../i18n/online.js";

const tabClass = ({ isActive }) =>
    `px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition ${
        isActive ? "bg-blue-600 text-white shadow-sm" : "bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800 hover:border-blue-300 dark:hover:border-blue-700"
    }`;

const CoursesCatalog = () => {
    const t = useT();
    const { category } = useParams();
    const [query, setQuery] = useState("");
    const { progressFor } = useProgress();

    if (category && categoriesReady && !CATEGORIES.some((c) => c.id === category)) return <Navigate to="/courses" replace />;

    const q = query.trim().toLowerCase();
    const visible = courses
        .filter((course) => !category || course.category === category)
        .filter((course) => !q || `${course.courseName} ${course.courseDescription}`.toLowerCase().includes(q))
        .sort((a, b) => Number(!!a.comingSoon) - Number(!!b.comingSoon));

    const categoryLabel = CATEGORIES.find((c) => c.id === category)?.label;

    return (
        <div>
            <PageHero
                eyebrow={t("Course catalog")}
                title={categoryLabel ? t("{{categoryLabel}} courses", { categoryLabel }) : t("Explore our courses")}
                subtitle={catalogStats.courses
                    ? t("{{courses}} courses · {{lessons}} lessons · {{hours}}+ hours of practical, project-based learning.", { courses: catalogStats.courses, lessons: catalogStats.lessons, hours: catalogStats.hours })
                    : t("Self-paced video courses are on the way. In the meantime, join a live online course.")}
                visual={<ImageSlideshow slides={courseSlides} label={t("Explore our learning paths")} interval={7000} className="hidden md:block" />}
            >
                <div className="relative max-w-xl mx-auto">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t("Search courses…")}
                        aria-label={t("Search courses")}
                        className="w-full pl-12 pr-10 py-3.5 rounded-2xl bg-white text-gray-900 placeholder-gray-400 shadow-xl outline-none focus:ring-4 focus:ring-blue-400/40"
                    />
                    {query && (
                        <button type="button" onClick={() => setQuery("")} aria-label={t("Clear search")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600">
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>
            </PageHero>

            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
                <AdBanner placement="courses" className="mb-8" />
                <nav aria-label={t("Categories")} className="flex gap-2 overflow-x-auto scrollbar-none pb-2 mb-8">
                    <NavLink to="/courses" end className={tabClass}>{t("All")}</NavLink>
                    {CATEGORIES.map((c) => <NavLink key={c.id} to={`/courses/${c.id}`} className={tabClass}>{t(c.label)}</NavLink>)}
                </nav>

                {visible.length ? (
                    <>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">{visible.length} {visible.length === 1 ? t("course") : t("courses")}</p>
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {visible.map((course) => <CourseCard key={course.id} course={course} progress={progressFor(course.id)} />)}
                        </div>
                    </>
                ) : (
                    <div className="text-center py-12 sm:py-20 rounded-3xl border-2 border-dashed border-gray-200 dark:border-gray-800">
                        <PackageOpen className="h-12 w-12 mx-auto text-gray-300 dark:text-gray-700" />
                        <h2 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">
                            {q ? t("No courses match “{{query}}”", { query }) : t("New courses are on the way")}
                        </h2>
                        <p className="mt-1 text-gray-500 dark:text-gray-400">
                            {q ? t("Try a different search term.") : t("We're preparing courses in this category. Check back soon.")}
                        </p>
                        <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2">
                            <Link to="/courses" onClick={() => setQuery("")} className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">{t("Browse all courses")}</Link>
                            <Link to="/online/courses" className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">{t("See the live online courses")}</Link>
                        </div>
                    </div>
                )}
            </section>

            <TaglineBand
                tagline={t("Knowledge for Tomorrow")}
                title={t("Every lesson is a line of your future")}
                text={t("Learn the languages and tools that power today's apps — one short, practical lesson at a time.")}
                animation={<CodeTyping />}
            />
        </div>
    );
};

export default CoursesCatalog;
