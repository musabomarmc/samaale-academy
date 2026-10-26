import { Link } from "react-router-dom";
import { BookOpen, Languages, Briefcase, Check, ExternalLink, UserPen, GraduationCap } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { availableCourses } from "../offline/courses.js";
import CourseLogo from "../../components/CourseLogo.jsx";
import { Page, WelcomeHeader, StatCard, Panel, InfoRow } from "../../components/DashboardKit.jsx";
import { useT } from "../../i18n/online.js";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TIMES = ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00"];

// Read-only availability grid (older instructor accounts saved a weekly timetable)
const AvailabilityView = ({ slots = [] }) => {
    const t = useT();
    return (
    <div className="overflow-x-auto">
        <table className="w-full min-w-[26rem] table-fixed border-separate border-spacing-1 text-xs">
            <thead>
                <tr>
                    <th className="w-12" />
                    {DAYS.map((day) => <th key={day} className="font-semibold text-gray-500 dark:text-gray-400 py-1">{t(day)}</th>)}
                </tr>
            </thead>
            <tbody>
                {TIMES.map((time) => (
                    <tr key={time}>
                        <th className="font-normal text-gray-400 text-right pr-1">{time}</th>
                        {DAYS.map((day) => {
                            const on = slots.includes(`${day} ${time}`);
                            return (
                                <td key={day} aria-label={on ? t("{{day}} {{time}} available", { day: t(day), time }) : `${t(day)} ${time}`}
                                    className={`h-7 rounded-md ${on ? "bg-emerald-500 text-white" : "bg-gray-100 dark:bg-gray-800"}`}>
                                    {on && <Check className="h-3.5 w-3.5 mx-auto" />}
                                </td>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
    );
};

const TeacherDashboard = () => {
    const t = useT();
    const { user } = useApi();
    const tch = user?.teacher || {};
    const availability = tch.availability || {};

    return (
        <Page>
            <WelcomeHeader user={user} subtitle={tch.specialization || [tch.academicTitle, tch.department].filter(Boolean).join(" · ") || t("Instructor Hub")}>
                <Link to="/edit-user" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-emerald-700 text-sm font-semibold hover:bg-emerald-50 transition">
                    <UserPen className="h-4 w-4" /> {t("Edit profile")}</Link>
            </WelcomeHeader>

            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                <StatCard Icon={BookOpen} label={t("Subjects you can teach")} value={tch.courses?.length || 0} tone="green" />
                <StatCard Icon={Briefcase} label={t("Years of experience")} value={tch.teachingExperience ?? "—"} tone="amber" />
                <StatCard Icon={Languages} label={t("Teaching languages")} value={tch.languages?.length || "—"} tone="violet" />
                <StatCard Icon={GraduationCap} label={t("Academy courses")} value={availableCourses.length} tone="blue" />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-6">
                    {availability.slots?.length > 0 && <Panel title={t("Your weekly availability")} action={availability.preferredMode && <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">{availability.preferredMode}</span>}>
                        <AvailabilityView slots={availability.slots} />
                        {availability.preferredDays?.length > 0 && (
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">{t("Preferred days:")} {availability.preferredDays.map((d) => t(d)).join(", ")}</p>
                        )}
                    </Panel>}

                    <Panel title={t("Subjects you can teach")}>
                        <div className="flex flex-wrap gap-2">
                            {(tch.courses || []).map((course) => (
                                <span key={course} className="px-3 py-1.5 rounded-full text-sm bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">{course}</span>
                            ))}
                        </div>
                        {tch.languages?.length > 0 && <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">{t("Teaching languages:")} {tch.languages.map((l) => t(l)).join(", ")}</p>}
                    </Panel>

                    <Panel title={t("Academy courses")} action={<Link to="/courses" className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">{t("Open catalog")}</Link>}>
                        <ul className="grid sm:grid-cols-2 gap-3">
                            {availableCourses.map((course) => (
                                <li key={course.id}>
                                    <Link to={course.courseLink} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                                        <CourseLogo course={course} className="w-9 h-9" />
                                        <span>
                                            <span className="block text-sm font-semibold text-gray-900 dark:text-white">{t(course.courseName)}</span>
                                            <span className="block text-xs text-gray-500 dark:text-gray-400">{t("{{n}} lessons", { n: course.lessons })}</span>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Panel>
                </div>

                <div className="space-y-6">
                    <Panel title={t("Professional details")}>
                        <dl>
                            <InfoRow label={t("Instructor ID")} value={tch.employeeId} />
                            <InfoRow label={t("Headline")} value={tch.specialization} />
                            <InfoRow label={t("Country")} value={user?.country} />
                            <InfoRow label={t("LinkedIn")} value={tch.linkedIn && <a href={tch.linkedIn} target="_blank" rel="noreferrer" className="text-emerald-600 hover:underline">{t("Profile")}</a>} />
                            <InfoRow label={t("Portfolio")} value={tch.website && <a href={tch.website} target="_blank" rel="noreferrer" className="text-emerald-600 hover:underline">{t("Website")}</a>} />
                        </dl>
                    </Panel>
                    <Panel title={t("Your public profile")}>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{t("Students see your name, title, bio and courses on the Instructors page.")}</p>
                        <Link to="/instructors" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">{t("View Instructors page")} <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                    </Panel>
                </div>
            </div>
        </Page>
    );
};

export default TeacherDashboard;
