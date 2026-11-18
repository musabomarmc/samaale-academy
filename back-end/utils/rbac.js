import mongoose from "mongoose";
import { ADMIN_AREAS, ACCESS_RANK } from "../config/adminAccess.js";
import { AREA_INFO, ROLE_PERMISSIONS, PERMISSION_GROUPS } from "../config/permissions.js";

// The academy's roles and permissions (config/permissions.js), kept in memory and saved in the "rbac" collection.
// Until a super admin changes them, the defaults are the old fixed rules: every permission on for teachers and students,
// and admin areas by level (config/adminAccess.js).

const collection = () => mongoose.connection.collection("rbac");

const areasFor = (level) => Object.keys(ADMIN_AREAS).filter((area) => !AREA_INFO[area]?.locked && ACCESS_RANK[level] >= ACCESS_RANK[ADMIN_AREAS[area]]);
export const DEFAULT_RBAC = () => ({
    admin: { standard: areasFor("standard"), elevated: areasFor("elevated") },
    ...Object.fromEntries(PERMISSION_GROUPS.map((g) => [g, Object.keys(ROLE_PERMISSIONS[g].permissions)]))
});

// set on first use (adminAccess.js and this file import each other)
let current = null;
export const rbac = () => (current ??= DEFAULT_RBAC());

// Keeps only known keys (and never the locked areas)
export const cleanRbac = (input = {}) => {
    const areas = (list) => [...new Set((Array.isArray(list) ? list : []).filter((a) => ADMIN_AREAS[a] && !AREA_INFO[a]?.locked))];
    return {
        admin: { standard: areas(input.admin?.standard), elevated: areas(input.admin?.elevated) },
        ...Object.fromEntries(PERMISSION_GROUPS.map((g) => [g, [...new Set((Array.isArray(input[g]) ? input[g] : []).filter((k) => ROLE_PERMISSIONS[g].permissions[k]))]]))
    };
};

export const loadRbac = async () => {
    const saved = await collection().findOne({ _id: "roles" });
    if (saved) {
        const defaults = DEFAULT_RBAC();
        // a permission added to the app later starts switched on
        const known = new Set(saved.known || []);
        const merged = cleanRbac(saved);
        for (const g of PERMISSION_GROUPS) for (const k of defaults[g]) if (!known.has(`${g}.${k}`)) merged[g].push(k);
        current = merged;
    }
    return rbac();
};

export const saveRbac = async (input, by) => {
    const next = cleanRbac(input);
    const known = PERMISSION_GROUPS.flatMap((g) => Object.keys(ROLE_PERMISSIONS[g].permissions).map((k) => `${g}.${k}`));
    await collection().updateOne({ _id: "roles" }, { $set: { ...next, known, updatedAt: new Date(), updatedBy: by } }, { upsert: true });
    current = next;
    return current;
};

// Which permission group a signed-in account belongs to (admins: none, they use areas)
export const groupOf = (account) =>
    account?.role === "student" ? "student" : account?.role === "teacher" ? (account.teacher?.program === "offline" ? "teacherOffline" : "teacherOnline") : null;

export const permissionsOf = (account) => {
    const group = groupOf(account);
    return group ? [...rbac()[group]] : [];
};

// Route guard: allow("teacherOnline.lessons", "student.forum")
// The account's own group must have one of the listed permissions; other roles pass (their routes decide for them).
export const allow = (...keys) => (req, res, next) => {
    const group = groupOf(req.account);
    const mine = keys.filter((k) => k.startsWith(`${group}.`));
    if (!group || !mine.length || mine.some((k) => rbac()[group].includes(k.split(".")[1]))) return next();
    return res.status(403).json({ success: false, code: "PERMISSION", message: "Your role does not include this. Ask an admin if you need it." });
};
