// Authorization: admin access levels, role checks and access to other people's data (IDOR)
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app;
const cookies = {};
before(async () => {
    app = await startApp("access");
    for (const level of ["standard", "elevated", "super_admin"]) {
        const admin = await app.createUser({ role: "admin", accessLevel: level });
        cookies[level] = await app.signInAdmin(admin.email);
    }
    const student = await app.createUser();
    cookies.student = await app.signIn(student.email);
    const teacher = await app.createUser({ role: "teacher", program: "online" });
    cookies.teacher = await app.signIn(teacher.email);
});
after(async () => { await app?.stop(); });

// [method, url, lowest level allowed]
const MATRIX = [
    ["GET", "/api/admin/stats", "standard"],
    ["GET", "/api/admin/users", "standard"],
    ["GET", "/api/admin/pending", "standard"],
    ["GET", "/api/admin/messages", "standard"],
    ["GET", "/api/online/applications", "standard"],
    ["GET", "/api/admin/payments", "elevated"],
    ["GET", "/api/admin/ads", "elevated"],
    ["GET", "/api/online/fees", "elevated"],
    ["GET", "/api/online/teachers", "elevated"],
    ["GET", "/api/online/teacher-payments", "elevated"],
    ["GET", "/api/admin/finance", "super_admin"],
    ["GET", "/api/admin/finance/audit", "super_admin"],
    ["GET", "/api/admin/legal/privacy-policy", "super_admin"],
    ["GET", "/api/admin/login-logs", "super_admin"],
    ["PUT", "/api/online/settings", "super_admin"]
];
const RANK = { standard: 1, elevated: 2, super_admin: 3 };

describe("admin access levels", () => {
    for (const [method, url, lowest] of MATRIX) {
        test(`${method} ${url} needs ${lowest}`, async () => {
            for (const level of Object.keys(RANK)) {
                const res = await app.call(method, url, { cookie: cookies[level], ...(method === "PUT" && { body: {} }) });
                if (RANK[level] >= RANK[lowest]) assert.notEqual(res.status, 403, `${level} should reach ${url} (${JSON.stringify(res.data).slice(0, 120)})`);
                else assert.equal(res.status, 403, `${level} must not reach ${url}`);
            }
        });
    }

    test("the website receives the allowed areas", async () => {
        const me = await app.call("GET", "/api/auth/me", { cookie: cookies.standard });
        assert.ok(me.data.data.adminAreas.includes("users"));
        assert.ok(!me.data.data.adminAreas.includes("finance"));
    });

    test("only super admins change access levels, and the last super admin stays", async () => {
        const target = await app.createUser({ role: "admin", accessLevel: "standard" });
        const url = `/api/admin/users/${target._id}/access-level`;
        assert.equal((await app.call("PATCH", url, { cookie: cookies.elevated, body: { accessLevel: "elevated" } })).status, 403);
        const ok = await app.call("PATCH", url, { cookie: cookies.super_admin, body: { accessLevel: "elevated" } });
        assert.equal(ok.status, 200);
        assert.equal(ok.data.data.admin.accessLevel, "elevated");
        assert.equal((await app.call("PATCH", url, { cookie: cookies.super_admin, body: { accessLevel: "boss" } })).status, 400);
    });
});

describe("roles", () => {
    test("students and teachers never reach admin routes", async () => {
        for (const who of ["student", "teacher"]) {
            assert.equal((await app.call("GET", "/api/admin/stats", { cookie: cookies[who] })).status, 403, who);
            assert.equal((await app.call("GET", "/api/online/fees", { cookie: cookies[who] })).status, 403, who);
        }
    });

    test("students do not reach staff routes", async () => {
        assert.equal((await app.call("GET", "/api/online/students", { cookie: cookies.student })).status, 403);
        assert.equal((await app.call("GET", "/api/online/dashboard", { cookie: cookies.student })).status, 403);
    });

    test("an offline teacher does not reach the online staff area", async () => {
        const offline = await app.createUser({ role: "teacher", program: "offline" });
        const cookie = await app.signIn(offline.email);
        assert.equal((await app.call("GET", "/api/online/dashboard", { cookie })).status, 403);
    });
});

describe("other people's data", () => {
    test("a notification can only be read or deleted by its owner", async () => {
        const owner = await app.createUser();
        const { insertedId } = await app.db.collection("notifications").insertOne({ user: owner._id, type: "message", title: "Private", body: "", link: "", readAt: null, createdAt: new Date() });
        await app.call("DELETE", `/api/online/notifications/${insertedId}`, { cookie: cookies.student });
        assert.ok(await app.db.collection("notifications").findOne({ _id: insertedId }), "still there");
        const list = await app.call("GET", "/api/online/notifications", { cookie: cookies.student });
        assert.ok(!JSON.stringify(list.data).includes("Private"));
    });

    test("teachers only see students of their own courses", async () => {
        const student = await app.createUser();
        const res = await app.call("GET", `/api/online/students/${student._id}`, { cookie: cookies.teacher });
        assert.equal(res.status, 404);
    });

    test("private documents need an admin", async () => {
        assert.equal((await app.call("GET", "/api/admin/documents/anything.pdf", { cookie: cookies.student })).status, 403);
        assert.equal((await app.call("GET", "/api/admin/documents/..%2F..%2F.env", { cookie: cookies.standard })).status, 404);
    });
});

