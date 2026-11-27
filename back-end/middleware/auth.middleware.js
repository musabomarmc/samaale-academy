import userTable from "../models/auth.model.js";
import jwt from "jsonwebtoken";
import sessionTable from "../models/session.model.js";
import { REVOKED_MESSAGES, inactiveDays } from "../utils/sessions.js";
import { serverError } from "../utils/http.js";
import { adminCan } from "../config/adminAccess.js";
import { deniedAccess } from "../utils/audit.js";

const readCookie = (req, name) => {
    const cookies = req.headers.cookie?.split(";") || [];
    for (const cookie of cookies) {
        const [key, ...value] = cookie.trim().split("=");
        if (key === name) return decodeURIComponent(value.join("="));
    }
    return null;
};

// Only HS256 tokens signed with JWT_SECRET are accepted (never "none" or another algorithm)
export const JWT_OPTIONS = { algorithms: ["HS256"] };

// The session token: the httpOnly "access_token" cookie, or an "Authorization: Bearer <token>" header
export const readToken = (req) => {
    const header = req.headers.authorization;
    return header?.startsWith("Bearer ") ? header.slice(7) : readCookie(req, "access_token");
};

const SEEN_EVERY = 5 * 60 * 1000; // refresh "last active" at most every 5 minutes

// For public endpoints that behave differently for signed-in people (e.g. sign-up):
// the signed-in account's { id, role }, or null when the request has no live session
export const signedInAccount = async (req) => {
    const token = readToken(req);
    if (!token) return null;
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET, JWT_OPTIONS);
        const session = payload.sid && await sessionTable.findOne({ sid: payload.sid, user: payload.id });
        if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
        const user = await userTable.findById(payload.id, "role");
        return user ? { id: payload.id, role: user.role } : null;
    } catch {
        return null;
    }
};

