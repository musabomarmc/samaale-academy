import mongoose from "mongoose";

// Security headers for every answer, CSRF and https checks, and limits on how often a request can be repeated
// (password guessing, code spamming). The limits are kept in MongoDB, shared by every server process.

const PRODUCTION = process.env.NODE_ENV === "production";

export const securityHeaders = (req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    // the site is never shown inside another site's frame (click-jacking)
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), display-capture=(self), geolocation=(), payment=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
    // browsers only use https for this site from now on (only sent once it is served over https)
    if (PRODUCTION && req.secure) res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    // API answers can hold personal data: never keep them in shared caches
    if (req.path.startsWith("/api/")) res.setHeader("Cache-Control", "no-store");
    next();
};

// Content-Security-Policy for the built website (production). scriptHashes are the sha256 hashes of the inline
// <script> blocks in index.html (the theme script), computed by server.js, so no other inline script can run.
export const contentSecurityPolicy = ({ scriptHashes = [] } = {}) => {
    const policy = [
        "default-src 'self'",
        `script-src 'self' ${scriptHashes.map((h) => `'sha256-${h}'`).join(" ")}`.trim(),
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        // uploaded videos, and direct https MP4 / WebM links on lessons
        "media-src 'self' blob: https:",
        // the live room's WebSocket is on this same site
        "connect-src 'self' wss: ws:",
        // lesson video links (privacy-enhanced YouTube, Vimeo, Google Drive), the Contact page map (Google Maps), and
        // lesson PDFs shown inside the classroom ('self': only this site's own files)
        "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://drive.google.com https://www.google.com https://maps.google.com",
        "frame-ancestors 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "upgrade-insecure-requests"
    ].join("; ");
    return (req, res, next) => {
        res.setHeader("Content-Security-Policy", policy);
        next();
    };
};

// FORCE_HTTPS=true (production, behind a proxy with TRUST_PROXY set): plain-http page visits are sent to https.
// Off by default: without TRUST_PROXY the server cannot tell https from http and would redirect forever.
export const forceHttps = (req, res, next) => {
    if (!PRODUCTION || process.env.FORCE_HTTPS !== "true" || req.secure || req.path === "/api/health") return next();
    if (req.method !== "GET" && req.method !== "HEAD") return res.status(403).json({ success: false, message: "Use https" });
    return res.redirect(308, `https://${req.headers.host}${req.originalUrl}`);
};

// ---------- cross-site request protection (CSRF) ----------
// The sign-in cookie is SameSite=Lax, so browsers do not send it with requests started by other sites.
// As a second layer, requests that change something must come from this site: the Origin header (or, when a
// browser leaves it out, Sec-Fetch-Site) is checked. Other trusted sites can be added in ALLOWED_ORIGINS.
const hostOf = (url) => { try { return new URL(url).host.toLowerCase(); } catch { return null; } };
const trustedHosts = () => new Set([
    hostOf(process.env.APP_URL || ""),
    ...String(process.env.ALLOWED_ORIGINS || "").split(",").map((o) => hostOf(o.trim()))
].filter(Boolean));
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

// Is this Origin header this site (or a site trusted in APP_URL / ALLOWED_ORIGINS; local pages in development)?
export const trustedOrigin = (req, origin) => {
    const host = hostOf(origin);
    const own = [req.headers.host, req.headers["x-forwarded-host"]].filter(Boolean).map((h) => String(h).split(",")[0].trim().toLowerCase());
    return Boolean(host && (own.includes(host) || trustedHosts().has(host) || (!PRODUCTION && LOCAL_HOST.test(host))));
};

export const sameOriginOnly = (req, res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    const origin = req.headers.origin;
    const fetchSite = req.headers["sec-fetch-site"];
    if (!origin) {
        // Old browsers and tools (curl, uptime checks) send neither header; a browser on another site says so
        if (fetchSite === "cross-site") return res.status(403).json({ success: false, message: "Request blocked" });
        return next();
    }
    if (trustedOrigin(req, origin)) return next();
    return res.status(403).json({ success: false, message: "Request blocked" });
};

// Removes keys that MongoDB would read as operators ("$ne", "$gt"…) or paths ("a.b") from what visitors send,
// so a value like { "email": { "$ne": null } } can never change a database query
const clean = (value, depth = 0) => {
    if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
    if (!value || typeof value !== "object" || depth > 20) return value;
    for (const key of Object.keys(value)) {
        // also never "__proto__" / "constructor" / "prototype", which could reach an object's prototype
        if (key.startsWith("$") || key.includes(".") || key === "__proto__" || key === "constructor" || key === "prototype") delete value[key];
        else value[key] = clean(value[key], depth + 1);
    }
    return value;
};
export const stripOperators = (req, res, next) => {
    if (req.body && typeof req.body === "object") clean(req.body);
    next();
};

