// Production settings: the server refuses to start with unsafe settings, hides error details, and serves the built
// website with its security headers. (Runs the real server with NODE_ENV=production on a throwaway database.)
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { startApp } from "./helpers.js";
import { checkEnvironment } from "../config/env.js";
import { serverError } from "../utils/http.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const MONGO = (process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017").replace(/\/$/, "");
const STRONG = "f3a9c1e07b5d4e2a9c8b7a6f5e4d3c2b1a0f9e8d7c6b5a49382716f5e4d3c2b1a0";
const PROD = { NODE_ENV: "production", JWT_SECRET: STRONG, APP_URL: "https://samaale.example", EMAIL: "noreply@samaale.example", EMAIL_PASSWORD: "not-a-real-password", SMTP_HOST: "" };

const withEnv = (env, fn) => {
    const saved = { ...process.env };
    Object.assign(process.env, env);
    try { return fn(); } finally { process.env = saved; }
};

// Starts server.js and waits for it to stop by itself (or kills it after `ms`) → { code, output }
const runServer = (env, ms = 15000) => new Promise((resolve) => {
    const child = spawn(process.execPath, ["back-end/server.js"], { cwd: ROOT, env: { ...process.env, PORT: "4899", MONGODB_URI: `${MONGO}/samaale-test-prod-refuse-${process.pid}`, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (d) => { output += d; });
    child.stderr.on("data", (d) => { output += d; });
    const timer = setTimeout(() => { child.kill(); resolve({ code: "still running", output }); }, ms);
    child.on("exit", (code) => { clearTimeout(timer); resolve({ code, output }); });
});

describe("unsafe production settings stop the server", () => {
    test("a short or example JWT secret, or no email account", async () => {
        for (const [env, expected] of [
            [{ ...PROD, JWT_SECRET: "short-secret" }, /JWT_SECRET must be at least 32 characters/],
            [{ ...PROD, JWT_SECRET: "replace-with-a-long-random-string-0123456789abcdef" }, /JWT_SECRET still has the example value/],
            [{ ...PROD, EMAIL: "", EMAIL_PASSWORD: "" }, /EMAIL \/ EMAIL_PASSWORD/]
        ]) {
            const { code, output } = await runServer(env);
            assert.equal(code, 1, `the server should refuse to start: ${output.slice(-300)}`);
            assert.match(output, expected);
        }
    });

    test("warnings for a database without a password, http, short invite codes", () => {
        const { warnings } = withEnv({ ...PROD, MONGODB_URI: "mongodb://127.0.0.1:27017/samaale", FORCE_HTTPS: "", ADMIN_INVITE_CODES: "ADM-1234" }, checkEnvironment);
        assert.ok(warnings.some((w) => /no username and password/.test(w)));
        assert.ok(warnings.some((w) => /FORCE_HTTPS/.test(w)));
        assert.ok(warnings.some((w) => /ADMIN_INVITE_CODES has a short code/.test(w)));
        const ok = withEnv({ ...PROD, MONGODB_URI: "mongodb://app:secret@127.0.0.1:27017/samaale", FORCE_HTTPS: "true", ADMIN_INVITE_CODES: "" }, checkEnvironment);
        assert.ok(!ok.warnings.some((w) => /no username and password|FORCE_HTTPS|ADMIN_INVITE_CODES/.test(w)));
        assert.deepEqual(ok.errors, []);
    });

    test("error answers carry no details in production", () => {
        const answer = (env) => withEnv(env, () => {
            let body;
            const res = { status: () => ({ json: (b) => { body = b; } }) };
            const quiet = console.error;
            console.error = () => {};
            try { serverError(res, new Error("E11000 duplicate key in collection users: secret-detail")); } finally { console.error = quiet; }
            return body;
        });
        assert.deepEqual(answer({ NODE_ENV: "production" }), { success: false, message: "Server error" });
        assert.match(answer({ NODE_ENV: "development" }).error, /secret-detail/, "details only while developing");
    });
});

const built = fs.existsSync(path.join(ROOT, "front-end", "dist", "index.html"));
describe("the production server", { skip: !built && "front-end/dist is not built (npm run build)" }, () => {
    test("pages have a Content-Security-Policy; addresses outside the app are not served", async () => {
        // FORCE_HTTPS off: the test talks plain http (a local .env may switch it on)
        const app = await startApp("production", { ...PROD, FORCE_HTTPS: "" });
        try {
            const page = await fetch(`${app.base}/courses`);
            assert.equal(page.status, 200);
            const csp = page.headers.get("content-security-policy") || "";
            assert.match(csp, /default-src 'self'/);
            assert.match(csp, /object-src 'none'/);
            assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/, "no inline scripts allowed");
            assert.equal(page.headers.get("x-frame-options"), "SAMEORIGIN");
            assert.equal(page.headers.get("x-content-type-options"), "nosniff");
            for (const url of ["/.env", "/back-end/.env", "/uploads/documents/x.pdf", "/videos/x.mp4", "/package.json", "/../.env"]) {
                const res = await fetch(`${app.base}${url}`);
                const text = await res.text();
                assert.ok(!/JWT_SECRET|MONGODB_URI|"dependencies"/.test(text), `${url} leaked a file`);
            }
            // the installable app: its files are always checked for a newer version
            for (const [url, type] of [["/sw.js", /javascript/], ["/manifest.webmanifest", /manifest\+json/], ["/offline.html", /html/]]) {
                const res = await fetch(`${app.base}${url}`);
                assert.equal(res.status, 200, url);
                assert.match(res.headers.get("content-type") || "", type, url);
                assert.match(res.headers.get("cache-control") || "", /no-cache/, url);
            }
            const api = await app.call("GET", "/api/does-not-exist");
            assert.equal(api.status, 404);
            assert.deepEqual(api.data, { success: false, message: "Not found" });
        } finally {
            await app.stop();
        }
    });
});
