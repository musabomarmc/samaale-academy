import securityEventTable from "../models/securityEvent.model.js";
import { describeDevice } from "./sessions.js";
import { postAlert, siteName } from "./alerts.js";

// Writes to the security log (models/securityEvent.model.js). Never throws and never holds up the answer:
// a log entry that cannot be written is reported in the server log instead.
// No passwords, codes, tokens or request bodies are ever written here: only who, what, when, where and the result.

const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));

const who = (req, actor) => {
    const a = actor || req.account || null;
    return a?._id ? { actor: a._id, actorName: a.fullName || a.email || "", actorRole: a.role } : { actor: isId(req.user?.id) ? req.user.id : null };
};

// audit(req, "auth.password_changed", { target, result, identifier, details, actor })
export const audit = (req, type, { result = "success", target = null, identifier, details, actor } = {}) =>
    securityEventTable.create({
        type, result, ...who(req, actor),
        target: isId(target?._id || target) ? (target._id || target) : null,
        identifier: identifier ? String(identifier).slice(0, 120) : undefined,
        ip: req.ip,
        device: describeDevice(req.headers?.["user-agent"]),
        method: req.method,
        path: req.originalUrl?.split("?")[0]?.slice(0, 200),
        details
    }).catch((error) => console.error("Could not write the security log:", error.message));

// Route middleware for admin actions: logs the action once the answer is sent, with its result.
//   router.patch("/users/:id/role", …, audited("admin.user_role", (req) => ({ role: req.body.role })), set_user_role)
// :id is recorded as the target account when it is one; other ids go into details.
export const audited = (type, detailsOf = () => undefined, { userTarget = true } = {}) => (req, res, next) => {
    res.on("finish", () => {
        let details;
        try { details = detailsOf(req, res); } catch { details = undefined; }
        const id = req.params?.id;
        securityEventTable.create({
            type, ...who(req),
            result: res.statusCode < 400 ? "success" : "failure",
            target: userTarget && isId(id) ? id : null,
            ip: req.ip,
            device: describeDevice(req.headers?.["user-agent"]),
            method: req.method,
            path: req.originalUrl?.split("?")[0]?.slice(0, 200),
            status: res.statusCode,
            details: { ...(!userTarget && id && { id: String(id).slice(0, 60) }), ...details }
        }).catch((error) => console.error("Could not write the security log:", error.message));
    });
    next();
};

// Refused requests (wrong role, admin level, permission). The same person + address is logged at most once
// per 10 minutes, so someone clicking around cannot flood the log.
const lastDenied = new Map();
export const deniedAccess = (req, reason) => {
    const key = `${req.user?.id || req.ip}|${req.originalUrl?.split("?")[0]}`;
    const now = Date.now();
    if (now - (lastDenied.get(key) || 0) < 10 * 60 * 1000) return;
    lastDenied.set(key, now);
    if (lastDenied.size > 5000) for (const [k, at] of lastDenied) if (now - at > 10 * 60 * 1000) lastDenied.delete(k);
    audit(req, "access.denied", { result: "failure", details: { reason } });
};

// Serious events go to the alert webhook (ALERT_WEBHOOK_URL), at most once per kind and account every 30 minutes.
// Like the error alerts, they carry no passwords or personal details beyond the account's email.
const lastAlert = new Map();
export const securityAlert = (key, text) => {
    const now = Date.now();
    if (now - (lastAlert.get(key) || 0) < 30 * 60 * 1000) return;
    lastAlert.set(key, now);
    postAlert(`🔐 Security (${siteName()}): ${text}`).catch(() => {});
};
