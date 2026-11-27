import { Link } from "react-router-dom";
import {
    AtSign, BadgeCheck, BookOpen, Briefcase, CalendarDays, ChevronRight, ClipboardList, Crown, GraduationCap, IdCard, KeyRound, Languages, LayoutDashboard,
    Link2, Mail, MapPin, MonitorPlay, Phone, PlayCircle, Settings as SettingsIcon, ShieldCheck, Sparkles, UserPen, Users
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { adminCan, dashboardPath, displayName, roleLabel, teacherProgram } from "../utils/roles.js";
import { courses } from "../offline/courses.js";
import { useT, formatDate } from "../i18n/online.js";

const TONES = {
    student: { cover: "from-blue-600 via-indigo-600 to-sky-500", soft: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:ring-blue-900" },
    teacher: { cover: "from-emerald-600 via-teal-600 to-sky-500", soft: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900" },
    admin: { cover: "from-rose-600 via-fuchsia-600 to-indigo-500", soft: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-900" }
};

const Card = ({ title, Icon, children, action }) => (
    <section className="rounded-3xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-bold text-gray-900 dark:text-white"><Icon className="h-4 w-4 text-gray-400" /> {title}</h2>
            {action}
        </div>
        {children}
    </section>
);

const Fact = ({ Icon, label, value, href }) => {
    if (!value) return null;
    const body = <span className="block truncate text-sm font-medium text-gray-900 dark:text-gray-100">{value}</span>;
    return (
        <li className="flex items-center gap-3">
            <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-gray-50 text-gray-500 dark:bg-gray-800 dark:text-gray-400"><Icon className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1">
                <span className="block text-[11px] uppercase tracking-wide text-gray-400">{label}</span>
                {href ? <a href={href} className="hover:text-blue-600">{body}</a> : body}
            </span>
        </li>
    );
};

const QuickLink = ({ to, Icon, label, text, tone }) => (
    <Link to={to} className="group flex items-center gap-3 rounded-2xl border border-gray-200/80 p-3 transition hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md dark:border-gray-800 dark:hover:border-gray-700">
        <span className={`grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-gray-900 dark:text-white">{label}</span>
            <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{text}</span>
        </span>
        <ChevronRight className="h-4 w-4 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-gray-600" />
    </Link>
);

// Profile: who you are at the academy, at a glance (edit it under Edit profile; preferences live in Settings)
const ProfilePage = () => {
    const t = useT();
    const { user } = useApi();
    if (!user) return null;
    const tone = TONES[user.role] || TONES.student;
    const s = user.student || {}, tch = user.teacher || {}, a = user.admin || {};
    const side = teacherProgram(user);   // teachers: "online", "offline" or "both"
    const OFFLINE_LINKS = [
        ["/offline/courses", BookOpen, "My courses", "Self-paced courses you created", "bg-violet-50 text-violet-600 dark:bg-violet-950/50"],
        ["/offline/videos", PlayCircle, "Course videos", "Upload lesson videos", "bg-blue-50 text-blue-600 dark:bg-blue-950/50"],
        ["/offline/dashboard", LayoutDashboard, "Report", "How your courses are doing", "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50"]
    ];
    const ONLINE_LINKS = [
        ["/online/dashboard", LayoutDashboard, "Dashboard", "Today's classes and work", "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50"],
        ["/online/manage", BookOpen, "My courses", "Start a class, lessons and students", "bg-blue-50 text-blue-600 dark:bg-blue-950/50"],
        ["/online/my-payments", Briefcase, "My payments", "Your monthly salary", "bg-amber-50 text-amber-600 dark:bg-amber-950/50"]
    ];
    const BOTH_LINKS = [
        ["/online/manage", MonitorPlay, "My online courses", "Start a class, lessons and students", "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50"],
        ["/offline/courses", BookOpen, "My self-paced courses", "Self-paced courses you created", "bg-violet-50 text-violet-600 dark:bg-violet-950/50"],
        ["/offline/videos", PlayCircle, "Course videos", "Upload lesson videos", "bg-blue-50 text-blue-600 dark:bg-blue-950/50"],
        ["/online/my-payments", Briefcase, "My payments", "Your monthly salary (online teaching)", "bg-amber-50 text-amber-600 dark:bg-amber-950/50"]
    ];

    // a few missing details, so the profile is complete
    const missing = [!user.avatar && t("a photo"), !user.phone && t("a phone number"), !user.country && t("your country"), user.role === "teacher" && !tch.bio && t("a short bio")].filter(Boolean);

    const links = user.role === "student" ? [
        ["/my-courses", BookOpen, "My courses", "Self-paced courses you are taking", "bg-blue-50 text-blue-600 dark:bg-blue-950/50"],
        ["/online/classroom", MonitorPlay, "My classroom", "Your online courses and lessons", "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50"],
        ["/online/my-applications", ClipboardList, "My applications", "Courses you applied for and fees", "bg-amber-50 text-amber-600 dark:bg-amber-950/50"],
        ["/my-plan", Crown, "My plan", "Your plan and payments", "bg-violet-50 text-violet-600 dark:bg-violet-950/50"]
    ] : user.role === "teacher" ? ({ offline: OFFLINE_LINKS, both: BOTH_LINKS }[side] || ONLINE_LINKS) : [
        ["/admin/dashboard", LayoutDashboard, "Admin dashboard", "The academy at a glance", "bg-rose-50 text-rose-600 dark:bg-rose-950/50"],
        ...(adminCan(user, "users") ? [["/admin/users", Users, "Users", "Accounts and roles", "bg-blue-50 text-blue-600 dark:bg-blue-950/50"]] : []),
        ...(adminCan(user, "admins") ? [["/admin/roles", KeyRound, "Roles & permissions", "What every role may do", "bg-amber-50 text-amber-600 dark:bg-amber-950/50"]] : []),
        ...(adminCan(user, "loginLogs") ? [["/admin/security", ShieldCheck, "Security", "Sign-ins, lockouts and admin actions", "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50"]] : [])
    ];

    return (
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
            {/* header */}
            <section className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <div className={`relative h-32 bg-gradient-to-r sm:h-40 ${tone.cover}`}>
                    <div aria-hidden className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.7) 1px, transparent 1px)", backgroundSize: "18px 18px" }} />
                </div>
                <div className="px-5 pb-6 sm:px-8">
                    <div className="relative z-10 -mt-14 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
                        <span className="w-fit rounded-full bg-white ring-4 ring-white dark:bg-gray-900 dark:ring-gray-900"><Avatar user={user} size="xl" /></span>
                        <div className="flex flex-wrap gap-2 sm:pb-1">
                            <Link to="/edit-user" className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700"><UserPen className="h-4 w-4" /> {t("Edit profile")}</Link>
                            <Link to="/settings" className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"><SettingsIcon className="h-4 w-4" /> {t("Settings")}</Link>
                        </div>
                    </div>
                    <div className="mt-4">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl font-extrabold capitalize text-gray-900 sm:text-3xl dark:text-white">{displayName(user)}</h1>
                            {user.status === "active" && <BadgeCheck className="h-6 w-6 text-blue-500" aria-label={t("Active")} />}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${tone.soft}`}>
                                {user.role === "admin" ? <ShieldCheck className="h-3.5 w-3.5" /> : user.role === "teacher" ? <Briefcase className="h-3.5 w-3.5" /> : <GraduationCap className="h-3.5 w-3.5" />}
                                {roleLabel(user)}{user.role === "teacher" ? ` · ${{ offline: t("Self-paced courses"), both: t("Online & self-paced courses") }[side] || t("Online courses")}` : ""}
                            </span>
                            {user.status !== "active" && <StatusBadge status={user.status} />}
                            {user.createdAt && <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400"><CalendarDays className="h-3.5 w-3.5" /> {t("Member since {{date}}", { date: formatDate(user.createdAt, { month: "long", year: true }) })}</span>}
                        </div>
                        {user.role === "teacher" && tch.specialization && <p className="mt-2 text-sm font-medium text-gray-600 dark:text-gray-300">{tch.specialization}</p>}
                    </div>
                </div>
            </section>

            {missing.length > 0 && (
                <Link to="/edit-user" className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 transition hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    <Sparkles className="h-5 w-5 flex-shrink-0" />
                    <span className="flex-1">{t("Complete your profile: add {{items}}.", { items: missing.join(", ") })}</span>
                    <ChevronRight className="h-4 w-4" />
                </Link>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <div className="space-y-6">
                    {user.role === "teacher" && tch.bio && (
                        <Card title={t("About")} Icon={Sparkles}>
                            <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700 dark:text-gray-300">{tch.bio}</p>
                            {(tch.courses?.length > 0 || tch.languages?.length > 0) && (
                                <div className="mt-4 flex flex-wrap gap-1.5">
                                    {(tch.courses || []).map((c) => <span key={c} className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">{c}</span>)}
                                    {(tch.languages || []).map((l) => <span key={l} className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300"><Languages className="h-3 w-3" /> {t(l)}</span>)}
                                </div>
                            )}
                        </Card>
                    )}
                    <Card title={t("Shortcuts")} Icon={LayoutDashboard} action={<Link to={dashboardPath(user)} className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("Dashboard →")}</Link>}>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {links.map(([to, Icon, label, text, toneClass]) => <QuickLink key={to} to={to} Icon={Icon} label={t(label)} text={t(text)} tone={toneClass} />)}
                        </div>
                    </Card>
                </div>

                <aside className="space-y-6">
                    <Card title={t("Contact")} Icon={Mail} action={<Link to="/edit-user" className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("Edit")}</Link>}>
                        <ul className="space-y-3">
                            <Fact Icon={Mail} label={t("Email")} value={user.email} href={`mailto:${user.email}`} />
                            <Fact Icon={AtSign} label={t("Username")} value={user.username} />
                            <Fact Icon={Phone} label={t("Phone")} value={user.phone} href={user.phone ? `tel:${user.phone}` : undefined} />
                            <Fact Icon={MapPin} label={t("Location")} value={[user.city, user.country].filter(Boolean).join(", ")} />
                            <Fact Icon={Link2} label={t("Website")} value={tch.website || tch.linkedIn} href={tch.website || tch.linkedIn} />
                        </ul>
                    </Card>
                    <Card title={t("At the academy")} Icon={IdCard}>
                        <ul className="space-y-3">
                            <Fact Icon={IdCard} label={t("Student ID")} value={s.studentId} />
                            <Fact Icon={BookOpen} label={t("Starting course")} value={courses.find((c) => c.id === s.interest)?.courseName} />
                            <Fact Icon={IdCard} label={t("Employee ID")} value={tch.employeeId} />
                            <Fact Icon={Briefcase} label={t("Experience")} value={tch.teachingExperience != null && tch.teachingExperience !== "" ? t("{{n}} years", { n: tch.teachingExperience }) : ""} />
                            <Fact Icon={ShieldCheck} label={t("Access level")} value={user.role === "admin" ? t({ standard: "Standard", elevated: "Elevated", super_admin: "Super Admin" }[a.accessLevel] || "Standard") : ""} />
                            <Fact Icon={KeyRound} label={t("Two-factor authentication")} value={user.role === "admin" ? (a.twoFactorEnabled ? t("On") : t("Off")) : ""} />
                            <Fact Icon={Briefcase} label={t("Position")} value={a.position} />
                        </ul>
                    </Card>
                </aside>
            </div>
        </div>
    );
};

export default ProfilePage;
