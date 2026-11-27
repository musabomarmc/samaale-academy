import crypto from "crypto";
import path from "path";
import userTable from "../models/auth.model.js";
import inviteTable from "../models/invite.model.js";
import loginLogTable from "../models/loginLog.model.js";
import progressTable from "../models/progress.model.js";
import subscriptionTable from "../models/subscription.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import transporter from "../config/email.js";
import { DOCUMENT_DIR } from "../config/upload.js";
import { ACCESS_LEVELS } from "../config/academics.js";
import { publicUser, generateId } from "./auth.controller.js";
import { inform } from "../utils/notify.js";
import { revokeSessions } from "../utils/sessions.js";
import { serverError } from "../utils/http.js";
import onlineCourseTable from "../models/onlineCourse.model.js";
import { rbac, saveRbac } from "../utils/rbac.js";
import { AREA_INFO, ROLE_PERMISSIONS } from "../config/permissions.js";
import { ADMIN_AREAS } from "../config/adminAccess.js";
import { videoAccessOf } from "../utils/videoAccess.js";
import { programOf, teachesIn } from "../middleware/auth.middleware.js";


const isSuperAdmin = (account) => account.admin?.accessLevel === "super_admin";

// Teachers can be reviewed by any admin; admin requests only by a super admin
const canReview = (account, user) => user.role === "teacher" || (user.role === "admin" && isSuperAdmin(account));

