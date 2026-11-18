// Test helpers: each test file starts the real server on its own port with its own throwaway database
// (dropped at the end), and talks to it over HTTP like the website does.
//
//   const app = await startApp("auth");             // server + database
//   const user = await app.createUser({ role: "student" });
//   const res = await app.call("POST", "/api/auth/sign_in", { body: {...} });
//   await app.stop();
//
// Needs MongoDB: TEST_MONGODB_URI (default mongodb://127.0.0.1:27017). Email is switched off.
import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import os from "os";
import mongoose from "mongoose";
import bcrypt from "bcrypt";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const MONGO = (process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017").replace(/\/$/, "");
let nextPort = 4900 + Math.floor(Math.random() * 80);

export const PASSWORD = "Testpass123";

// seed(db): optional, runs on the empty database before the server starts (e.g. published self-paced courses)
export const startApp = async (name, env = {}, seed) => {
    const port = nextPort++;
    const dbUri = `${MONGO}/samaale-test-${name}-${process.pid}`;
    const base = `http://localhost:${port}`;
    let output = "";
    // Uploads and private videos go to throwaway folders, never to the real back-end/uploads or video storage
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), `samaale-files-${name}-`));
    const connection = await mongoose.createConnection(dbUri).asPromise();
    await connection.dropDatabase();
    if (seed) await seed(connection);
    const server = spawn(process.execPath, ["back-end/server.js"], {
        cwd: ROOT,
        env: {
            ...process.env,
            PORT: String(port),
            MONGODB_URI: dbUri,
            NODE_ENV: "test",
            JWT_SECRET: "test-secret-that-is-long-enough-for-the-checks-0123456789",
            EMAIL: "", EMAIL_PASSWORD: "", SMTP_HOST: "", GEMINI_API_KEY: "",
            WAAFIPAY_MERCHANT_UID: "", WAAFIPAY_STORE_ID: "", WAAFIPAY_HPP_KEY: "",
            APP_URL: "http://localhost:5173",
            UPLOAD_DIR: path.join(scratch, "uploads"), VIDEO_STORAGE_DIR: path.join(scratch, "videos"),
            ...env
        },
        stdio: ["ignore", "pipe", "pipe"]
    });
    server.stdout.on("data", (d) => { output += d; });
    server.stderr.on("data", (d) => { output += d; });

    for (let i = 0; i < 80; i++) {
        try { if ((await fetch(`${base}/api/health`)).ok) break; } catch { /* still starting */ }
        if (server.exitCode !== null) throw new Error(`server exited:\n${output}`);
        await new Promise((r) => setTimeout(r, 250));
    }

    // fetch with JSON in and out; cookie: the "access_token=…" pair from a sign-in
    const call = async (method, url, { body, cookie, origin, headers = {} } = {}) => {
        const res = await fetch(base + url, {
            method,
            headers: { ...(body !== undefined && { "Content-Type": "application/json" }), ...(cookie && { Cookie: cookie }), ...(origin && { Origin: origin }), ...headers },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
        const text = await res.text();
        let data;
        try { data = JSON.parse(text); } catch { data = text; }
        const setCookie = res.headers.get("set-cookie") || "";
        return { status: res.status, data, headers: res.headers, setCookie, cookie: setCookie.split(";")[0] };
    };

    let count = 0;
    // Inserts an account straight into the database. Returns its fields plus _id and email.
    const createUser = async ({ role = "student", password = PASSWORD, accessLevel, program, status = "active", ...extra } = {}) => {
        count += 1;
        const email = extra.email || `${role}${count}@test.local`;
        const doc = {
            firstName: "Test", lastName: `${role} ${count}`, fullName: `Test ${role} ${count}`, email,
            password: await bcrypt.hash(password, 4), role, status, emailVerified: true,
            ...(role === "admin" && { admin: { accessLevel, twoFactorEnabled: true } }),
            ...(role === "teacher" && { teacher: { program: program || "online" } }),
            ...extra
        };
        const { insertedId } = await connection.collection("users").insertOne(doc);
        return { ...doc, _id: insertedId };
    };

    // Signs in a student/teacher with a password → the session cookie
    const signIn = async (email, password = PASSWORD) => {
        const res = await call("POST", "/api/auth/sign_in", { body: { identifier: email, password } });
        if (res.status !== 200) throw new Error(`sign-in failed for ${email}: ${res.status} ${JSON.stringify(res.data)}`);
        return res.cookie;
    };

    // Admins need the emailed 2FA code: read it by replacing the stored hash with one we know
    const signInAdmin = async (email, password = PASSWORD) => {
        const first = await call("POST", "/api/auth/sign_in", { body: { identifier: email, password } });
        if (!first.data.twoFactorToken) throw new Error(`admin sign-in failed: ${JSON.stringify(first.data)}`);
        const crypto = await import("crypto");
        await connection.collection("otps").updateOne({ email, purpose: "two_factor" }, { $set: { codeHash: crypto.createHash("sha256").update("123456").digest("hex"), attempts: 0 } });
        const second = await call("POST", "/api/auth/two-factor/verify", { body: { twoFactorToken: first.data.twoFactorToken, code: "123456" } });
        if (second.status !== 200) throw new Error(`2FA failed: ${JSON.stringify(second.data)}`);
        return second.cookie;
    };

    const stop = async () => {
        // wait until the server has really exited: dropping the database while it still writes would leave it behind
        if (server.exitCode === null) {
            const exited = new Promise((resolve) => server.once("exit", resolve));
            server.kill();
            await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 5000))]);
        }
        await connection.dropDatabase().catch(() => {});
        // index builds the server started just before it stopped finish inside MongoDB and recreate empty collections:
        // drop once more after they have landed
        for (let quiet = 0, i = 0; quiet < 3 && i < 15; i++) {
            await new Promise((resolve) => setTimeout(resolve, 300));
            const back = await connection.db.listCollections().toArray().catch(() => []);
            if (back.length) { quiet = 0; await connection.dropDatabase().catch(() => {}); } else quiet++;
        }
        await connection.close().catch(() => {});
        // the stopped server may hold a file a moment longer on Windows: retry, never fail the test over it
        try { fs.rmSync(scratch, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* left in the temp folder */ }
    };

    return { base, call, db: connection, createUser, signIn, signInAdmin, stop, output: () => output, pid: server.pid };
};