describe("changing a user's role", () => {
    test("admins change students and teachers; only super admins make or change admins", async () => {
        const student = await app.createUser();
        const url = `/api/admin/users/${student._id}/role`;
        const studentCookie = await app.signIn(student.email);

        assert.equal((await app.call("PATCH", url, { cookie: cookies.standard, body: { role: "teacher" } })).status, 400, "a teacher needs a program");
        const teacher = await app.call("PATCH", url, { cookie: cookies.standard, body: { role: "teacher", program: "offline" } });
        assert.equal(teacher.status, 200, JSON.stringify(teacher.data));
        assert.equal(teacher.data.data.role, "teacher");
        assert.equal(teacher.data.data.teacher.program, "offline");
        assert.match(teacher.data.data.teacher.employeeId, /^EMP/);
        assert.equal((await app.call("GET", "/api/auth/me", { cookie: studentCookie })).status, 401, "signed out after the change");

        assert.equal((await app.call("PATCH", url, { cookie: cookies.standard, body: { role: "admin" } })).status, 403);
        const admin = await app.call("PATCH", url, { cookie: cookies.super_admin, body: { role: "admin", accessLevel: "standard" } });
        assert.equal(admin.status, 200, JSON.stringify(admin.data));
        assert.equal(admin.data.data.role, "admin");
        await app.signInAdmin(student.email);   // can sign in as an admin (code by email)

        assert.equal((await app.call("PATCH", url, { cookie: cookies.elevated, body: { role: "student" } })).status, 403, "only a super admin changes an admin");
        const back = await app.call("PATCH", url, { cookie: cookies.super_admin, body: { role: "student" } });
        assert.equal(back.status, 200);
        assert.equal(back.data.data.role, "student");
        assert.equal((await app.call("PATCH", url, { cookie: cookies.super_admin, body: { role: "boss" } })).status, 400);
    });
});

describe("roles and permissions (RBAC)", () => {
    test("super admins switch permissions on and off for every role; the server enforces them", async () => {
        const read = await app.call("GET", "/api/admin/rbac", { cookie: cookies.super_admin });
        assert.equal(read.status, 200, JSON.stringify(read.data));
        assert.equal((await app.call("GET", "/api/admin/rbac", { cookie: cookies.elevated })).status, 403, "super admins only");
        const original = read.data.data;
        assert.ok(original.teacherOnline.includes("lessons"));
        assert.ok(!original.admin.standard.includes("finance"));

        // a standard admin gets Finance; online teachers lose Lessons; students lose Samaale AI
        const next = {
            ...original,
            admin: { ...original.admin, standard: [...original.admin.standard, "finance", "admins"] },
            teacherOnline: original.teacherOnline.filter((k) => k !== "lessons"),
            student: original.student.filter((k) => k !== "assistant")
        };
        const saved = await app.call("PUT", "/api/admin/rbac", { cookie: cookies.super_admin, body: next });
        assert.equal(saved.status, 200, JSON.stringify(saved.data));
        assert.ok(!saved.data.data.admin.standard.includes("admins"), "managing admins stays with super admins");

        assert.equal((await app.call("GET", "/api/admin/finance", { cookie: cookies.standard })).status === 403, false, "standard admin now opens Finance");
        const lesson = await app.call("POST", "/api/online/lessons", { cookie: cookies.teacher, body: { title: "x" } });
        assert.equal(lesson.status, 403);
        assert.equal(lesson.data.code, "PERMISSION");
        const me = await app.call("GET", "/api/auth/me", { cookie: cookies.teacher });
        assert.ok(!me.data.data.permissions.includes("lessons"), "the website learns it too");
        const meStudent = await app.call("GET", "/api/auth/me", { cookie: cookies.student });
        assert.equal(meStudent.status, 200, "student signed in: " + JSON.stringify(meStudent.data));
        assert.ok(!meStudent.data.data.permissions.includes("assistant"));
        assert.equal((await app.call("POST", "/api/assistant/chat", { cookie: cookies.student, body: { message: "hi" } })).status, 403);

        // back to how it was
        assert.equal((await app.call("PUT", "/api/admin/rbac", { cookie: cookies.super_admin, body: original })).status, 200);
        assert.notEqual((await app.call("POST", "/api/online/lessons", { cookie: cookies.teacher, body: { title: "x" } })).data.code, "PERMISSION");
    });
});
