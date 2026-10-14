import { BarChart3, BookOpen, Film, GraduationCap, PlusCircle, Presentation } from "lucide-react";
import { tr } from "../../i18n/online.js";

// The "Offline" menu (self-paced courses): only teachers and admins manage them
const STAFF = [
    { key: "report", get label() { return tr("Report"); }, to: "/offline/dashboard", Icon: BarChart3 },
    { key: "courses", get label() { return tr("Self-paced courses"); }, to: "/offline/courses", Icon: BookOpen },
    { key: "new", get label() { return tr("Create a new course"); }, to: "/offline/courses/new", Icon: PlusCircle },
    { key: "videos", get label() { return tr("Course videos"); }, to: "/offline/videos", Icon: Film },
    { key: "students", get label() { return tr("Offline students"); }, to: "/offline/students", Icon: GraduationCap }
];

const ADMIN = [...STAFF, { key: "teachers", get label() { return tr("Offline teachers"); }, to: "/offline/teachers", Icon: Presentation }];

// Online teachers (live courses) have no Offline menu: they work in the Online block
export const offlineSections = (user) => (user?.role === "admin" ? ADMIN : user?.role === "teacher" && user.teacher?.program === "offline" ? STAFF : []);
