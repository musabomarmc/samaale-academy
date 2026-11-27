import { tr } from "../i18n/online.js";
// Where each role lands after signing in, and what the role is called in the UI
export const dashboardPath = (user) =>
    ({ student: "/student/dashboard", teacher: "/teacher/dashboard", admin: "/admin/dashboard" })[user?.role] || "/my-courses";

export const roleLabel = (user) => tr(
    user?.role === "admin" && user.admin?.accessLevel === "super_admin" ? "Super admin"
        : ({ student: "Student", teacher: "Teacher", admin: "Admin" })[user?.role] || "Member");

// Admin access levels: may this admin open this part? (the server sends user.adminAreas and enforces it too).
// Not an admin: false. An older saved copy without adminAreas: true until /api/auth/me refreshes it.
export const adminCan = (user, area) => user?.role === "admin" && (!Array.isArray(user.adminAreas) || user.adminAreas.includes(area));

// Roles & permissions (teachers and students): may this user do it? The server sends user.permissions and enforces it.
// Admins and older saved copies without the list: true (admins use adminCan).
export const can = (user, key) => !Array.isArray(user?.permissions) || user.role === "admin" || user.permissions.includes(key);

// A teacher's side of the academy: "online", "offline" or "both" (older accounts without one are online teachers)
export const teacherProgram = (user) => (["offline", "both"].includes(user?.teacher?.program) ? user.teacher.program : "online");
// Does this teacher work on that side ("online" | "offline")? Not a teacher: false.
export const teaches = (user, side) => user?.role === "teacher" && ["both", side].includes(teacherProgram(user));
// A teacher permission on one side: group "teacherOnline" | "teacherOffline". A teacher of both sides has a separate list
// for each side (both have a "students" permission), so the server sends "teacherOffline.students" style keys too.
export const canIn = (user, group, key) => (user?.role === "teacher" && teacherProgram(user) === "both" && Array.isArray(user.permissions)
    ? user.permissions.includes(`${group}.${key}`) : can(user, key));
// What the role is called, for teachers with their side
export const TEACHER_PROGRAM_LABELS = { online: "Online teacher", offline: "Offline teacher", both: "Online & offline teacher" };

export const displayName = (user) =>
    user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "";

export const initials = (user) =>
    displayName(user).split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");

// Which lesson videos this account may add (Admin → Teacher videos; the server enforces it too). Admins: both.
export const videoAccess = (user) => (user?.role === "teacher"
    ? { upload: user.videoAccess?.upload !== false, link: user.videoAccess?.link !== false }
    : { upload: true, link: true });
