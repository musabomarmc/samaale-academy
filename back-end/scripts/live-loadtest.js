// Live room load test: a real class in the built-in live room, with one teacher sending camera + microphone and
// N students watching, each in its own headless Chrome session with a fake camera.
//   npm run live:loadtest                         10 students, 1 minute of class
//   npm run live:loadtest -- --viewers 30 --minutes 3
//   npm run live:loadtest -- --viewers 20 --screen   the teacher also shares the screen
//
// Everything runs on this computer against a throwaway database (dropped at the end) and its own ports, so the
// dev server and its data are not touched. It reports, per student, whether video arrived and how fast, and the
// CPU and memory of the server and its media workers during the class.
//
// Run it on the production server (same CPU as real classes) to size it; the Chrome windows use CPU too, so the
// numbers are on the safe side. It does not replace one test with real phones on mobile data (see DEPLOYMENT.md).
// The website is the production build (built into a temporary folder), so page loading is as fast as for visitors.
// Needs: MongoDB, Google Chrome or Chromium (CHROME_PATH to choose one), front-end packages installed.
import "dotenv/config";
import { spawn, execFile } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import mongoose from "mongoose";
import bcrypt from "bcrypt";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const FRONT = path.join(ROOT, "front-end");
const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : fallback;
};
const VIEWERS = Math.max(1, Number(arg("viewers", 10)));
const MINUTES = Math.max(0.25, Number(arg("minutes", 1)));
const SCREEN = process.argv.includes("--screen");
const API_PORT = Number(arg("api-port", 4990));
const WEB_PORT = Number(arg("web-port", 5990));
const DEBUG_PORT = Number(arg("debug-port", 9340));
const MONGO = (process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017").replace(/\/$/, "");
const DB_URI = `${MONGO}/samaale-loadtest-${process.pid}`;
const PASSWORD = "Loadtest123";
const WEB = `http://localhost:${WEB_PORT}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);

const findChrome = () => [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
].find((p) => p && fs.existsSync(p));

// ---------- CPU and memory of the server and its mediasoup workers ----------
const run = (file, args) => new Promise((resolve) => execFile(file, args, { windowsHide: true }, (e, out) => resolve(e ? "" : out)));
// { cpuSeconds, memoryMB } summed over the server process and its child processes
const usageOf = async (pid) => {
    if (process.platform === "win32") {
        const script = `$ids=@(${pid})+@(Get-CimInstance Win32_Process -Filter "ParentProcessId=${pid}" | ForEach-Object ProcessId); Get-Process -Id $ids -ErrorAction SilentlyContinue | Select-Object Id,CPU,WorkingSet64 | ConvertTo-Json -Compress`;
        const out = await run("powershell.exe", ["-NoProfile", "-Command", script]);
        const list = [].concat(out.trim() ? JSON.parse(out) : []);
        return { cpuSeconds: list.reduce((n, p) => n + (p.CPU || 0), 0), memoryMB: list.reduce((n, p) => n + (p.WorkingSet64 || 0), 0) / 1048576, processes: list.length };
    }
    const children = (await run("pgrep", ["-P", String(pid)])).split(/\s+/).filter(Boolean);
    let cpu = 0, mem = 0, count = 0;
    const ticks = 100; // USER_HZ on Linux
    for (const id of [String(pid), ...children]) {
        try {
            const stat = fs.readFileSync(`/proc/${id}/stat`, "utf8").split(") ")[1].split(" ");
            cpu += (Number(stat[11]) + Number(stat[12])) / ticks;
            mem += Number(stat[21]) * 4096 / 1048576;
            count += 1;
        } catch { /* gone, or not Linux */ }
    }
    return { cpuSeconds: cpu, memoryMB: mem, processes: count };
};

// ---------- Chrome DevTools protocol over one browser connection ----------
const connectBrowser = async () => {
    let info;
    for (let i = 0; i < 60 && !info; i++) {
        await wait(250);
        info = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`).then((r) => r.json()).catch(() => null);
    }
    if (!info) throw new Error("Chrome did not start");
    const ws = new WebSocket(info.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.addEventListener("open", r); ws.addEventListener("error", j); });
    let id = 0;
    const pending = new Map();
    ws.addEventListener("message", (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id && pending.has(msg.id)) {
            const { resolve, reject } = pending.get(msg.id);
            pending.delete(msg.id);
            msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
        }
    });
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
        const n = ++id;
        pending.set(n, { resolve, reject });
        ws.send(JSON.stringify({ id: n, method, params, ...(sessionId && { sessionId }) }));
    });
    return { send, close: () => ws.close() };
};

const evaluate = async (browser, sessionId, expression) =>
    (await browser.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId)).result?.value;

