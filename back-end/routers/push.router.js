import { Router } from "express";
import { verifyToken } from "../middleware/auth.middleware.js";
import { pushPublicKey, pushSubscriptionTable, pushTo } from "../utils/push.js";
import { serverError } from "../utils/http.js";

// Mounted at /api/push — device notifications (Web Push)
const router = Router();
router.use((req, res, next) => {
    req.body ??= {};
    next();
});

// GET /api/push/key — the public key browsers subscribe with
router.get("/key", async (req, res) => {
    try {
        return res.json({ success: true, data: { publicKey: await pushPublicKey() } });
    } catch (error) {
        return serverError(res, error);
    }
});

const deviceName = (ua = "") => {
    const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
    const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iPhone / iPad" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "";
    return os ? `${browser} on ${os}` : browser;
};

// Push addresses come from the browser makers' push services only. The server sends requests to these addresses, so
// any other host is refused (otherwise someone could make the server call a site of their choice).
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^([a-z0-9-]+\.)*push\.apple\.com$/, /^([a-z0-9-]+\.)*notify\.windows\.com$/];
const pushHostAllowed = (endpoint) => {
    try {
        const url = new URL(endpoint);
        return url.protocol === "https:" && !url.port && PUSH_HOSTS.some((re) => re.test(url.hostname)) && endpoint.length <= 1000;
    } catch {
        return false;
    }
};
const MAX_DEVICES = 20;

// POST /api/push/subscribe  { endpoint, keys: { p256dh, auth } } — this browser wants device notifications
router.post("/subscribe", verifyToken, async (req, res) => {
    const { endpoint, keys } = req.body;
    if (typeof endpoint !== "string" || !pushHostAllowed(endpoint) || typeof keys?.p256dh !== "string" || typeof keys?.auth !== "string" || keys.p256dh.length > 200 || keys.auth.length > 100) {
        return res.status(400).json({ success: false, message: "This browser did not send a valid subscription" });
    }
    try {
        // a person's oldest devices make room for a new one
        const mine = await pushSubscriptionTable.find({ user: req.user.id, endpoint: { $ne: endpoint } }, "_id").sort({ createdAt: -1 }).skip(MAX_DEVICES - 1).lean();
        if (mine.length) await pushSubscriptionTable.deleteMany({ _id: { $in: mine.map((d) => d._id) } });
        await pushSubscriptionTable.updateOne(
            { endpoint },
            { $set: { user: req.user.id, keys: { p256dh: keys.p256dh, auth: keys.auth }, device: deviceName(req.headers["user-agent"]) } },
            { upsert: true }
        );
        return res.json({ success: true, message: "Device notifications are on for this device" });
    } catch (error) {
        return serverError(res, error);
    }
});

// POST /api/push/unsubscribe  { endpoint } — stop on this device
router.post("/unsubscribe", verifyToken, async (req, res) => {
    try {
        await pushSubscriptionTable.deleteOne({ endpoint: String(req.body.endpoint || ""), user: req.user.id });
        return res.json({ success: true, message: "Device notifications are off for this device" });
    } catch (error) {
        return serverError(res, error);
    }
});

// GET /api/push/devices — the user's devices with notifications on
router.get("/devices", verifyToken, async (req, res) => {
    try {
        const list = await pushSubscriptionTable.find({ user: req.user.id }, "device createdAt endpoint").sort({ createdAt: -1 }).lean();
        return res.json({ success: true, data: list.map((d) => ({ _id: d._id, device: d.device, createdAt: d.createdAt, endpoint: d.endpoint })) });
    } catch (error) {
        return serverError(res, error);
    }
});

// POST /api/push/test — send a test notification to the user's devices
router.post("/test", verifyToken, async (req, res) => {
    await pushTo([req.user.id], { title: "Samaale Academy", body: "Device notifications work on this device.", link: "/notifications", type: "test" });
    return res.json({ success: true, message: "Test notification sent" });
});

export default router;
