// What each admin access level may use. The table below is the starting point; super admins change it under
// Admin → Roles & permissions (utils/rbac.js). The server enforces it on every admin route (requireArea in
// auth.middleware.js) and the website hides what a level cannot open (user.adminAreas).
import { rbac } from "../utils/rbac.js";
import { AREA_INFO } from "./permissions.js";
//
//   standard     day-to-day academy work: approvals, users, inbox, courses, applications, students, attendance
//   elevated     + money that is not the books: payment review, course fees, teachers, salaries, advertising, discount codes
//   super_admin  + the books and the platform: finance, refunds, legal pages, settings, admin accounts, invitations, sign-in log
//
// Admins whose level was never set count as "standard" (least privilege).

export const ACCESS_RANK = { standard: 1, elevated: 2, super_admin: 3 };

export const ADMIN_AREAS = {
    dashboard: "standard",
    approvals: "standard",
    users: "standard",
    inbox: "standard",
    courses: "standard",
    applications: "standard",
    students: "standard",
    accountability: "standard",
    reports: "standard",

    payments: "elevated",
    fees: "elevated",
    teachers: "elevated",
    payroll: "elevated",
    ads: "elevated",
    discounts: "elevated",

    finance: "super_admin",
    refunds: "super_admin",
    legal: "super_admin",
    settings: "super_admin",
    admins: "super_admin",
    invites: "super_admin",
    loginLogs: "super_admin"
};

export const accessLevelOf = (account) => (ACCESS_RANK[account?.admin?.accessLevel] ? account.admin.accessLevel : "standard");

// May this admin use this area? Super admins: everything; others: the areas ticked for their level
export const adminCan = (account, area) => {
    if (account?.role !== "admin" || !ADMIN_AREAS[area]) return false;
    const level = accessLevelOf(account);
    if (level === "super_admin") return true;
    if (AREA_INFO[area]?.locked) return false;
    return rbac().admin[level]?.includes(area) ?? false;
};

// The areas an admin may use (sent to the website with the user)
export const adminAreasOf = (account) => Object.keys(ADMIN_AREAS).filter((area) => adminCan(account, area));