// One person in their own browser context (separate cookies and storage), already signed in, in the room
const openPerson = async (browser, { cookie, user }, url) => {
    const { browserContextId } = await browser.send("Target.createBrowserContext", {});
    await browser.send("Storage.setCookies", { browserContextId, cookies: [{ name: "access_token", value: cookie, domain: "localhost", path: "/", httpOnly: true }] });
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    await browser.send("Page.enable", {}, sessionId);
    await browser.send("Page.addScriptToEvaluateOnNewDocument", {
        source: `try { localStorage.setItem("user", ${JSON.stringify(JSON.stringify(user))}); localStorage.setItem("i18nextLng", "en"); localStorage.setItem("languageChosen", "1"); } catch {}`
    }, sessionId);
    await browser.send("Page.navigate", { url }, sessionId);
    return { sessionId, targetId, browserContextId };
};

const VIDEO_STATE = `(() => {
    const v = [...document.querySelectorAll("video")].find((x) => x.videoWidth > 0);
    if (!v) return null;
    const q = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality() : {};
    return { width: v.videoWidth, height: v.videoHeight, frames: q.totalVideoFrames || 0, dropped: q.droppedVideoFrames || 0, playing: !v.paused };
})()`;

// Busy share of the whole test computer (all processes, all cores) since the previous call
let lastTimes = null;
const machineBusy = () => {
    const now = os.cpus().reduce((t, c) => { for (const [k, v] of Object.entries(c.times)) t[k] = (t[k] || 0) + v; return t; }, {});
    const prev = lastTimes;
    lastTimes = now;
    if (!prev) return null;
    const total = Object.keys(now).reduce((n, k) => n + now[k] - prev[k], 0);
    return total ? (1 - (now.idle - prev.idle) / total) * 100 : null;
};

const percentile = (list, p) => {
    if (!list.length) return null;
    const sorted = [...list].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
};

