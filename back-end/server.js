import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import authRouter from "./routers/auth.router.js";
import adminRouter from "./routers/admin.router.js";
import publicRouter from "./routers/public.router.js";
import progressRouter from "./routers/progress.router.js";
import contactRouter from "./routers/contact.router.js";
import subscriptionRouter from "./routers/subscription.router.js";
import assistantRouter from "./routers/assistant.router.js";
import pushRouter from "./routers/push.router.js";
import onlineRouter from "./routers/online.router.js";
import courseVideosRouter from "./routers/courseVideos.router.js";
import offlineRouter from "./routers/offline.router.js";
import { AVATAR_DIR, COURSE_IMAGE_DIR } from "./config/upload.js";
import { connectDB } from "./config/db.js";
import { reportEnvironment } from "./config/env.js";
import crypto from "crypto";
import { securityHeaders, stripOperators, sameOriginOnly, forceHttps, contentSecurityPolicy } from "./middleware/security.js";
import { loadOnlineSettings } from "./utils/onlineSettings.js";
import { loadSelfPacedCourses } from "./utils/selfPacedCourses.js";
import { startOnlineJobs } from "./utils/onlineJobs.js";
import { languageMiddleware } from "./utils/i18n.js";
import { verifyToken } from "./middleware/auth.middleware.js";
import { get_updates } from "./utils/liveUpdates.js";
import { attachLiveServer, closeLiveRooms } from "./live/liveServer.js";
import { alert } from "./utils/alerts.js";
import { sitemap, robots } from "./controllers/seo.controller.js";

const PRODUCTION = process.env.NODE_ENV === "production";

// Fail fast with a clear message instead of crashing later inside a request
if (!reportEnvironment()) {
    console.error("Fix the settings above in .env (see .env.example), then start the server again.");
    process.exit(1);
}

const app = express();
app.disable("x-powered-by");
// Which proxy in front of the server may tell us the visitor's address (login logs, request limits).
// Development: the Vite dev server on this computer. Behind a host's proxy (Render, Railway, nginx…) set TRUST_PROXY=1.
const trust = process.env.TRUST_PROXY || "loopback";
app.set("trust proxy", /^\d+$/.test(trust) ? Number(trust) : trust === "true" ? true : trust);
app.use(forceHttps);
app.use(securityHeaders);
// Requests that change something must come from this site (CSRF protection, see security.js)
app.use("/api", sameOriginOnly);
app.use(express.json({ limit: "1mb" }));
app.use(stripOperators);
// The reader's language (X-Language header) for this request: emails to people without an account follow it
app.use(languageMiddleware);

// For the host's uptime checks: is the server up and the database connected?
app.get("/api/health", (req, res) => {
    const database = mongoose.connection.readyState === 1;
    res.status(database ? 200 : 503).json({ success: database, status: database ? "ok" : "database unavailable", uptime: Math.round(process.uptime()) });
});

app.get("/api/updates", verifyToken, get_updates);
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/public", publicRouter);
app.use("/api/progress", progressRouter);
app.use("/api/contact", contactRouter);
app.use("/api/assistant", assistantRouter);
app.use("/api/push", pushRouter);
app.use("/api/online", onlineRouter);
app.use("/api/course-videos", courseVideosRouter);
app.use("/api/offline", offlineRouter);
app.use("/api", subscriptionRouter);
// Search engines: the sitemap and robots.txt (with the sitemap's full address)
app.get("/sitemap.xml", sitemap);
app.get("/robots.txt", robots(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "front-end", "public", "robots.txt")));

// An address under /api that does not exist answers in JSON (never with the web page)
app.use("/api", (req, res) => res.status(404).json({ success: false, message: "Not found" }));

// Online course pictures (cover and hero) are public, like the course pages
app.use("/uploads/course-images", express.static(COURSE_IMAGE_DIR, { maxAge: "7d" }));
// Profile photos are public; other documents go through /api/admin/documents
app.use("/uploads/avatars", express.static(AVATAR_DIR));

