import { tr } from "../i18n/online.js";
// Where each role lands after signing in, and what the role is called in the UI
export const dashboardPath = (user) =>
    ({ student: "/student/dashboard", teacher: "/teacher/dashboard", admin: "/admin/dashboard" })[user?.role] || "/my-courses";

export const roleLabel = (user) => tr(
    user?.role === "admin" && user.admin?.accessLevel === "super_admin" ? "Super admin"
        : ({ student: "Student", teacher: "Teacher", admin: "Admin" })[user?.role] || "Member");

export const displayName = (user) =>
    user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "";

export const initials = (user) =>
    displayName(user).split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");
