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
            code: `ADM-${part()}-${part()}`,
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
            userTable.aggregate([{ $group: { _id: { role: "$role", status: "$status" }, count: { $sum: 1 } } }]),
            userTable.countDocuments({ createdAt: { $gte: weekAgo } }),
            userTable.find({}, "fullName firstName lastName email role status avatar createdAt").sort({ createdAt: -1 }).limit(6),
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
    if (req.query.status) filter.status = String(req.query.status);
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
