// Security headers for every answer, and a small in-memory limit on how often a request can be repeated
// (password guessing, code spamming). One server process keeps its own counts; they reset when it restarts.

const PRODUCTION = process.env.NODE_ENV === "production";

export const securityHeaders = (req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    // the site is never shown inside another site's frame (click-jacking)
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), display-capture=(self), geolocation=(), payment=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    // browsers only use https for this site from now on (only sent once it is served over https)
    if (PRODUCTION && req.secure) res.setHeader("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
    next();
};

// Removes keys that MongoDB would read as operators ("$ne", "$gt"…) or paths ("a.b") from what visitors send,
// so a value like { "email": { "$ne": null } } can never change a database query
const clean = (value, depth = 0) => {
    if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
    if (!value || typeof value !== "object" || depth > 20) return value;
    for (const key of Object.keys(value)) {
        if (key.startsWith("$") || key.includes(".")) delete value[key];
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

const buckets = new Map();
// forget finished windows every 10 minutes
setInterval(() => {
    const now = Date.now();
    for (const [key, b] of buckets) if (b.resetAt <= now) buckets.delete(key);
}, 10 * 60 * 1000).unref();

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const visitorAndAccount = (req) => `${req.ip}|${String(req.body?.email || req.body?.identifier || req.body?.twoFactorToken || "").trim().toLowerCase().slice(0, 200)}`;

// Allows `max` requests per `windowMinutes` for each key. The default key is the visitor's address plus the
// email they typed, so students sharing one mobile-network address do not block each other.
//   rateLimit("sign-in", { max: 10, windowMinutes: 15 })
export const rateLimit = (name, { max, windowMinutes, key = visitorAndAccount }) => (req, res, next) => {
    // during development (and the automated tests) requests from this computer are not limited
    if (!PRODUCTION && LOOPBACK.has(req.ip)) return next();
    const id = `${name}|${key(req)}`;
    const now = Date.now();
    let bucket = buckets.get(id);
    if (!bucket || bucket.resetAt <= now) {
        bucket = { count: 0, resetAt: now + windowMinutes * 60 * 1000 };
        buckets.set(id, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) {
        const minutes = Math.max(1, Math.ceil((bucket.resetAt - now) / 60000));
        res.setHeader("Retry-After", String(minutes * 60));
        return res.status(429).json({ success: false, message: `Too many attempts. Please try again in ${minutes} minutes.` });
    }
    next();
};

// Per visitor address only (for requests that carry no email)
export const byAddress = (req) => req.ip;
