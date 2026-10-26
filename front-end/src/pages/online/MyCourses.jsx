import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Loader2 } from "lucide-react";
import { useProgress } from "../../context/progress.context.jsx";
import { courses } from "../offline/courses.js";
import CourseCard from "../../components/CourseCard.jsx";
import Recommendations from "../../components/Recommendations.jsx";
import { AdBanner } from "../../components/ads/ads.jsx";
import { Page, EmptyState } from "../../components/DashboardKit.jsx";
import { useT, tr } from "../../i18n/online.js";

const FILTERS = [
    {
        id: "all",
        get label() { return tr("All"); }
    },
    {
        id: "progress",
        get label() { return tr("In progress"); }
    },
    {
        id: "done",
        get label() { return tr("Completed"); }
    }
];

const MyCourses = () => {
    const t = useT();
    const { loaded, records, progressFor } = useProgress();
    const [filter, setFilter] = useState("all");

    const started = courses
        .filter((course) => records[course.id])
        .map((course) => ({ course, progress: progressFor(course.id) }))
        .sort((a, b) => new Date(b.progress.updatedAt) - new Date(a.progress.updatedAt));

    const visible = started.filter(({ progress }) =>
        filter === "all" || (filter === "done" ? progress.percent === 100 : progress.percent < 100));

    return (
        <Page>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{t("My learning")}</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">{t("Courses you've started, with your saved progress.")}</p>
                </div>
                {started.length > 0 && (
                    <div role="tablist" className="inline-flex p-1 rounded-xl bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                        {FILTERS.map(({ id, label }) => (
                            <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)}
                                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${filter === id ? "bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm" : "text-gray-500 dark:text-gray-400"}`}>
                                {t(label)}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <AdBanner placement="dashboard" />

            {!loaded ? (
                <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : visible.length ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {visible.map(({ course, progress }) => <CourseCard key={course.id} course={course} progress={progress} />)}
                </div>
            ) : (
                <div className="rounded-3xl border-2 border-dashed border-gray-200 dark:border-gray-800">
                    <EmptyState
                        Icon={BookOpen}
                        title={started.length ? t("Nothing here yet") : t("You haven't started a course yet")}
                        text={started.length ? t("Try a different filter.") : t("Open any course and your progress will be saved here automatically.")}
                        action={<Link to="/courses" className="inline-flex px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t("Browse courses")}</Link>}
                    />
                </div>
            )}

            <Recommendations limit={4} />
        </Page>
    );
};

export default MyCourses;
