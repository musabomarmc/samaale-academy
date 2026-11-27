import crypto from "crypto";
import sessionTable from "../models/session.model.js";
import { onlineSettings } from "./onlineSettings.js";

// How many devices may be signed in to one account at the same time (Online → Settings, else MAX_DEVICES in .env, else 2)
export const maxDevices = () => onlineSettings().platform?.maxDevices || Number(process.env.MAX_DEVICES) || 2;

// Device sessions unused for this many days end (Online → Settings; 0 = never)
export const inactiveDays = () => onlineSettings().platform?.inactiveDays || 0;

// "Chrome on Windows", "Safari on iPhone"…
export const describeDevice = (userAgent = "") => {
    const ua = userAgent.toLowerCase();
    const browser = ua.includes("edg/") ? "Edge" : ua.includes("opr/") || ua.includes("opera") ? "Opera"
        : ua.includes("samsungbrowser") ? "Samsung Internet" : ua.includes("chrome") || ua.includes("crios") ? "Chrome"
            : ua.includes("firefox") || ua.includes("fxios") ? "Firefox" : ua.includes("safari") ? "Safari" : "Browser";
    const os = ua.includes("iphone") ? "iPhone" : ua.includes("ipad") ? "iPad" : ua.includes("android") ? "Android"
        : ua.includes("windows") ? "Windows" : ua.includes("mac os") ? "Mac" : ua.includes("linux") ? "Linux" : "unknown device";
    return `${browser} on ${os}`;
};

// Records a new device and signs out the least recently used ones beyond the limit
export const createSession = async (req, user, lifetimeMs) => {
    const sid = crypto.randomUUID();
    await sessionTable.create({
        user: user._id,
        sid,
        device: describeDevice(req.headers["user-agent"]),
        userAgent: req.headers["user-agent"]?.slice(0, 300),
        ip: req.ip,
        language: req.lang || undefined,
        reauthAt: new Date(),   // the password was just typed
        expiresAt: new Date(Date.now() + lifetimeMs)
    });

    const active = await sessionTable
        .find({ user: user._id, revokedAt: null, expiresAt: { $gt: new Date() } })
        .sort({ lastSeenAt: -1, createdAt: -1 });
    const extra = active.filter((s) => s.sid !== sid).slice(maxDevices() - 1);
    if (extra.length) {
        await sessionTable.updateMany(
            { _id: { $in: extra.map((s) => s._id) } },
            { revokedAt: new Date(), revokedReason: "limit" }
        );
    }
    return sid;
};

export const revokeSessions = (filter, reason) =>
    sessionTable.updateMany({ ...filter, revokedAt: null }, { revokedAt: new Date(), revokedReason: reason });

export const REVOKED_MESSAGES = {
    get limit() { return `You were signed out because your account was signed in on another device (limit: ${maxDevices()} devices at a time).`; },
    get inactive() { return `You were signed out because this device was not used for ${inactiveDays()} days. Please sign in again.`; },
    removed: "This device was signed out from your account settings.",
    password_changed: "Your password was changed, so other devices were signed out. Please sign in again.",
    suspended: "This account has been suspended.",
    role_changed: "Your role at the academy was changed. Please sign in again.",
    signed_out: "You have been signed out."
};
