// Health check for cron (every 5 minutes, see deploy/setup-server.sh) or GitHub Actions (.github/workflows/uptime.yml):
//   npm run health:check                       checks the site in APP_URL
//   node back-end/scripts/health-check.js --url https://samaaleacademy.com --no-local
// Checks:
//   - the site answers  GET /api/health  (website + database), twice before calling it down
//   - the https certificate does not expire within 14 days
//   - local only: disks holding the project, backups and videos are under 90 % full, and the newest backup is under 36 h old
// Posts to ALERT_WEBHOOK_URL when something goes wrong and again when it is fixed (never the same alert twice in a row,
// warnings at most once a day). Exits 1 while something is wrong, so cron logs and GitHub show it too.
import fs from "fs";
import os from "os";
import path from "path";
import tls from "tls";
import { fileURLToPath } from "url";

try { await import("dotenv/config"); } catch { /* GitHub Actions runs it without installing packages */ }
const { postAlert } = await import("../utils/alerts.js");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };
const SITE = (arg("url") || process.env.HEALTH_URL || process.env.APP_URL || "").replace(/\/$/, "");
const LOCAL = !process.argv.includes("--no-local");
const STATE_FILE = process.env.HEALTH_STATE_FILE || path.join(os.tmpdir(), "samaale-health-state.json");
const DAY = 24 * 60 * 60 * 1000;

if (!SITE) {
    console.error("Set APP_URL (or HEALTH_URL, or pass --url https://your-site).");
    process.exit(1);
}

const state = (() => { try { return JSON.parse(fs.readFileSync(STATE_FILE, "utf8")); } catch { return {}; } })();
const problems = []; // { key, text, kind: "down" | "warning" }

// ---------- the site ----------
const checkSite = async () => {
    let last = "";
    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            const res = await fetch(`${SITE}/api/health`, { signal: AbortSignal.timeout(15000), headers: { "User-Agent": "samaale-health-check" } });
            const body = await res.json().catch(() => ({}));
            if (res.ok && body.success) return { ok: true, uptime: body.uptime };
            last = res.status === 503 ? "the website answers but the database is unavailable" : `HTTP ${res.status}`;
        } catch (error) {
            last = error.name === "TimeoutError" ? "no answer within 15 s" : error.cause?.code || error.message;
        }
        if (attempt === 1) await new Promise((r) => setTimeout(r, 10000));
    }
    return { ok: false, reason: last };
};

// ---------- the https certificate ----------
const certificateDays = (host) => new Promise((resolve) => {
    const socket = tls.connect({ host, port: 443, servername: host, timeout: 10000 }, () => {
        const cert = socket.getPeerCertificate();
        socket.end();
        resolve(cert?.valid_to ? Math.floor((new Date(cert.valid_to).getTime() - Date.now()) / DAY) : null);
    });
    socket.on("error", () => resolve(null));
    socket.on("timeout", () => { socket.destroy(); resolve(null); });
});

// ---------- this machine ----------
const diskUse = (dir) => {
    try {
        const s = fs.statfsSync(dir);
        return { dir, usedPercent: Math.round((1 - s.bavail / s.blocks) * 100), freeGB: (s.bavail * s.bsize) / 1024 ** 3 };
    } catch { return null; }
};
const newestBackupHours = (dir) => {
    try {
        const files = fs.readdirSync(dir).filter((f) => /^samaale-.*\.gz$/.test(f)).map((f) => fs.statSync(path.join(dir, f)).mtimeMs);
        return files.length ? (Date.now() - Math.max(...files)) / 3600000 : null;
    } catch { return null; }
};

const site = await checkSite();
if (!site.ok) problems.push({ key: "site", kind: "down", text: `🔴 ${SITE} is DOWN: ${site.reason}` });

if (SITE.startsWith("https://")) {
    const days = await certificateDays(new URL(SITE).hostname);
    if (days !== null && days < 14) problems.push({ key: "certificate", kind: "warning", text: `⚠️ ${SITE}: the https certificate expires in ${days} day(s). Check that certbot renews it (sudo certbot renew --dry-run).` });
}

if (LOCAL) {
    const dirs = [...new Set([ROOT, process.env.BACKUP_DIR || "/var/backups/samaale", process.env.VIDEO_STORAGE_DIR].filter(Boolean))];
    for (const d of dirs.map(diskUse).filter(Boolean)) {
        if (d.usedPercent >= 90) problems.push({ key: `disk:${d.dir}`, kind: "warning", text: `⚠️ ${SITE}: the disk holding ${d.dir} is ${d.usedPercent} % full (${d.freeGB.toFixed(1)} GB free). Uploads and backups fail when it is full.` });
    }
    const backupDir = process.env.BACKUP_DIR || "/var/backups/samaale";
    if (fs.existsSync(backupDir)) {
        const hours = newestBackupHours(backupDir);
        if (hours === null || hours > 36) problems.push({ key: "backup", kind: "warning", text: `⚠️ ${SITE}: ${hours === null ? "there is no database backup" : `the newest database backup is ${Math.round(hours)} hours old`} in ${backupDir}. Check the backup job: crontab -l, and logs/backup.log in the project folder.` });
    }
}

// ---------- alerts: on change, and warnings at most once a day ----------
const now = Date.now();
const next = { problems: {}, checkedAt: new Date(now).toISOString() };
for (const p of problems) {
    const before = state.problems?.[p.key];
    const repeat = p.kind === "warning" && before && now - before.alertedAt > DAY;
    if (!before || repeat) {
        const sent = await postAlert(p.text);
        next.problems[p.key] = { since: before?.since || now, alertedAt: now, sent };
    } else {
        next.problems[p.key] = before;
    }
}
// fixed since the last check
for (const [key, before] of Object.entries(state.problems || {})) {
    if (next.problems[key]) continue;
    const minutes = Math.round((now - before.since) / 60000);
    await postAlert(key === "site" ? `🟢 ${SITE} is back up (down for about ${minutes} min).` : `✅ ${SITE}: fixed — ${key.replace(/^disk:/, "disk space for ")}.`);
}
try { fs.writeFileSync(STATE_FILE, JSON.stringify(next)); } catch { /* read-only: alerts may repeat */ }

const line = site.ok ? `OK ${SITE} (up ${Math.round((site.uptime || 0) / 60)} min)` : `DOWN ${SITE}: ${site.reason}`;
console.log(`${new Date(now).toISOString()} ${line}${problems.filter((p) => p.kind === "warning").map((p) => ` | ${p.text}`).join("")}`);
process.exit(problems.length ? 1 : 0);
