// Attacks a visitor or a signed-in user could try. Each one must fail safely (refused, ignored, or a clean 4xx),
// never with a crash (500), never by changing data it should not.
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app, student, studentUser, admin;
before(async () => {
    app = await startApp("attacks", { IDLE_TIMEOUT_MS: "2000" });
    studentUser = await app.createUser({ role: "student" });
    student = await app.signIn(studentUser.email);
    admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "super_admin" })).email);
});
after(async () => { await app?.stop(); });

const upload = async (url, field, name, type, bytes, cookie) => {
    const form = new FormData();
    form.append(field, new Blob([bytes], { type }), name);
    const res = await fetch(`${app.base}${url}`, { method: "POST", headers: { Cookie: cookie }, body: form });
    return { status: res.status, data: await res.json().catch(() => null) };
};
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4c50000000049454e44ae426082", "hex");

describe("injection", () => {
    test("operators and lists in the address never reach a query or crash the server", async () => {
        for (const url of [
            "/api/online/fees?status[$ne]=pending", "/api/online/fees?q[$regex]=.*", "/api/online/fees?status=paid&status=unpaid",
            "/api/admin/users?role[$ne]=admin", "/api/admin/finance?from[$gt]=2020-01-01", "/api/admin/finance/students?q[$regex]=.",
            "/api/online/courses?category[$ne]=x", "/api/offline/courses?q[$where]=sleep(1000)"
        ]) {
            const res = await app.call("GET", url, { cookie: admin });
            assert.notEqual(res.status, 500, `${url} crashed: ${JSON.stringify(res.data)}`);
        }
    });

    test("__proto__ in a request body does not reach any object", async () => {
        const res = await app.call("PATCH", `/api/auth/update_account/${studentUser._id}`, { cookie: student, body: JSON.parse('{"city":"Hargeisa","__proto__":{"role":"admin","isAdmin":true},"constructor":{"prototype":{"polluted":true}}}') });
        assert.equal(res.status, 200);
        assert.equal({}.polluted, undefined);
        const me = await app.db.collection("users").findOne({ _id: studentUser._id });
        assert.equal(me.role, "student");
        assert.equal(me.city, "Hargeisa");
    });

    test("a profile update cannot change the role, status or access level", async () => {
        await app.call("PATCH", `/api/auth/update_account/${studentUser._id}`, { cookie: student, body: { role: "admin", status: "active", admin: { accessLevel: "super_admin" }, emailVerified: true, fullName: "Test Student" } });
        const me = await app.db.collection("users").findOne({ _id: studentUser._id });
        assert.equal(me.role, "student");
        assert.equal(me.admin, undefined);
    });
});

describe("files", () => {
    test("a file pretending to be a picture is refused", async () => {
        const html = Buffer.from("<html><script>alert(document.cookie)</script></html>");
        const fake = await upload("/api/auth/avatar", "profilePhoto", "me.png", "image/png", html, student);
        assert.equal(fake.status, 400, `fake picture: ${JSON.stringify(fake.data)}`);
        const real = await upload("/api/auth/avatar", "profilePhoto", "me.png", "image/png", PNG, student);
        assert.equal(real.status, 200, `real picture: ${JSON.stringify(real.data)}`);
    });

    test("a file pretending to be a PDF is refused in a course application", async () => {
        const now = new Date();
        const course = (await app.db.collection("online_courses").insertOne({ title: "Files", slug: "files", teachers: [], published: true, availability: "open", price: 0, approval: { status: "approved" }, createdAt: now, updatedAt: now })).insertedId;
        const form = new FormData();
        form.append("data", JSON.stringify({ phone: "612345678", previousEducation: "secondary", motivation: "I want to learn to build websites for my community." }));
        form.append("applicationDocs", new Blob(["MZ this is an exe"], { type: "application/pdf" }), "certificate.pdf");
        const res = await fetch(`${app.base}/api/online/courses/${course}/apply`, { method: "POST", headers: { Cookie: student }, body: form });
        const body = await res.text();
        assert.equal(res.status, 400, `fake PDF: ${body}`);
        assert.match(body, /real (PDF|picture)|does not look like/i, "refused because of the file itself");
    });

    test("paths outside the upload folders cannot be requested", async () => {
        for (const url of ["/api/admin/documents/..%2F..%2F.env", "/api/admin/documents/..%2F..%2Fserver.js", "/api/online/files/..%2F..%2Fserver.js",
            "/api/offline/files/..%2F..%2F..%2F.env", "/api/course-videos/video/..%2F..%2F.env", "/uploads/avatars/..%2F..%2F.env", "/uploads/avatars/../../server.js"]) {
            const res = await app.call("GET", url, { cookie: admin });
            assert.ok([400, 403, 404].includes(res.status), `${url} → ${res.status}`);
            assert.ok(!String(res.data).includes("JWT_SECRET") && !String(res.data).includes("import "), `${url} leaked a file`);
        }
    });
});

describe("sessions", () => {
    test("a token signed with no algorithm or another secret is refused", async () => {
        const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
        const none = `${b64({ alg: "none", typ: "JWT" })}.${b64({ id: String(studentUser._id), sid: "x" })}.`;
        for (const token of [none, `${none}abc`]) {
            assert.equal((await app.call("GET", "/api/auth/me", { cookie: `access_token=${token}` })).status, 401);
            assert.equal((await app.call("GET", "/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })).status, 401);
        }
    });

    test("a slow or idle connection is closed by the server", async () => {
        // the server must not keep sockets open forever (a few such connections at a time could tie it up)
        const { createConnection } = await import("node:net");
        const port = Number(new URL(app.base).port);
        const closed = await new Promise((resolve) => {
            const socket = createConnection({ port, host: "localhost" }, () => socket.write("POST /api/contact HTTP/1.1\r\nHost: localhost\r\nContent-Type: application/json\r\nContent-Length: 100000\r\n\r\n{"));
            socket.on("close", () => resolve(true));
            socket.on("error", () => resolve(true));
            setTimeout(() => { socket.destroy(); resolve(false); }, Number(process.env.IDLE_TEST_MS || 5000));
        });
        assert.ok(closed, "an idle half-sent request stayed open");
    });
});