// Accepts the token from the "access_token" cookie or an "Authorization: Bearer <token>" header,
// and checks that this device's session has not been signed out (device limit, settings, password change)
export const verifyToken = async (req, res, next) => {
    const token = readToken(req);

    if (!token) {
        return res.status(401).json({
            success: false,
            code: "SESSION_EXPIRED",
            message: "Please sign in first"
        });
    }

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET, JWT_OPTIONS);
    } catch {
        return res.status(401).json({
            success: false,
            code: "SESSION_EXPIRED",
            message: "Session expired, please sign in again"
        });
    }

    try {
        const session = payload.sid && await sessionTable.findOne({ sid: payload.sid, user: payload.id });
        if (!session || session.revokedAt || session.expiresAt < new Date()) {
            const reason = session?.revokedReason || "expired";
            return res
                .clearCookie("access_token", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" })
                .status(401)
                .json({
                    success: false,
                    code: "SESSION_REVOKED",
                    reason,
                    message: REVOKED_MESSAGES[reason] || "Your session has ended. Please sign in again."
                });
        }

        // Settings → end sessions on devices that have not been used for a while
        const idleDays = inactiveDays();
        if (idleDays && Date.now() - session.lastSeenAt.getTime() > idleDays * 24 * 60 * 60 * 1000) {
            await sessionTable.updateOne({ _id: session._id }, { revokedAt: new Date(), revokedReason: "inactive" });
            return res
                .clearCookie("access_token", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" })
                .status(401)
                .json({ success: false, code: "SESSION_REVOKED", reason: "inactive", message: REVOKED_MESSAGES.inactive });
        }

        // Remember the language this person reads the website in (their emails follow it)
        if (req.lang && session.language !== req.lang) {
            sessionTable.updateOne({ _id: session._id }, { language: req.lang }).catch(() => {});
            userTable.updateOne({ _id: payload.id }, { language: req.lang }).catch(() => {});
        }

        if (Date.now() - session.lastSeenAt.getTime() > SEEN_EVERY) {
            sessionTable.updateOne({ _id: session._id }, { lastSeenAt: new Date(), ip: req.ip }).catch(() => {});
        }

        req.user = payload;
        req.sessionId = payload.sid;
        req.authSession = session;
        next();
    } catch (error) {
        return serverError(res, error);
    }
};

// Only lets users change their own account
export const isAccountOwner = (req, res, next) => {
    if (req.user?.id !== req.params.id) {
        return res.status(403).json({
            success: false,
            message: "You can only change your own account"
        });
    }
    next();
};

// Loads the signed-in user and only lets active admins through (use after verifyToken)
export const requireAdmin = async (req, res, next) => {
    try {
        const user = await userTable.findById(req.user.id);
        if (!user || user.role !== "admin" || user.status !== "active") {
            deniedAccess(req, "not_admin");
            return res.status(403).json({
                success: false,
                message: "Admins only"
            });
        }
        req.account = user;
        next();
    } catch (error) {
        return serverError(res, error);
    }
};

// Admin access levels (config/adminAccess.js). Use after requireAdmin or requireRoles: admins need the area's
// level; other roles pass, because their own route checks already decide what they may do.
export const requireArea = (area) => (req, res, next) => {
    if (req.account?.role !== "admin" || adminCan(req.account, area)) return next();
    deniedAccess(req, `admin_level:${area}`);
    return res.status(403).json({ success: false, code: "ACCESS_LEVEL", message: "Your admin access level does not include this part" });
};

// Use after requireAdmin
export const requireSuperAdmin = (req, res, next) => {
    if (req.account?.admin?.accessLevel !== "super_admin") {
        deniedAccess(req, "not_super_admin");
        return res.status(403).json({
            success: false,
            message: "Super admins only"
        });
    }
    next();
};

// Teachers work on "online" (live courses, students, attendance, salaries), "offline" (self-paced courses and their
// videos) or "both". Use after requireRoles: admins pass, a teacher only on a side they teach.
export const programOf = (account) => (["offline", "both"].includes(account?.teacher?.program) ? account.teacher.program : "online");
export const teachesIn = (account, side) => ["both", side].includes(programOf(account));
// The database filter for teachers of one side ("teacher.program" unset means online)
export const programFilter = (side) => (side === "offline" ? { $in: ["offline", "both"] } : { $ne: "offline" });
export const requireProgram = (program) => (req, res, next) => {
    if (req.account?.role === "teacher" && !teachesIn(req.account, program)) {
        deniedAccess(req, `program:${program}`);
        return res.status(403).json({
            success: false,
            message: program === "online" ? "This part is for online teachers" : "This part is for offline teachers"
        });
    }
    next();
};

// Loads the signed-in user and lets through only active accounts with one of these roles (use after verifyToken)
export const requireRoles = (...roles) => async (req, res, next) => {
    try {
        const user = await userTable.findById(req.user.id);
        if (!user || !roles.includes(user.role) || user.status !== "active") {
            deniedAccess(req, "role");
            return res.status(403).json({ success: false, message: "You do not have access to this page" });
        }
        req.account = user;
        next();
    } catch (error) {
        return serverError(res, error);
    }
};

// Risky actions (roles, admin levels, suspensions, permissions, exports, deletions, security settings) need the
// password typed on this device within the last REAUTH_MINUTES (default 15). Signing in counts; after that the
// website asks for the password again (POST /api/auth/confirm-password) and repeats the action.
// Use after verifyToken.
export const REAUTH_MINUTES = () => Math.max(1, Number(process.env.REAUTH_MINUTES) || 15);
export const requireRecentAuth = (req, res, next) => {
    const at = req.authSession?.reauthAt || req.authSession?.createdAt;
    if (at && Date.now() - new Date(at).getTime() < REAUTH_MINUTES() * 60 * 1000) return next();
    return res.status(403).json({ success: false, code: "REAUTH_REQUIRED", message: "For your security, enter your password again to continue" });
};
