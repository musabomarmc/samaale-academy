import { BarChart3, BookOpen, Film, GraduationCap, PlusCircle, Presentation } from "lucide-react";
import { tr } from "../i18n/online.js";
import { adminCan, can } from "../utils/roles.js";

// The "Offline" menu (self-paced courses): only teachers and admins manage them
const STAFF = [
    { key: "report", get label() { return tr("Report"); }, to: "/offline/dashboard", Icon: BarChart3 },
    { key: "courses", get label() { return tr("Self-paced courses"); }, to: "/offline/courses", Icon: BookOpen },
    { key: "new", permission: "createCourses", get label() { return tr("Create a new course"); }, to: "/offline/courses/new", Icon: PlusCircle },
    { key: "videos", permission: "uploadVideos", get label() { return tr("Course videos"); }, to: "/offline/videos", Icon: Film },
    { key: "students", permission: "students", get label() { return tr("Offline students"); }, to: "/offline/students", Icon: GraduationCap }
];

const ADMIN = [...STAFF, { key: "teachers", area: "teachers", get label() { return tr("Offline teachers"); }, to: "/offline/teachers", Icon: Presentation }];

// Online teachers (live courses) have no Offline menu: they work in the Online block
export const offlineSections = (user) => (user?.role === "admin" ? ADMIN.filter((s) => !s.area || adminCan(user, s.area)) : user?.role === "teacher" && user.teacher?.program === "offline" ? STAFF.filter((s) => !s.permission || can(user, s.permission)) : []);
