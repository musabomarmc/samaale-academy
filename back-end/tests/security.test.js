// Security headers, CSRF origin check, request limits and error answers
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app;
// RATE_LIMIT_LOCAL: request limits also apply to requests from this computer
before(async () => { app = await startApp("security", { RATE_LIMIT_LOCAL: "true" }); });
after(async () => { await app?.stop(); });

test("security headers on every answer", async () => {
    const res = await app.call("GET", "/api/health");
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN");
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal(res.headers.get("x-powered-by"), null);
});

test("requests that change data from another site are blocked", async () => {
    const res = await app.call("POST", "/api/contact", { origin: "https://evil.example", body: {} });
    assert.equal(res.status, 403);
    const crossSite = await app.call("POST", "/api/contact", { headers: { "Sec-Fetch-Site": "cross-site" }, body: {} });
    assert.equal(crossSite.status, 403);
    const ownSite = await app.call("POST", "/api/contact", { origin: app.base, body: {} });
    assert.notEqual(ownSite.status, 403);
});

test("request limits are counted in the database and answer 429", async () => {
    let last;
    for (let i = 0; i < 6; i++) last = await app.call("POST", "/api/auth/forgot-password", { body: { email: "limit@test.local" } });
    assert.equal(last.status, 429);
    assert.ok(last.headers.get("retry-after"));
    assert.ok(await app.db.collection("rate_limits").countDocuments() > 0);
});

test("unknown API addresses answer JSON 404, broken JSON answers 400 without details", async () => {
    const missing = await app.call("GET", "/api/does-not-exist");
    assert.equal(missing.status, 404);
    const broken = await fetch(`${app.base}/api/contact`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{oops" });
    assert.equal(broken.status, 400);
    const body = await broken.json();
    assert.equal(body.stack, undefined);
});

test("oversized bodies are refused", async () => {
    const res = await app.call("POST", "/api/contact", { body: { message: "x".repeat(1_100_000) } });
    assert.equal(res.status, 413);
});

test("sitemap lists public pages and published live courses only", async () => {
    await app.db.collection("online_courses").insertMany([
        { title: "Public", slug: "public-course", published: true, teachers: [new (await import("mongodb")).ObjectId()] },
        { title: "No teacher", slug: "teacherless-course", published: true, teachers: [] },
        { title: "Draft", slug: "draft-course", published: false, teachers: [] }
    ]);
    const res = await fetch(`${app.base}/sitemap.xml`);
    const body = await res.text();
    assert.equal(res.status, 200);
    assert.match(body, /<loc>http:\/\/localhost:5173\/pricing<\/loc>/);
    assert.match(body, /online\/courses\/public-course/);
    assert.doesNotMatch(body, /draft-course/);
    assert.doesNotMatch(body, /teacherless-course/, "a course without a teacher stays hidden");
    const robots = await (await fetch(`${app.base}/robots.txt`)).text();
    assert.match(robots, /Disallow: \/api\//);
    assert.match(robots, /Sitemap: http:\/\/localhost:5173\/sitemap.xml/);
});