// ---------- the built website (npm run build) ----------
if (PRODUCTION) {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const DIST = path.join(here, "..", "front-end", "dist");
    const INDEX = path.join(DIST, "index.html");
    if (!fs.existsSync(INDEX)) {
        console.error(`The website has not been built: ${INDEX} is missing. Run "npm run build" first.`);
        process.exit(1);
    }
    // Link previews (WhatsApp, Facebook, X) need full addresses: fill in the site's address once
    const site = (process.env.APP_URL || "").replace(/\/$/, "");
    const indexHtml = fs.readFileSync(INDEX, "utf8")
        .replaceAll('content="/brand/', `content="${site}/brand/`)
        .replace('<meta property="og:type"', `<meta property="og:url" content="${site}/" />\n    <meta property="og:type"`);
    // Content-Security-Policy: only this site's scripts, plus the inline theme script in index.html (by its hash)
    const scriptHashes = [...indexHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)]
        .map(([, code]) => crypto.createHash("sha256").update(code).digest("base64"));
    const csp = contentSecurityPolicy({ scriptHashes });
    const sendIndex = (req, res) => csp(req, res, () => res.set("Cache-Control", "no-cache").type("html").send(indexHtml));

    // Built files have a fingerprint in their name, so browsers may keep them for a year
    app.use("/assets", express.static(path.join(DIST, "assets"), { maxAge: "365d", immutable: true }));
    // Other files may be kept a day, except the app's service worker, manifest and offline page: those are checked on
    // every visit, so a new version reaches everyone
    const ALWAYS_CHECK = new Set(["sw.js", "manifest.webmanifest", "offline.html"]);
    app.use(express.static(DIST, { index: false, maxAge: "1d", setHeaders: (res, file) => {
        if (ALWAYS_CHECK.has(path.basename(file))) res.set("Cache-Control", "no-cache");
    } }));
    // Missing files stay 404; every other address is a page of the app
    app.get(/^\/(uploads|videos|assets)\//, (req, res) => res.status(404).send("Not found"));
    app.get(/.*/, sendIndex);
}

// Errors no route handled: a JSON answer, never a stack trace
app.use((error, req, res, next) => { // eslint-disable-line no-unused-vars
    if (error.type === "entity.parse.failed") return res.status(400).json({ success: false, message: "The request could not be read" });
    if (error.type === "entity.too.large") return res.status(413).json({ success: false, message: "The request is too large" });
    console.error("Unhandled error:", error);
    alert("Unhandled error", error, `${req.method} ${req.path}`);
    res.status(500).json({ success: false, message: "Server error" });
});

// Must match the proxy target in front-end/vite.config.js
const port = process.env.PORT || 4000;

await connectDB();
await loadOnlineSettings();
// courses published in Offline → Courses join the course lists before the first request
await loadSelfPacedCourses();
// Plan reminders, the monthly report notice, course-fee reminders and upload clean-up (every hour)
startOnlineJobs();
// HOST=127.0.0.1 behind nginx on a VPS: only nginx (https, limits) can reach the app, never the internet directly.
// Empty: every network address (needed on Render / Railway, where the host proxy connects from outside).
const host = process.env.HOST || undefined;
const server = app.listen(port, host, () => {
    console.log(`the server is running on http://${host || "localhost"}:${port}${PRODUCTION ? " (production)" : ""}`);
});
// Lesson videos and materials can be several GB: on a slow connection the upload takes longer than Node's default
// 5-minute limit for one request, so that limit is turned off (headers must still arrive within the default 60 s)
server.requestTimeout = 0;
// …but a connection that sends nothing at all for 2 minutes is closed, so half-sent requests cannot pile up and tie the
// server up (a real upload keeps sending, a playing video keeps receiving). IDLE_TIMEOUT_MS in .env changes it.
server.timeout = Number(process.env.IDLE_TIMEOUT_MS) || 2 * 60 * 1000;
// Our own live classes (WebSocket at /ws/live, video through the built-in media server)
attachLiveServer(server);

// Hosts stop the server with SIGTERM when deploying a new version: finish open requests, then close the database
const shutdown = (signal) => {
    console.log(`${signal} received, shutting down…`);
    closeLiveRooms();
    server.close(() => mongoose.disconnect().finally(() => process.exit(0)));
    setTimeout(() => process.exit(0), 10000).unref();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason);
    alert("Unhandled promise rejection", reason);
});
