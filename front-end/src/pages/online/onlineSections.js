import {
    LayoutDashboard, BookOpen, ClipboardList, Users, CalendarCheck, Presentation, Wallet, BarChart3, Settings, Search, FileCheck2, PlaySquare, MonitorPlay, Receipt, ShieldAlert, Radio, FileText
} from "lucide-react";
import { tr } from "../../i18n/online.js";

// The "Online" menu: which sections each audience sees
const ADMIN = [
    { key: "dashboard", get label() { return tr("Dashboard"); }, to: "/online/dashboard", Icon: LayoutDashboard },
    { key: "courses", get label() { return tr("Courses"); }, to: "/online/manage", Icon: BookOpen },
    { key: "applications", get label() { return tr("Applications"); }, to: "/online/applications", Icon: ClipboardList },
    { key: "fees", get label() { return tr("Course fees"); }, to: "/online/fees", Icon: Receipt },
    { key: "students", get label() { return tr("Students"); }, to: "/online/students", Icon: Users },
    { key: "attendance", get label() { return tr("Attendance"); }, to: "/online/attendance", Icon: CalendarCheck },
    { key: "lessons", get label() { return tr("Lessons & videos"); }, to: "/online/lessons", Icon: PlaySquare },
    { key: "live", get label() { return tr("Live classes"); }, to: "/online/live", Icon: Radio },
    { key: "accountability", get label() { return tr("Accountability"); }, to: "/online/accountability", Icon: ShieldAlert, Radio },
    { key: "teachers", get label() { return tr("Online teachers"); }, to: "/online/teachers", Icon: Presentation },
    { key: "payments", get label() { return tr("Teacher salaries"); }, to: "/online/payments", Icon: Wallet },
    { key: "reports", get label() { return tr("Reports"); }, to: "/online/reports", Icon: BarChart3 },
    { key: "settings", get label() { return tr("Settings"); }, to: "/online/settings", Icon: Settings }
];

const TEACHER = [
    { key: "dashboard", get label() { return tr("Dashboard"); }, to: "/online/dashboard", Icon: LayoutDashboard },
    { key: "courses", get label() { return tr("My courses"); }, to: "/online/manage", Icon: BookOpen },
    { key: "students", get label() { return tr("Students"); }, to: "/online/students", Icon: Users },
    { key: "attendance", get label() { return tr("Attendance"); }, to: "/online/attendance", Icon: CalendarCheck },
    { key: "lessons", get label() { return tr("Lessons & videos"); }, to: "/online/lessons", Icon: PlaySquare },
    { key: "live", get label() { return tr("Live classes"); }, to: "/online/live", Icon: Radio },
    { key: "accountability", get label() { return tr("Accountability"); }, to: "/online/accountability", Icon: ShieldAlert },
    { key: "reports", get label() { return tr("Reports"); }, to: "/online/reports", Icon: BarChart3 },
    { key: "payments", get label() { return tr("My payments"); }, to: "/online/my-payments", Icon: Wallet }
];

const STUDENT = [
    { key: "browse", get label() { return tr("Available courses"); }, to: "/online/courses", Icon: Search },
    { key: "classroom", get label() { return tr("My classroom"); }, to: "/online/classroom", Icon: MonitorPlay },
    { key: "my-applications", get label() { return tr("My applications"); }, to: "/online/my-applications", Icon: FileCheck2 },
    { key: "my-report", get label() { return tr("My report"); }, to: "/online/my-report", Icon: FileText },
    { key: "accountability", get label() { return tr("My accountability"); }, to: "/online/accountability", Icon: ShieldAlert }
];

const GUEST = [{ key: "browse", get label() { return tr("Available courses"); }, to: "/online/courses", Icon: Search }];

export const onlineSections = (user) => {
    // Offline teachers (self-paced courses) have no Online menu: they work in the Offline block
    if (user?.role === "teacher" && user.teacher?.program === "offline") return [];
    return !user ? GUEST : user.role === "admin" ? ADMIN : user.role === "teacher" ? TEACHER : STUDENT;
};
