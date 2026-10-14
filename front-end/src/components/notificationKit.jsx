/* eslint-disable react-refresh/only-export-components */
// Shared by the navbar bell and the Notifications page
import {
    AlertTriangle, Bell, CalendarX2, ClipboardCheck, FileCheck2, GraduationCap, MessageSquare, PlayCircle, Star, UserRound, Wallet, Award, Receipt, BarChart3
} from "lucide-react";
import { tr, formatDate } from "../i18n/online.js";

export const NOTIFICATION_STYLES = {
    application: { Icon: FileCheck2, tone: "bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400", get label() { return tr("Applications"); } },
    attendance: { Icon: CalendarX2, tone: "bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400", get label() { return tr("Attendance"); } },
    lesson: { Icon: PlayCircle, tone: "bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400", get label() { return tr("Lessons"); } },
    assignment: { Icon: ClipboardCheck, tone: "bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400", get label() { return tr("Assignments"); } },
    grade: { Icon: Award, tone: "bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400", get label() { return tr("Grades"); } },
    rating: { Icon: Star, tone: "bg-yellow-100 text-yellow-600 dark:bg-yellow-950/60 dark:text-yellow-400", get label() { return tr("Ratings"); } },
    salary: { Icon: Wallet, tone: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400", get label() { return tr("Salary"); } },
    course: { Icon: GraduationCap, tone: "bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400", get label() { return tr("Courses"); } },
    account: { Icon: UserRound, tone: "bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400", get label() { return tr("Account"); } },
    payment: { Icon: Receipt, tone: "bg-lime-100 text-lime-700 dark:bg-lime-950/60 dark:text-lime-400", get label() { return tr("Payments"); } },
    report: { Icon: BarChart3, tone: "bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-400", get label() { return tr("Reports"); } },
    message: { Icon: MessageSquare, tone: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300", get label() { return tr("Messages"); } },
    alert: { Icon: AlertTriangle, tone: "bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400", get label() { return tr("Alerts"); } }
};

export const styleOf = (type) => NOTIFICATION_STYLES[type] || { Icon: Bell, tone: NOTIFICATION_STYLES.message.tone, get label() { return tr("Other"); } };

// "just now", "5 min ago", "3 h ago", "yesterday", "12 Oct"
export const timeAgo = (date, now = Date.now()) => {
    const s = Math.max(0, Math.round((now - new Date(date).getTime()) / 1000));
    if (s < 60) return tr("just now");
    if (s < 3600) return tr("{{n}} min ago", { n: Math.floor(s / 60) });
    if (s < 86400) return tr("{{n}} h ago", { n: Math.floor(s / 3600) });
    if (s < 172800) return tr("yesterday");
    return formatDate(date, { day: true, month: "short" });
};

export const NotificationIcon = ({ type, size = "h-9 w-9" }) => {
    const { Icon, tone } = styleOf(type);
    return <span className={`flex ${size} flex-shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="h-[18px] w-[18px]" /></span>;
};
