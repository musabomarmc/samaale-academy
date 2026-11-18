// Load and stress test on a THROWAWAY server and database (never production): starts the real server through the test
// helpers, fills it with sample students, then sends traffic in three rounds and reports speed, errors and memory.
//   node back-end/scripts/loadTest.js            (needs MongoDB on this computer, like the tests)
// Request limits (sign-in guessing etc.) are off for local test traffic, so this measures the application itself.
import { execSync } from "child_process";
import { startApp } from "../tests/helpers.js";

const STUDENTS = Number(process.env.LOAD_STUDENTS) || 300;
const ROUNDS = [
    { name: "normal", users: 50, seconds: 20 },
    { name: "heavy", users: 200, seconds: 20 },
    { name: "spike", users: 500, seconds: 15 }
];

const memoryMB = (pid) => {
    try {
        if (process.platform === "win32") {
            const line = execSync(`tasklist /FI "PID eq ${pid}" /FO CSV /NH`).toString();
            return Math.round(Number(line.split('","')[4].replace(/[^\d]/g, "")) / 1024);
        }
        return Math.round(Number(execSync(`ps -o rss= -p ${pid}`).toString()) / 1024);
    } catch { return null; }
};
const percentile = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] || 0;

const app = await startApp("load");
try {
    // ---------- sample data ----------
    const now = new Date();
    const course = (await app.db.collection("online_courses").insertOne({ title: "Load Course", slug: "load-course", teachers: [], published: true, availability: "open", price: 10, approval: { status: "approved" }, createdAt: now, updatedAt: now })).insertedId;
    const admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "super_admin" })).email);
    const cookies = [];
    for (let i = 0; i < STUDENTS; i++) {
        const u = await app.createUser({ role: "student" });
        await app.db.collection("online_applications").insertOne({ course, student: u._id, status: "approved", code: `APP-L-${i}`, fee: { status: i % 3 ? "paid" : "unpaid", amount: 10, paidAmount: i % 3 ? 10 : 0, payments: i % 3 ? [{ amount: 10, method: "evc", paidAt: now }] : [], refunds: [], period: { number: 1, start: now, end: new Date(now.getTime() + 30 * 86400000) } }, createdAt: now, updatedAt: now });
        if (i < 120) cookies.push(await app.signIn(u.email));
    }
    console.log(`sample data: ${STUDENTS} students, ${cookies.length} signed in, server memory ${memoryMB(app.pid)} MB`);

    // what one user does: mostly reading pages and their own data, sometimes an admin report
    const actions = [
        (i) => app.call("GET", "/api/online/courses"),
        (i) => app.call("GET", "/api/public/plans"),
        (i) => app.call("GET", "/api/auth/me", { cookie: cookies[i % cookies.length] }),
        (i) => app.call("GET", "/api/progress", { cookie: cookies[i % cookies.length] }),
        (i) => app.call("GET", "/api/online/my-applications", { cookie: cookies[i % cookies.length] }),
        (i) => app.call("GET", "/api/online/notifications", { cookie: cookies[i % cookies.length] }),
        (i) => (i % 20 === 0 ? app.call("GET", "/api/admin/finance", { cookie: admin }) : app.call("GET", "/api/online/courses"))
    ];

    const results = [];
    for (const round of ROUNDS) {
        const times = [], statuses = {};
        let errors = 0, count = 0, peakMB = 0;
        const end = Date.now() + round.seconds * 1000;
        const sampler = setInterval(() => { peakMB = Math.max(peakMB, memoryMB(app.pid) || 0); }, 1000);
        await Promise.all(Array.from({ length: round.users }, async (_, user) => {
            let n = user;
            while (Date.now() < end) {
                const started = performance.now();
                try {
                    const res = await actions[n % actions.length](n);
                    statuses[res.status] = (statuses[res.status] || 0) + 1;
                    if (res.status >= 500) errors++;
                } catch {
                    errors++;
                    statuses.failed = (statuses.failed || 0) + 1;
                }
                times.push(performance.now() - started);
                count++;
                n += round.users;
            }
        }));
        clearInterval(sampler);
        times.sort((a, b) => a - b);
        const row = {
            round: round.name, users: round.users, requests: count, perSecond: Math.round(count / round.seconds),
            p50ms: Math.round(percentile(times, 0.5)), p95ms: Math.round(percentile(times, 0.95)), p99ms: Math.round(percentile(times, 0.99)),
            errors, errorRate: `${((errors / Math.max(1, count)) * 100).toFixed(2)}%`, peakMemoryMB: peakMB, statuses: JSON.stringify(statuses)
        };
        results.push(row);
        console.log(row);
    }
    // still healthy afterwards?
    const health = await app.call("GET", "/api/health");
    console.log(`after the test: /api/health ${health.status} ${JSON.stringify(health.data)}, memory ${memoryMB(app.pid)} MB`);
    console.table(results.map(({ statuses, ...r }) => r));
} finally {
    await app.stop();
}
process.exit(0);
