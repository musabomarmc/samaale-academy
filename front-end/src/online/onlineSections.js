import {
    LayoutDashboard, BookOpen, ClipboardList, Users, Presentation, Wallet, BarChart3, Settings, Search, FileCheck2, PlaySquare, MonitorPlay, Receipt, ShieldAlert, Radio, FileText, MessagesSquare
} from "lucide-react";
import { tr } from "../i18n/online.js";
import { adminCan, can, canIn, teaches } from "../utils/roles.js";

// The "Online" menu: which sections each audience sees. Attendance is taken inside each course (Teach → Attendance),
// and a course's enrolled students are its class, so neither has its own menu entry. Admins see only the parts their
// access level includes.
const ADMIN = [
    { key: "dashboard", area: "dashboard", get label() { return tr("Dashboard"); }, to: "/online/dashboard", Icon: LayoutDashboard },
    { key: "courses", area: "courses", get label() { return tr("Courses"); }, to: "/online/manage", Icon: BookOpen },
    { key: "applications", area: "applications", get label() { return tr("Applications"); }, to: "/online/applications", Icon: ClipboardList },
    { key: "fees", area: "fees", get label() { return tr("Course fees"); }, to: "/online/fees", Icon: Receipt },
    { key: "students", area: "students", get label() { return tr("Students"); }, to: "/online/students", Icon: Users },
    { key: "lessons", area: "courses", get label() { return tr("Lessons & videos"); }, to: "/online/lessons", Icon: PlaySquare },
    { key: "forum", area: "courses", get label() { return tr("Forum"); }, to: "/online/forum", Icon: MessagesSquare },
    { key: "accountability", area: "accountability", get label() { return tr("Accountability"); }, to: "/online/accountability", Icon: ShieldAlert, Radio },
    { key: "teachers", area: "teachers", get label() { return tr("Online teachers"); }, to: "/online/teachers", Icon: Presentation },
    { key: "payments", area: "payroll", get label() { return tr("Teacher salaries"); }, to: "/online/payments", Icon: Wallet },
    { key: "reports", area: "reports", get label() { return tr("Reports"); }, to: "/online/reports", Icon: BarChart3 },
    { key: "settings", area: "settings", get label() { return tr("Settings"); }, to: "/online/settings", Icon: Settings }
];

const TEACHER = [
    { key: "dashboard", get label() { return tr("Dashboard"); }, to: "/online/dashboard", Icon: LayoutDashboard },
    { key: "courses", get label() { return tr("My courses"); }, to: "/online/manage", Icon: BookOpen },
    // A teacher's students, lessons & videos, live classes, attendance and forum all belong to one course:
    // they are opened from inside that course (My courses → Start → /online/teach/:courseId), not from this menu
    { key: "accountability", get label() { return tr("Accountability"); }, to: "/online/accountability", Icon: ShieldAlert },
    { key: "reports", permission: "reports", get label() { return tr("Reports"); }, to: "/online/reports", Icon: BarChart3 },
    { key: "payments", get label() { return tr("My payments"); }, to: "/online/my-payments", Icon: Wallet }
];

const STUDENT = [
    { key: "browse", get label() { return tr("Available courses"); }, to: "/online/courses", Icon: Search },
    { key: "classroom", get label() { return tr("My classroom"); }, to: "/online/classroom", Icon: MonitorPlay },
    { key: "forum", permission: "forum", get label() { return tr("Forum"); }, to: "/online/forum", Icon: MessagesSquare },
    { key: "my-applications", get label() { return tr("My applications"); }, to: "/online/my-applications", Icon: FileCheck2 },
    { key: "my-report", get label() { return tr("My report"); }, to: "/online/my-report", Icon: FileText },
    { key: "accountability", get label() { return tr("My accountability"); }, to: "/online/accountability", Icon: ShieldAlert }
];

const GUEST = [{ key: "browse", get label() { return tr("Available courses"); }, to: "/online/courses", Icon: Search }];

export const onlineSections = (user) => {
    // Teachers of self-paced (offline) courses only have no Online menu: they work in the Offline block
    if (user?.role === "teacher") return teaches(user, "online") ? TEACHER.filter((s) => !s.permission || canIn(user, "teacherOnline", s.permission)) : [];
    return !user ? GUEST : user.role === "admin" ? ADMIN.filter((s) => adminCan(user, s.area)) : STUDENT.filter((s) => !s.permission || can(user, s.permission));
};
