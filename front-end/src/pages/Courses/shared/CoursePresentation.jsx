import { Link, NavLink, Navigate, Route, Routes } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Moon, Sun } from "lucide-react";
import { useTheme } from "../../../context/theme.context.jsx";
import { themeStyle } from "./themes.js";
import { courses } from "../courses.js";
import LessonGate from "../../../components/LessonGate.jsx";
import { useT } from "../../../i18n/online.js";

const PresentationSidebar = ({ course, lessons }) => {
    const t = useT();
    const { resolvedTheme: theme, toggleTheme } = useTheme();
    const Icon = course.icon;

    return (
        <aside className="fixed left-0 top-0 h-screen w-72 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-r border-slate-200/80 dark:border-slate-800/80 p-5 hidden lg:flex flex-col z-40 transition-colors duration-300">
            <div className="flex-1 pr-1 space-y-5 overflow-y-auto scrollbar-none">

                {/* Header Branding */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#0a0f1d] border border-(--accent)/40 flex items-center justify-center text-(--accent) shadow-[0_0_15px_rgba(var(--accent-rgb),0.45)]">
                            <Icon size={18} />
                        </div>
                        <div>
                            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-none">{t("Samaale Academy")}</h2>
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-(--ink) dark:text-(--ink-dark) uppercase tracking-widest mt-1">
                                {t(course.name)}
                            </span>
                        </div>
                    </div>

                    <button
                        onClick={toggleTheme}
                        aria-label={t("Toggle theme")}
                        className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-yellow-400 transition-colors duration-200"
                    >
                        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                    </button>
                </div>

                {/* Back to course */}
                <Link
                    to={course.basePath}
                    className="flex items-center gap-2 p-3 rounded-xl bg-(--tint) dark:bg-(--tint-dark) border border-(--solid)/20 text-xs font-semibold text-(--ink) dark:text-(--ink-dark) hover:border-(--solid)/50 transition"
                >
                    <ArrowLeft size={14} /> {t("Back to course player")}</Link>

                {/* Section Heading */}
                <div className="pt-2">
                    <div className="flex items-center justify-between mb-3 px-1">
                        <h3 className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{t("Course Outline")}</h3>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                            {t("{{n}} Lessons", { n: lessons.length })}</span>
                    </div>

                    <nav className="space-y-1">
                        {lessons.map((lesson, index) => (
                            <NavLink
                                key={lesson.id}
                                to={`${course.basePath}/presentation/${lesson.slug}`}
                                className={({ isActive }) =>
                                    `group relative flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200 ${isActive
                                        ? "bg-(--tint) dark:bg-(--tint-dark) text-(--ink) dark:text-(--ink-dark) font-semibold"
                                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/60 dark:hover:bg-slate-900/50"
                                    }`
                                }
                            >
                                {({ isActive }) => (
                                    <>
                                        {isActive && (
                                            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-(--solid) dark:bg-(--ink-dark) rounded-r-full" />
                                        )}
                                        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 w-5">
                                            {String(index + 1).padStart(2, "0")}
                                        </span>
                                        <span className="flex-1 truncate">{t(lesson.title)}</span>
                                        {isActive && (
                                            <CheckCircle2 className="w-3.5 h-3.5 text-(--solid) dark:text-(--ink-dark) ml-auto flex-shrink-0" />
                                        )}
                                    </>
                                )}
                            </NavLink>
                        ))}
                    </nav>
                </div>
            </div>
        </aside>
    );
};

const CoursePresentation = ({ course }) => {
    const t = useT();
    const lessons = course.sections.flatMap((section) => section.lessons).filter((lesson) => lesson.component);
    const courseId = courses.find((c) => c.courseLink === course.basePath)?.id;

    return (
        <div style={themeStyle(course.theme)} className="bg-gray-50 dark:bg-gray-950 min-h-screen">
            <div className="flex min-h-screen">
                <PresentationSidebar course={course} lessons={lessons} />

                <main className="flex-1 min-w-0 lg:ml-72 py-8 px-4 md:px-8">
                    {/* Mobile back link (sidebar is hidden on small screens) */}
                    <Link
                        to={course.basePath}
                        className="lg:hidden inline-flex items-center gap-1.5 mb-4 text-sm font-medium text-(--ink) dark:text-(--ink-dark)"
                    >
                        <ArrowLeft size={15} /> {t("Back to course player")}</Link>

                    <div className="animate-fade-in">
                        <Routes>
                            <Route index element={<Navigate to={lessons[0].slug} replace />} />
                            {lessons.map(({ id, slug, component: Lesson }) => (
                                <Route key={id} path={slug} element={<LessonGate courseId={courseId} lessonId={id}><Lesson /></LessonGate>} />
                            ))}
                            <Route path="*" element={<Navigate to={`${course.basePath}/presentation`} replace />} />
                        </Routes>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default CoursePresentation;
