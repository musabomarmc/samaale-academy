import securityEventTable from "../models/securityEvent.model.js";
import sessionTable from "../models/session.model.js";
import userTable from "../models/auth.model.js";
import { revokeSessions } from "../utils/sessions.js";
import { audit } from "../utils/audit.js";
import { inform } from "../utils/notify.js";
import { serverError } from "../utils/http.js";

// Admin → Security (super admins): what happened, who did it and from where. Read-only: nothing here changes or
// deletes the log.

const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const escape = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const HOUR = 60 * 60 * 1000;

const shape = (e) => ({
    _id: e._id, type: e.type, result: e.result, createdAt: e.createdAt,
    actor: e.actor ? { _id: e.actor._id || e.actor, fullName: e.actor.fullName || e.actorName || "", email: e.actor.email || "", role: e.actor.role || e.actorRole || "" } : null,
    target: e.target ? { _id: e.target._id || e.target, fullName: e.target.fullName || "", email: e.target.email || "" } : null,
    identifier: e.identifier || "", ip: e.ip || "", device: e.device || "", method: e.method || "", path: e.path || "", status: e.status || null,
    details: e.details || null
});

// GET /api/admin/security — the overview: counts for the last 24 hours and 7 days, addresses with many failed
// sign-ins, accounts locked, and the latest serious events
export const security_overview = async (req, res) => {
    try {
        const day = new Date(Date.now() - 24 * HOUR);
        const week = new Date(Date.now() - 7 * 24 * HOUR);
        const count = (filter) => securityEventTable.countDocuments(filter);
        const [failed24, failed7, signins24, locked7, newDevices7, denied24, adminActions7, reauthFailed7, topAddresses, serious] = await Promise.all([
            count({ type: "auth.sign_in", result: "failure", createdAt: { $gte: day } }),
            count({ type: "auth.sign_in", result: "failure", createdAt: { $gte: week } }),
            count({ type: "auth.sign_in", result: "success", createdAt: { $gte: day } }),
            count({ type: "auth.locked", createdAt: { $gte: week } }),
            count({ type: "auth.new_device", createdAt: { $gte: week } }),
            count({ type: "access.denied", createdAt: { $gte: day } }),
            count({ type: /^admin\./, createdAt: { $gte: week } }),
            count({ type: "auth.reauth", result: "failure", createdAt: { $gte: week } }),
            securityEventTable.aggregate([
                { $match: { type: { $in: ["auth.sign_in", "auth.two_factor", "auth.reauth"] }, result: "failure", createdAt: { $gte: day } } },
                { $group: { _id: "$ip", failures: { $sum: 1 }, accounts: { $addToSet: "$identifier" }, last: { $max: "$createdAt" } } },
                { $sort: { failures: -1 } }, { $limit: 8 }
            ]),
            securityEventTable.find({ $or: [{ type: { $in: ["auth.locked", "auth.new_device", "auth.reauth", "auth.two_factor"] }, createdAt: { $gte: week } }, { type: /^admin\./, createdAt: { $gte: week } }] })
                .sort({ createdAt: -1 }).limit(15).populate("actor", "fullName email role").populate("target", "fullName email").lean()
        ]);
        return res.json({
            success: true,
            data: {
                counts: { failed24, failed7, signins24, locked7, newDevices7, denied24, adminActions7, reauthFailed7 },
                // an address with many failures across many accounts looks like password guessing (credential stuffing)
                topAddresses: topAddresses.map((a) => ({ ip: a._id || "unknown", failures: a.failures, accounts: a.accounts.filter(Boolean).length, last: a.last })),
                recent: serious.map(shape)
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/admin/security/events?kind=&result=&q=&user=&before=  — the log, newest first, 50 at a time
// kind: "auth" | "admin" | "access" | "session" | "export" (or a full type); q: email, name, address or account name typed
export const security_events = async (req, res) => {
    try {
        const filter = {};
        const kind = String(req.query.kind || "");
        if (["auth", "admin", "access", "session", "export"].includes(kind)) filter.type = new RegExp(`^${kind}\\.`);
        else if (/^[a-z_]+\.[a-z_]+$/.test(kind)) filter.type = kind;
        if (["success", "failure", "info"].includes(req.query.result)) filter.result = req.query.result;
        if (isId(req.query.user)) filter.$or = [{ actor: req.query.user }, { target: req.query.user }];
        const q = String(req.query.q || "").trim().slice(0, 80);
        if (q) {
            const pattern = new RegExp(escape(q), "i");
            const people = await userTable.find({ $or: [{ email: pattern }, { fullName: pattern }] }, "_id").limit(50).lean();
            const ids = people.map((p) => p._id);
            filter.$and = [{ $or: [{ identifier: pattern }, { ip: pattern }, { actorName: pattern }, { actor: { $in: ids } }, { target: { $in: ids } }] }];
        }
        const before = req.query.before && new Date(String(req.query.before));
        if (before && !Number.isNaN(before.getTime())) filter.createdAt = { $lt: before };
        const events = await securityEventTable.find(filter).sort({ createdAt: -1 }).limit(51)
            .populate("actor", "fullName email role").populate("target", "fullName email").lean();
        return res.json({ success: true, data: events.slice(0, 50).map(shape), more: events.length > 50 });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/admin/users/:id/sessions/revoke — sign an account out on every device (a lost phone, a stolen
// password). Admin accounts only by a super admin; never your own (use Settings for that).
export const revoke_user_sessions = async (req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: "User not found" });
    if (String(req.params.id) === String(req.account._id)) return res.status(400).json({ success: false, message: "Use Settings → Security to sign out your own devices" });
    try {
        const user = await userTable.findById(req.params.id, "fullName email role");
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        if (user.role === "admin" && req.account.admin?.accessLevel !== "super_admin") {
            return res.status(403).json({ success: false, message: "Only a super admin can sign out an admin" });
        }
        const result = await revokeSessions({ user: user._id }, "removed");
        inform(user._id, { type: "account", title: "You were signed out on every device", body: "An administrator signed your account out for your security. Sign in again; if you did not expect this, change your password." });
        return res.json({ success: true, message: result.modifiedCount ? `${user.fullName || user.email} was signed out on ${result.modifiedCount} device${result.modifiedCount === 1 ? "" : "s"}` : `${user.fullName || user.email} was not signed in anywhere`, count: result.modifiedCount });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/admin/users/:id/sessions — the devices an account is signed in on (to decide whether to sign it out)
export const user_sessions = async (req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: "User not found" });
    try {
        const sessions = await sessionTable.find({ user: req.params.id, revokedAt: null, expiresAt: { $gt: new Date() } }).sort({ lastSeenAt: -1 }).lean();
        audit(req, "admin.view_sessions", { target: req.params.id, result: "info" });
        return res.json({ success: true, data: sessions.map((s) => ({ device: s.device, ip: s.ip, signedInAt: s.createdAt, lastSeenAt: s.lastSeenAt })) });
    } catch (error) {
        return serverError(res, error);
    }
};