// GET /api/admin/pending
export const list_pending = async (req, res) => {
    const roles = isSuperAdmin(req.account) ? ["teacher", "admin"] : ["teacher"];
    try {
        const users = await userTable.find({ status: "pending", role: { $in: roles } }).sort({ createdAt: 1 });
        return res.json({
            success: true,
            data: users.map(publicUser)
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/admin/users/:id/review  { decision: "approve" | "reject", note?, accessLevel? }
export const review_user = async (req, res) => {
    const { decision, note, accessLevel } = req.body;
    if (!["approve", "reject"].includes(decision)) {
        return res.status(400).json({ success: false, message: "Decision must be approve or reject" });
    }

    try {
        const user = await userTable.findById(req.params.id);
        if (!user || user.status !== "pending") {
            return res.status(404).json({ success: false, message: "No pending account with this id" });
        }
        if (!canReview(req.account, user)) {
            return res.status(403).json({ success: false, message: "Only a super admin can activate admin accounts" });
        }

        user.status = decision === "approve" ? "active" : "rejected";
        user.review = { reviewedBy: req.account._id, reviewedAt: new Date(), note: note?.trim() || undefined };

        if (decision === "approve" && user.role === "teacher" && !user.teacher.employeeId) {
            user.teacher.employeeId = await generateId("EMP", "teacher.employeeId");
        }
        if (decision === "approve" && user.role === "admin") {
            const level = accessLevel || user.admin.requestedAccessLevel;
            if (!ACCESS_LEVELS.includes(level)) {
                return res.status(400).json({ success: false, message: "Invalid access level" });
            }
            user.admin.accessLevel = level;
        }

        await user.save();

        const approved = decision === "approve";
        transporter.sendMail({
            from: process.env.EMAIL,
            to: user.email,
            subject: approved ? "Your Samaale Academy account is active" : "Your Samaale Academy application",
            text: [
                `Hello ${user.fullName || user.firstName},`,
                "",
                approved
                    ? "Your account has been approved. You can now sign in."
                    : "Unfortunately your application was not approved.",
                ...(note ? ["", `Note from the reviewer: ${note}`] : []),
                "",
                "Samaale Academy"
            ].join("\n")
        }).catch((error) => console.error("Could not send review email:", error.message));

        if (approved) inform(user._id, { type: "account", title: "Welcome! Your account is approved", body: user.role === "teacher" ? "You can now teach online courses at Samaale Academy." : "", link: user.role === "teacher" ? "/online/dashboard" : "/dashboard" });
        return res.json({
            success: true,
            message: approved ? "Account approved" : "Account rejected",
            data: publicUser(user)
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/admin/documents/:filename (private uploads: CVs, IDs, certificates)
export const get_document = async (req, res) => {
    const filename = path.basename(req.params.filename);
    try {
        const owner = await userTable.findOne({
            $or: [
                { "student.idDocument.filename": filename },
                { "teacher.documents.cv.filename": filename },
                { "teacher.documents.degreeCertificate.filename": filename },
                { "teacher.documents.transcript.filename": filename },
                { "teacher.documents.governmentId.filename": filename },
                { "teacher.documents.certifications.filename": filename },
                { "teacher.documents.samplePublication.filename": filename }
            ]
        });
        if (!owner) return res.status(404).json({ success: false, message: "Document not found" });

        res.setHeader("X-Content-Type-Options", "nosniff");
        return res.sendFile(filename, { root: DOCUMENT_DIR });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/admin/invites  { expiresInDays? }  (super admin)
export const create_invite = async (req, res) => {
    const days = Number(req.body.expiresInDays) || 7;
    const part = () => crypto.randomBytes(2).toString("hex").toUpperCase();
    try {
        const invite = await inviteTable.create({
            // 64 random bits: cannot be guessed, even by many computers trying at once for the 7 days it is valid
            code: `ADM-${part()}-${part()}-${part()}-${part()}`,
            createdBy: req.account._id,
            expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000)
        });
        return res.status(201).json({
            success: true,
            message: "Invitation code created",
            data: { code: invite.code, expiresAt: invite.expiresAt }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/admin/login-logs  (super admin)
export const list_login_logs = async (req, res) => {
    try {
        const logs = await loginLogTable.find().sort({ createdAt: -1 }).limit(200);
        return res.json({ success: true, data: logs });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/admin/stats — numbers for the admin dashboard
export const get_stats = async (req, res) => {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    try {
        const now = new Date();
        const [byRoleStatus, newThisWeek, recentUsers, progressTotals, pendingPlanPayments, activeSubscribers, pendingPurchases] = await Promise.all([
            userTable.aggregate([{ $match: { status: { $ne: "deleted" } } }, { $group: { _id: { role: "$role", status: "$status" }, count: { $sum: 1 } } }]),
            userTable.countDocuments({ createdAt: { $gte: weekAgo } }),
            userTable.find({ status: { $ne: "deleted" } }, "fullName firstName lastName email role status avatar createdAt").sort({ createdAt: -1 }).limit(6),
            progressTable.aggregate([
                { $group: { _id: "$course", learners: { $sum: 1 }, completions: { $sum: { $size: "$completedLessons" } } } }
            ]),
            subscriptionTable.countDocuments({ status: "pending" }),
            subscriptionTable.distinct("user", { status: "active", plan: { $ne: "trial" }, startsAt: { $lte: now }, expiresAt: { $gt: now } }),
            coursePurchaseTable.countDocuments({ status: "pending" })
        ]);
        const pendingPayments = pendingPlanPayments + pendingPurchases;

        const roles = {};
        for (const { _id, count } of byRoleStatus) {
            const role = _id.role || "unknown";
            roles[role] ??= { total: 0 };
            roles[role].total += count;
            roles[role][_id.status || "active"] = (roles[role][_id.status || "active"] || 0) + count;
        }

        return res.json({
            success: true,
            data: {
                totalUsers: Object.values(roles).reduce((sum, r) => sum + r.total, 0),
                roles,
                newThisWeek,
                pending: (roles.teacher?.pending || 0) + (isSuperAdmin(req.account) ? roles.admin?.pending || 0 : 0),
                recentUsers: recentUsers.map(publicUser),
                pendingPayments,
                activeSubscribers: activeSubscribers.length,
                courses: progressTotals.map(({ _id, learners, completions }) => ({ course: _id, learners, completions }))
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/admin/users?q=&role=&status=&page=
export const list_users = async (req, res) => {
    const PAGE_SIZE = 20;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const filter = {};
    if (req.query.role) filter.role = String(req.query.role);
    // deleted accounts (anonymous records kept for the books) only when asked for
    filter.status = req.query.status ? String(req.query.status) : { $ne: "deleted" };
    if (req.query.q?.trim()) {
        const pattern = new RegExp(escapeRegex(req.query.q.trim()), "i");
        filter.$or = [{ fullName: pattern }, { firstName: pattern }, { lastName: pattern }, { email: pattern }, { username: pattern }];
    }

    try {
        const [users, total] = await Promise.all([
            userTable.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
            userTable.countDocuments(filter)
        ]);
        return res.json({
            success: true,
            data: users.map(publicUser),
            page,
            pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
            total
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/admin/users/:id/status  { status: "active" | "suspended" }
export const set_user_status = async (req, res) => {
    const { status } = req.body;
    if (!["active", "suspended"].includes(status)) {
        return res.status(400).json({ success: false, message: "Status must be active or suspended" });
    }
    if (req.params.id === req.account._id.toString()) {
        return res.status(400).json({ success: false, message: "You cannot change your own status" });
    }

    try {
        const user = await userTable.findById(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        if (user.status === "deleted") return res.status(400).json({ success: false, message: "This account was deleted by its owner" });
        if (user.status === "pending") {
            return res.status(400).json({ success: false, message: "Use the approvals page for pending accounts" });
        }
        if (user.role === "admin" && !isSuperAdmin(req.account)) {
            return res.status(403).json({ success: false, message: "Only a super admin can change another admin" });
        }

        user.status = status;
        await user.save();
        if (status === "suspended") await revokeSessions({ user: user._id }, "suspended");
        return res.json({
            success: true,
            message: status === "suspended" ? "Account suspended" : "Account reactivated",
            data: publicUser(user)
        });
    } catch (error) {
        return serverError(res, error);
    }
};


// PATCH /api/admin/users/:id/role  { role: "student" | "teacher" | "admin", program?: "online" | "offline" | "both", accessLevel? }
// Teachers need a program (online, offline or both) and get an employee ID; admins get an access level and sign in with an
// emailed code. Making or changing an admin is for super admins. The user is signed out so the new role applies at once.
export const ROLES = ["student", "teacher", "admin"];
export const set_user_role = async (req, res) => {
    const { role, program } = req.body;
    const accessLevel = req.body.accessLevel || "standard";
    if (!ROLES.includes(role)) return res.status(400).json({ success: false, message: "Choose student, teacher or admin" });
    if (role === "teacher" && !["online", "offline", "both"].includes(program)) return res.status(400).json({ success: false, message: "Choose whether the teacher teaches online courses, offline (self-paced) courses or both" });
    if (role === "admin" && !ACCESS_LEVELS.includes(accessLevel)) return res.status(400).json({ success: false, message: "Invalid access level" });
    if (req.params.id === req.account._id.toString()) return res.status(400).json({ success: false, message: "You cannot change your own role" });
    try {
        const user = await userTable.findById(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        if (user.status === "deleted") return res.status(400).json({ success: false, message: "This account was deleted by its owner" });
        if (["pending", "rejected"].includes(user.status)) return res.status(400).json({ success: false, message: "Use the approvals page for accounts waiting for approval" });
        if ((user.role === "admin" || role === "admin") && !isSuperAdmin(req.account)) {
            return res.status(403).json({ success: false, message: "Only a super admin can make someone an admin or change an admin's role" });
        }
        const sameProgram = role !== "teacher" || programOf(user) === program;
        if (user.role === role && sameProgram) return res.json({ success: true, message: "Role unchanged", data: publicUser(user) });
        // Always keep at least one active super admin
        if (user.role === "admin" && role !== "admin" && user.admin?.accessLevel === "super_admin") {
            const others = await userTable.countDocuments({ _id: { $ne: user._id }, role: "admin", status: "active", "admin.accessLevel": "super_admin" });
            if (!others) return res.status(400).json({ success: false, message: "This is the only super admin. Promote another super admin first." });
        }

        const was = user.role;
        // A teacher who stops teaching online (no longer a teacher, or self-paced courses only) leaves their online courses
        let unassigned = 0;
        if (was === "teacher" && (role !== "teacher" || program === "offline") && teachesIn(user, "online")) {
            const result = await onlineCourseTable.updateMany({ teachers: user._id }, { $pull: { teachers: user._id } });
            unassigned = result.modifiedCount || 0;
        }
        user.role = role;
        if (role === "teacher") {
            user.teacher = user.teacher || {};
            user.teacher.program = program;
            if (!user.teacher.employeeId) user.teacher.employeeId = await generateId("EMP", "teacher.employeeId");
        }
        if (role === "admin") {
            user.admin = user.admin || {};
            user.admin.accessLevel = accessLevel;
            user.admin.twoFactorEnabled = true;   // admins sign in with a code emailed to them
        }
        user.status = "active";
        await user.save();
        await revokeSessions({ user: user._id }, "role_changed");

        const label = role === "teacher" ? `${{ offline: "an offline (self-paced)", both: "an online and offline (self-paced)" }[program] || "an online"} teacher` : `a${role === "admin" ? "n admin" : " student"}`;
        inform(user._id, { type: "account", title: "Your role has changed", body: `You are now ${label} at Samaale Academy. Please sign in again.` });
        transporter.sendMail({
            from: process.env.EMAIL, to: user.email, subject: "Your Samaale Academy role has changed",
            text: [`Hello ${user.fullName || user.firstName},`, "", `An administrator changed your account: you are now ${label}.`,
                ...(role === "admin" ? ["When you sign in, a code is emailed to you to confirm it is you."] : []), "", "Please sign in again to continue."].join("\n")
        }).catch(() => {});
        return res.json({
            success: true,
            message: `${user.fullName || user.email} is now ${label}${unassigned ? `; removed from ${unassigned} online course(s)` : ""}. They were signed out.`,
            data: publicUser(user)
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/admin/rbac (super admins) — every role, what it may do, and how many people have it
export const get_rbac = async (req, res) => {
    try {
        const counts = await userTable.aggregate([
            { $match: { status: "active" } },
            { $group: { _id: { role: "$role", level: "$admin.accessLevel", program: "$teacher.program" }, n: { $sum: 1 } } }
        ]);
        const count = (fn) => counts.filter((c) => fn(c._id)).reduce((n, c) => n + c.n, 0);
        return res.json({
            success: true,
            data: rbac(),
            catalog: {
                areas: Object.keys(ADMIN_AREAS).map((key) => ({ key, ...AREA_INFO[key] })),
                groups: Object.entries(ROLE_PERMISSIONS).map(([key, g]) => ({ key, label: g.label, permissions: Object.entries(g.permissions).map(([k, p]) => ({ key: k, ...p })) }))
            },
            people: {
                super_admin: count((c) => c.role === "admin" && c.level === "super_admin"),
                elevated: count((c) => c.role === "admin" && c.level === "elevated"),
                standard: count((c) => c.role === "admin" && !["super_admin", "elevated"].includes(c.level)),
                teacherOnline: count((c) => c.role === "teacher" && c.program !== "offline"),
                teacherOffline: count((c) => c.role === "teacher" && ["offline", "both"].includes(c.program)),
                student: count((c) => c.role === "student")
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/admin/rbac (super admins)  { admin: { standard: [areas], elevated: [areas] }, teacherOnline: [...], teacherOffline: [...], student: [...] }
export const update_rbac = async (req, res) => {
    try {
        const saved = await saveRbac(req.body, req.account._id);
        return res.json({ success: true, message: "Roles and permissions saved. They apply straight away.", data: saved });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/admin/users/:id/access-level  { accessLevel: "standard" | "elevated" | "super_admin" } — super admins only
export const set_access_level = async (req, res) => {
    const { accessLevel } = req.body;
    if (!ACCESS_LEVELS.includes(accessLevel)) {
        return res.status(400).json({ success: false, message: "Invalid access level" });
    }
    if (req.params.id === req.account._id.toString()) {
        return res.status(400).json({ success: false, message: "You cannot change your own access level" });
    }
    try {
        const user = await userTable.findById(req.params.id);
        if (!user || user.role !== "admin") return res.status(404).json({ success: false, message: "Admin not found" });
        if (user.admin?.accessLevel === accessLevel) return res.json({ success: true, message: "Access level unchanged", data: publicUser(user) });

        // Always keep at least one active super admin
        if (user.admin?.accessLevel === "super_admin") {
            const others = await userTable.countDocuments({ _id: { $ne: user._id }, role: "admin", status: "active", "admin.accessLevel": "super_admin" });
            if (!others) return res.status(400).json({ success: false, message: "This is the only super admin. Promote another super admin first." });
        }

        user.admin.accessLevel = accessLevel;
        await user.save();
        inform(user._id, { type: "account", title: "Your admin access level changed", body: `New level: ${accessLevel.replace("_", " ")}` });
        return res.json({ success: true, message: "Access level updated", data: publicUser(user) });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- teacher videos (Admin → Teacher videos) ----------
// Which teachers may add an uploaded video and which a video link to their lessons (online and self-paced).
const teacherVideoRow = (t) => ({
    _id: t._id, fullName: t.fullName, email: t.email, avatar: t.avatar, status: t.status,
    program: programOf(t), employeeId: t.teacher?.employeeId,
    videoAccess: videoAccessOf(t)
});
const accessPatch = (body) => {
    const set = {};
    for (const key of ["upload", "link", "programs"]) if (typeof body[key] === "boolean") set[`teacher.videoAccess.${key}`] = body[key];
    return set;
};

// GET /api/admin/teacher-videos
export const list_teacher_videos = async (req, res) => {
    try {
        const teachers = await userTable.find({ role: "teacher", status: { $in: ["active", "suspended"] } }, "fullName email avatar role status teacher.program teacher.employeeId teacher.videoAccess")
            .sort({ fullName: 1 }).limit(2000);
        return res.json({ success: true, data: teachers.map(teacherVideoRow) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/admin/teacher-videos/:id  { upload?, link?, programs? }
export const set_teacher_video_access = async (req, res) => {
    const set = accessPatch(req.body);
    if (!Object.keys(set).length) return res.status(400).json({ success: false, message: "Choose what to change" });
    try {
        const teacher = /^[a-f0-9]{24}$/i.test(req.params.id) ? await userTable.findOneAndUpdate({ _id: req.params.id, role: "teacher" }, { $set: set }, { new: true }) : null;
        if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found" });
        const { upload, link, programs } = videoAccessOf(teacher);
        const allowed = [upload && "uploading videos", link && "video links", programs && "program installers"].filter(Boolean);
        inform(teacher._id, {
            type: "account",
            title: "Your lesson upload options changed",
            body: allowed.length ? `You can now add: ${allowed.join(" and ")}.` : "Adding videos and programs to lessons is turned off for your account. Ask an admin if you need it.",
            link: programOf(teacher) === "offline" ? "/offline/dashboard" : "/teacher/dashboard"
        });
        return res.json({ success: true, message: "Saved", data: teacherVideoRow(teacher) });
    } catch (error) {
        return serverError(res, error);
    }
};

