import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CheckCircle2, Flame, GraduationCap, PlayCircle, Trophy } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { useProgress } from "../../context/progress.context.jsx";
import { courses, availableCourses } from "../offline/courses.js";
import CourseCard from "../../components/CourseCard.jsx";
import { COURSE_COLORS } from "../../components/courseColors.js";
import CourseLogo from "../../components/CourseLogo.jsx";
import PlanStatus from "../../components/PlanStatus.jsx";
import Recommendations from "../../components/Recommendations.jsx";
import { AdBanner } from "../../components/ads/ads.jsx";
import { Page, WelcomeHeader, StatCard, Panel, InfoRow, EmptyState } from "../../components/DashboardKit.jsx";
import { useT } from "../../i18n/online.js";

const StudentDashboard = () => {
    const t = useT();
    const { user } = useApi();
    const { records, progressFor } = useProgress();
    const s = user?.student || {};

    const started = courses
        .filter((course) => records[course.id])
        .map((course) => ({ course, progress: progressFor(course.id) }))
        .sort((a, b) => new Date(b.progress.updatedAt) - new Date(a.progress.updatedAt));
    const notStarted = availableCourses.filter((course) => !records[course.id]);

    const lessonsDone = started.reduce((sum, { progress }) => sum + progress.completed, 0);
    const finished = started.filter(({ progress }) => progress.percent === 100).length;
    const resume = started.find(({ progress }) => progress.percent < 100) || started[0];
    const resumeColor = resume && (COURSE_COLORS[resume.course.color] || COURSE_COLORS.blue);

    return (
        <Page>
            <WelcomeHeader user={user} tagline={t("Grow. Learn. Succeed")} subtitle={t("Ready to keep learning?")}>
                <Link to="/courses" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-blue-700 text-sm font-semibold hover:bg-blue-50 transition">
                    <BookOpen className="h-4 w-4" /> {t("Browse courses")}</Link>
            </WelcomeHeader>

            <PlanStatus />

            <AdBanner placement="dashboard" />

            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                <StatCard Icon={PlayCircle} label={t("Courses started")} value={started.length} tone="blue" to="/my-courses" />
                <StatCard Icon={CheckCircle2} label={t("Lessons completed")} value={lessonsDone} tone="green" />
                <StatCard Icon={Trophy} label={t("Courses finished")} value={finished} tone="amber" />
                <StatCard Icon={GraduationCap} label={t("Courses available")} value={availableCourses.length} tone="violet" to="/courses" />
            </div>

            {resume ? (
                <section className="rounded-3xl p-6 sm:p-8 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 flex flex-col md:flex-row md:items-center gap-6">
                    <CourseLogo course={resume.course} className="w-16 h-16" />
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                            <Flame className="h-4 w-4 text-orange-500" /> {t("Continue where you left off")}</p>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-1">{t(resume.course.courseName)}</h2>
                        <div className="mt-3 flex items-center gap-3">
                            <div className="flex-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                                <div className={`h-full rounded-full ${resumeColor.bar}`} style={{ width: `${resume.progress.percent}%` }} />
                            </div>
                            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">{resume.progress.percent}%</span>
                        </div>
                    </div>
                    <Link to={resume.course.courseLink} className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white font-semibold ${resumeColor.button}`}>{t("Resume")} <ArrowRight className="h-4 w-4" />
                    </Link>
                </section>
            ) : (
                <Panel>
                    <EmptyState
                        Icon={GraduationCap}
                        title={t("Start your first course")}
                        text={t("New to programming? We recommend starting with JavaScript.")}
                        action={<Link to="/javascript-course" className="inline-flex px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t("Start JavaScript")}</Link>}
                    />
                </Panel>
            )}

            <Recommendations limit={4} />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">{started.length ? t("Your courses") : t("All courses")}</h2>
                    <div className="grid gap-5 sm:grid-cols-2">
                        {(started.length ? started : notStarted.map((course) => ({ course }))).slice(0, 4).map(({ course, progress }) => (
                            <CourseCard key={course.id} course={course} progress={progress} />
                        ))}
                    </div>
                </div>

                <Panel title={t("Your account")} action={<Link to="/profile" className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">{t("View profile")}</Link>}>
                    <dl>
                        <InfoRow label={t("Email")} value={user?.email} />
                        <InfoRow label={t("Starting course")} value={courses.find((course) => course.id === s.interest)?.courseName} />
                        <InfoRow label={t("Country")} value={user?.country} />
                        <InfoRow label={t("Member since")} value={user?.createdAt && new Date(user.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })} />
                    </dl>
                    {notStarted.length > 0 && started.length > 0 && (
                        <div className="mt-6">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">{t("Try next")}</p>
                            <ul className="space-y-2">
                                {notStarted.map((course) => (
                                    <li key={course.id}>
                                        <Link to={course.courseLink} className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                                            <CourseLogo course={course} className="w-8 h-8" />
                                            <span className="text-sm font-medium text-gray-800 dark:text-gray-200 flex-1">{t(course.courseName)}</span>
                                            <ArrowRight className="h-4 w-4 text-gray-400" />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </Panel>
            </div>
        </Page>
    );
};

export default StudentDashboard;