// The named fields must be text: anything else (a number, a list, an object) is treated as empty,
// so the visitor gets a clear "required" answer instead of a server error
export const textFields = (...names) => (req, res, next) => {
    for (const name of names) if (req.body && name in req.body && typeof req.body[name] !== "string") req.body[name] = "";
    next();
};

// ---------- request limits (kept in MongoDB) ----------
// Counts live in the "rate_limits" collection, so every server process shares them and they survive restarts.
// MongoDB deletes a count when its window ends (TTL index on resetAt). If the database cannot be reached, requests
// are let through rather than blocking the whole site.
const limits = () => mongoose.connection.collection("rate_limits");
let indexReady = false;
const ensureIndex = () => {
    if (indexReady) return;
    indexReady = true;
    limits().createIndex({ resetAt: 1 }, { expireAfterSeconds: 0 }).catch((error) => {
        indexReady = false;
        console.error("Could not create the rate_limits index:", error.message);
    });
};

// Adds one to the count for `id` (a new window starts when the old one has ended) → { count, resetAt }
const hit = async (id, windowMs) => {
    ensureIndex();
    const now = new Date();
    const live = { $gt: ["$resetAt", now] };
    return limits().findOneAndUpdate(
        { _id: id },
        [{ $set: {
            count: { $cond: [live, { $add: ["$count", 1] }, 1] },
            resetAt: { $cond: [live, "$resetAt", new Date(now.getTime() + windowMs)] }
        } }],
        { upsert: true, returnDocument: "after" }
    );
};

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const visitorAndAccount = (req) => `${req.ip}|${String(req.body?.email || req.body?.identifier || req.body?.twoFactorToken || "").trim().toLowerCase().slice(0, 200)}`;

// Allows `max` requests per `windowMinutes` for each key. The default key is the visitor's address plus the
// email they typed, so students sharing one mobile-network address do not block each other.
//   rateLimit("sign-in", { max: 10, windowMinutes: 15 })
export const rateLimit = (name, { max, windowMinutes, key = visitorAndAccount }) => async (req, res, next) => {
    // during development, requests from this computer are not limited (RATE_LIMIT_LOCAL=true turns them on)
    if (!PRODUCTION && LOOPBACK.has(req.ip) && process.env.RATE_LIMIT_LOCAL !== "true") return next();
    let bucket;
    try {
        bucket = await hit(`${name}|${key(req)}`, windowMinutes * 60 * 1000);
    } catch (error) {
        console.error("Rate limit check failed:", error.message);
        return next();
    }
    if (bucket && bucket.count > max) {
        const minutes = Math.max(1, Math.ceil((new Date(bucket.resetAt).getTime() - Date.now()) / 60000));
        res.setHeader("Retry-After", String(minutes * 60));
        return res.status(429).json({ success: false, message: `Too many attempts. Please try again in ${minutes} minutes.` });
    }
    next();
};

// True for the first call with this id in each window, false for the others (atomic: two requests at the same
// moment cannot both be first). On a database error, true.
export const firstInWindow = async (id, windowMs) => {
    try {
        return (await hit(id, windowMs))?.count === 1;
    } catch (error) {
        console.error("Cooldown check failed:", error.message);
        return true;
    }
};

// Per visitor address only (for requests that carry no email)
export const byAddress = (req) => req.ip;

// ---------- account lockout (also kept in MongoDB) ----------
// Counts wrong passwords per account name (email/username), from any address: after LOCKOUT.max failures in
// LOCKOUT.windowMinutes the name is locked for LOCKOUT.lockMinutes. Names that have no account are counted the
// same way, so the lock never reveals whether an account exists.
export const LOCKOUT = { max: 10, windowMinutes: 15, lockMinutes: 15 };
const failKey = (identifier) => `login-failures|${identifier}`;
const lockKey = (identifier) => `login-lock|${identifier}`;

// Minutes left on the lock, or 0
export const lockedMinutes = async (identifier) => {
    try {
        const lock = await limits().findOne({ _id: lockKey(identifier), resetAt: { $gt: new Date() } });
        return lock ? Math.max(1, Math.ceil((lock.resetAt.getTime() - Date.now()) / 60000)) : 0;
    } catch (error) {
        console.error("Lockout check failed:", error.message);
        return 0;
    }
};

// Resolves true when this failure locked the account name
export const recordLoginFailure = async (identifier) => {
    try {
        const failures = await hit(failKey(identifier), LOCKOUT.windowMinutes * 60 * 1000);
        if (failures && failures.count >= LOCKOUT.max) {
            await limits().updateOne(
                { _id: lockKey(identifier) },
                { $set: { resetAt: new Date(Date.now() + LOCKOUT.lockMinutes * 60 * 1000), count: 0 } },
                { upsert: true }
            );
            await limits().deleteOne({ _id: failKey(identifier) });
            return true;
        }
    } catch (error) {
        console.error("Could not record a failed sign-in:", error.message);
    }
    return false;
};

export const clearLoginFailures = (identifier) =>
    limits().deleteMany({ _id: { $in: [failKey(identifier), lockKey(identifier)] } }).catch(() => {});