// ---------- the test ----------
const children = [];
let db, vite, browser, chromeDir, buildDir;
const cleanup = async () => {
    try { browser?.close(); } catch { /* closed */ }
    for (const child of children) child.kill();
    await vite?.close?.().catch(() => {});
    await new Promise((r) => (vite?.httpServer ? vite.httpServer.close(r) : r()));
    if (buildDir) fs.rmSync(buildDir, { recursive: true, force: true });
    if (db) { await db.dropDatabase().catch(() => {}); await db.close().catch(() => {}); }
    // Chrome needs a moment to let go of its profile folder (Windows locks open files)
    if (chromeDir) {
        await wait(1500);
        try { fs.rmSync(chromeDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch { /* left in the temp folder */ }
    }
};

try {
    const chromePath = findChrome();
    if (!chromePath) throw new Error("Chrome / Chromium not found: set CHROME_PATH");

    log(`Preparing a class: 1 teacher, ${VIEWERS} students, ${MINUTES} min${SCREEN ? ", with screen sharing" : ""}`);
    db = await mongoose.createConnection(DB_URI).asPromise();
    await db.dropDatabase();
    const hash = await bcrypt.hash(PASSWORD, 4);
    const person = (role, n, extra = {}) => ({ firstName: role === "teacher" ? "Teacher" : "Student", lastName: String(n), fullName: `${role === "teacher" ? "Teacher" : "Student"} ${n}`, email: `${role}${n}@loadtest.local`, password: hash, role, status: "active", emailVerified: true, ...extra });
    const { insertedId: teacherId } = await db.collection("users").insertOne(person("teacher", 1, { teacher: { program: "online" } }));
    const students = Array.from({ length: VIEWERS }, (_, i) => person("student", i + 1));
    const studentIds = Object.values((await db.collection("users").insertMany(students)).insertedIds);
    const { insertedId: courseId } = await db.collection("online_courses").insertOne({ title: "Load test class", slug: "load-test", teachers: [teacherId], published: true, availability: "open", price: 0, approval: { status: "approved" } });
    await db.collection("online_applications").insertMany(studentIds.map((student, i) => ({ course: courseId, student, status: "approved", code: `LT-${i}`, fee: { status: "paid" } })));
    const { insertedId: classId } = await db.collection("online_live_classes").insertOne({ course: courseId, title: "Load test", startsAt: new Date(), durationMinutes: 120, platform: "samaale", joinUrl: "", joined: [], cancelled: false, endedAt: null, startedAt: null });

    log("Starting the server and the website");
    const server = spawn(process.execPath, ["back-end/server.js"], {
        cwd: ROOT,
        env: { ...process.env, PORT: String(API_PORT), MONGODB_URI: DB_URI, NODE_ENV: "development", EMAIL: "", EMAIL_PASSWORD: "", SMTP_HOST: "", GEMINI_API_KEY: "", LIVE_MAX_VIEWERS: String(VIEWERS + 10), JWT_SECRET: process.env.JWT_SECRET || "loadtest-secret-loadtest-secret-loadtest-secret" },
        stdio: ["ignore", "ignore", "pipe"]
    });
    children.push(server);
    let serverErrors = "";
    server.stderr.on("data", (d) => { serverErrors += d; });
    for (let i = 0; i < 80; i++) {
        if ((await fetch(`http://localhost:${API_PORT}/api/health`).then((r) => r.ok).catch(() => false))) break;
        if (server.exitCode !== null) throw new Error(`The server stopped:\n${serverErrors}`);
        await wait(250);
    }
    // The website as visitors get it: the production build (bundled, minified), served with the API behind it
    const { build, preview } = await import(pathToFileURL(path.join(FRONT, "node_modules", "vite", "dist", "node", "index.js")).href);
    const target = `http://localhost:${API_PORT}`;
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "samaale-loadtest-site-"));
    buildDir = outDir;
    log("Building the website (production build)");
    await build({ root: FRONT, configFile: path.join(FRONT, "vite.config.js"), logLevel: "error", build: { outDir, emptyOutDir: true } });
    vite = await preview({
        root: FRONT, configFile: path.join(FRONT, "vite.config.js"), logLevel: "silent", build: { outDir },
        preview: { port: WEB_PORT, strictPort: true, proxy: { "/api": { target }, "/uploads": { target }, "/ws": { target, ws: true } } }
    });

    const signIn = async (email) => {
        const res = await fetch(`http://localhost:${API_PORT}/api/auth/sign_in`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identifier: email, password: PASSWORD }) });
        const body = await res.json();
        if (!res.ok) throw new Error(`Sign-in failed for ${email}: ${body.message}`);
        return { cookie: (res.headers.get("set-cookie") || "").split(";")[0].split("=").slice(1).join("="), user: body.data };
    };
    const teacherLogin = await signIn("teacher1@loadtest.local");
    const studentLogins = [];
    for (let i = 1; i <= VIEWERS; i++) studentLogins.push(await signIn(`student${i}@loadtest.local`));

    log("Starting Chrome with a fake camera and microphone");
    chromeDir = fs.mkdtempSync(path.join(os.tmpdir(), "samaale-loadtest-"));
    const chrome = spawn(chromePath, [
        "--headless=new", `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${chromeDir}`,
        "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required",
        "--auto-select-desktop-capture-source=Entire screen", "--allow-http-screen-capture",
        "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
        "--mute-audio", "--no-first-run", "--no-default-browser-check", "about:blank"
    ], { stdio: "ignore" });
    children.push(chrome);
    browser = await connectBrowser();

    const roomUrl = `${WEB}/online/live/${classId}/room`;
    const teacher = await openPerson(browser, teacherLogin, roomUrl);
    const control = (label) => `(() => { const b = document.querySelector('button[title="${label}"]'); if (!b || b.disabled) return false; b.click(); return true; })()`;
    let started = false;
    for (let i = 0; i < 120 && !started; i++) {
        await wait(500);
        started = await evaluate(browser, teacher.sessionId, control("Camera")).catch(() => false);
    }
    if (!started) {
        const page = await evaluate(browser, teacher.sessionId, `location.pathname + " | " + document.body.innerText.replace(/\\s+/g, " ").slice(0, 300)`).catch(() => "");
        throw new Error(`The teacher could not start the camera (the room did not open). The page shows: ${page}`);
    }
    await wait(1500);
    await evaluate(browser, teacher.sessionId, control("Microphone")).catch(() => false);
    if (SCREEN) { await wait(1000); await evaluate(browser, teacher.sessionId, control("Share screen")).catch(() => false); }
    log("Teacher is live (camera + microphone). Students are joining…");

    const before = await usageOf(server.pid);
    machineBusy();
    const joinBusy = [];
    const t0 = Date.now();
    const viewers = [];
    for (const [i, login] of studentLogins.entries()) {
        const openedAt = Date.now();
        viewers.push({ n: i + 1, openedAt, ...(await openPerson(browser, login, roomUrl)), firstVideoMs: null, state: null });
        await wait(300); // a realistic trickle, not everyone in the same millisecond
    }

    // until everyone has video (or 60 s), then the steady class
    const joinDeadline = Date.now() + 60000;
    const pollAll = async () => {
        await Promise.all(viewers.map(async (v) => {
            const state = await evaluate(browser, v.sessionId, VIDEO_STATE).catch(() => null);
            if (state && v.firstVideoMs === null) v.firstVideoMs = Date.now() - v.openedAt;
            v.state = state || v.state;
        }));
    };
    while (Date.now() < joinDeadline && viewers.some((v) => v.firstVideoMs === null)) {
        await pollAll();
        await wait(1000);
        const busy = machineBusy();
        if (busy !== null) joinBusy.push(busy);
    }
    log(`${viewers.filter((v) => v.firstVideoMs !== null).length}/${VIEWERS} students receive video. Class running for ${MINUTES} min…`);

    const samples = [];
    let last = { ...(await usageOf(server.pid)), at: Date.now() };
    const steadyEnd = Date.now() + MINUTES * 60000;
    const framesAtStart = new Map();
    await pollAll();
    for (const v of viewers) framesAtStart.set(v.n, v.state?.frames || 0);
    while (Date.now() < steadyEnd) {
        await wait(5000);
        const now = { ...(await usageOf(server.pid)), at: Date.now() };
        samples.push({ cpu: ((now.cpuSeconds - last.cpuSeconds) / ((now.at - last.at) / 1000)) * 100, memoryMB: now.memoryMB, machine: machineBusy() });
        last = now;
    }
    await pollAll();
    const after = await usageOf(server.pid);
    const seconds = MINUTES * 60;

    // ---------- report ----------
    const got = viewers.filter((v) => v.firstVideoMs !== null);
    const playing = viewers.filter((v) => (v.state?.frames || 0) - (framesAtStart.get(v.n) || 0) > seconds * 5); // at least ~5 fps on average
    const fps = viewers.map((v) => ((v.state?.frames || 0) - (framesAtStart.get(v.n) || 0)) / seconds).filter((f) => f > 0);
    const joins = got.map((v) => v.firstVideoMs);
    const cpu = samples.map((s) => s.cpu);
    const cores = os.cpus().length;
    console.log("\n================ Live room load test ================");
    console.log(`Students                 ${VIEWERS}${SCREEN ? " (teacher sharing camera + screen)" : " (teacher sharing camera + microphone)"}`);
    console.log(`Received video           ${got.length}/${VIEWERS}`);
    console.log(`Video kept playing       ${playing.length}/${VIEWERS}  (frames still arriving during the ${MINUTES} min)`);
    if (joins.length) console.log(`Time to first video      median ${(percentile(joins, 50) / 1000).toFixed(1)} s · slowest ${(Math.max(...joins) / 1000).toFixed(1)} s`);
    if (fps.length) console.log(`Frames per second        median ${percentile(fps, 50).toFixed(1)} · lowest ${Math.min(...fps).toFixed(1)}`);
    const res = got[0]?.state;
    if (res) console.log(`Video size (first)       ${res.width}×${res.height}`);
    if (cpu.length) console.log(`Server CPU               average ${(cpu.reduce((a, b) => a + b, 0) / cpu.length).toFixed(0)} % · peak ${Math.max(...cpu).toFixed(0)} %  (100 % = one full core; this machine has ${cores})`);
    const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
    const machineJoin = avg(joinBusy);
    const machineClass = avg(samples.map((x) => x.machine).filter((x) => x !== null));
    if (machineClass !== null) console.log(`Test computer CPU        ${machineJoin !== null ? `${machineJoin.toFixed(0)} % while students joined · ` : ""}${machineClass.toFixed(0)} % during the class  (all processes, all cores)`);
    console.log(`Server memory            ${before.memoryMB.toFixed(0)} MB before → ${after.memoryMB.toFixed(0)} MB during the class (${after.processes} processes)`);
    console.log(`Test length              ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    const missing = viewers.filter((v) => v.firstVideoMs === null).map((v) => v.n);
    if (missing.length) console.log(`\nNo video for students: ${missing.join(", ")}`);
    const serverShare = cpu.length ? Math.max(...cpu) / cores : 0;
    const busiest = Math.max(machineJoin ?? 0, machineClass ?? 0);
    if (busiest > 85) {
        console.log(`\nThis computer was ${busiest.toFixed(0)} % busy running ${VIEWERS + 1} browsers, while the server used at most ${serverShare.toFixed(0)} % of it.`);
        console.log("Slow joins or low frame rates above come from the test computer, not the server. Use fewer students,");
        console.log("or open the students from a second computer, to measure the server alone.");
    } else {
        console.log("\nThe Chrome windows of this test run on the same computer, so the server numbers are on the safe side.");
    }
    console.log("=====================================================\n");
    process.exitCode = got.length === VIEWERS && playing.length === VIEWERS ? 0 : 1;
} catch (error) {
    console.error(`\nLoad test failed: ${error.message}`);
    process.exitCode = 1;
} finally {
    await cleanup();
    setTimeout(() => process.exit(process.exitCode ?? 0), 500).unref();
}
