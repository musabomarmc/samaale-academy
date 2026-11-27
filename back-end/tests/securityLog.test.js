// The security log, "confirm it's you" before risky actions, new-device notices, optional 2-step sign-in,
// and signing an account out everywhere
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";
import { startApp, PASSWORD } from "./helpers.js";

let app, superAdmin, superCookie, standardCookie, student, studentCookie;
const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1";

const events = async (query = "") => (await app.call("GET", `/api/admin/security/events${query}`, { cookie: superCookie })).data.data;
// Log entries are written in the background (the response does not wait for them): look again for up to 3 seconds
const logged = async (query, found) => {
    for (let i = 0; i < 30; i++) {
        if ((await events(query)).some(found)) return true;
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return false;
};
// every device of this account looks like it signed in an hour ago (the password is no longer "recent")
const ageSessions = (userId) => app.db.collection("sessions").updateMany({ user: userId }, { $set: { reauthAt: new Date(Date.now() - 60 * 60 * 1000), createdAt: new Date(Date.now() - 60 * 60 * 1000) } });
const knownCode = (email) => app.db.collection("otps").updateOne({ email, purpose: "two_factor" }, { $set: { codeHash: crypto.createHash("sha256").update("123456").digest("hex"), attempts: 0 } });

before(async () => {
    app = await startApp("security-log");
    superAdmin = await app.createUser({ role: "admin", accessLevel: "super_admin" });
    superCookie = await app.signInAdmin(superAdmin.email);
    standardCookie = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "standard" })).email);
    student = await app.createUser({ role: "student" });
    studentCookie = await app.signIn(student.email);
});
after(async () => { await app?.stop(); });

test("sign-ins of every role are logged, failures and lockouts too; only super admins read the log", async () => {
    const victim = await app.createUser({ role: "student" });
    for (let i = 0; i < 10; i++) await app.call("POST", "/api/auth/sign_in", { body: { identifier: victim.email, password: "WrongPass123" } });
    assert.equal((await app.call("POST", "/api/auth/sign_in", { body: { identifier: victim.email, password: PASSWORD } })).status, 429, "locked");

    const query = `?q=${encodeURIComponent(victim.email)}`;
    assert.ok(await logged(query, (e) => e.type === "auth.sign_in" && e.result === "failure" && e.details?.reason === "bad_password"));
    assert.ok(await logged(query, (e) => e.type === "auth.locked"));
    const log = await events(query);
    assert.ok(await logged("?kind=auth&result=success", (e) => e.type === "auth.sign_in" && e.target?._id === String(student._id)));
    // no passwords in the log
    assert.ok(!JSON.stringify(log).includes("WrongPass123"));

    const overview = await app.call("GET", "/api/admin/security", { cookie: superCookie });
    assert.equal(overview.status, 200, JSON.stringify(overview.data));
    assert.ok(overview.data.data.counts.failed24 >= 10);
    assert.ok(overview.data.data.counts.locked7 >= 1);

    assert.equal((await app.call("GET", "/api/admin/security/events", { cookie: standardCookie })).status, 403);
    assert.equal((await app.call("GET", "/api/admin/security/events", { cookie: studentCookie })).status, 403);
    // there is no way to delete or change entries
    assert.equal((await app.call("DELETE", "/api/admin/security/events", { cookie: superCookie })).status, 404);
});

test("refused requests are logged as denied access", async () => {
    assert.equal((await app.call("GET", "/api/admin/users", { cookie: studentCookie })).status, 403);
    assert.ok(await logged("?kind=access", (e) => e.type === "access.denied" && e.path === "/api/admin/users"));
});

test("risky admin actions need the password again after a while, and are logged with their result", async () => {
    const target = await app.createUser({ role: "student" });
    await ageSessions(superAdmin._id);
    const blocked = await app.call("PATCH", `/api/admin/users/${target._id}/role`, { cookie: superCookie, body: { role: "teacher", program: "online" } });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.data.code, "REAUTH_REQUIRED");
    // exports too
    assert.equal((await app.call("GET", "/api/online/applications/export.csv", { cookie: superCookie })).data.code, "REAUTH_REQUIRED");

    assert.equal((await app.call("POST", "/api/auth/confirm-password", { cookie: superCookie, body: { password: "NotMyPassword1" } })).status, 400);
    assert.equal((await app.call("POST", "/api/auth/confirm-password", { cookie: superCookie, body: { password: PASSWORD } })).status, 200);

    const done = await app.call("PATCH", `/api/admin/users/${target._id}/role`, { cookie: superCookie, body: { role: "teacher", program: "online" } });
    assert.equal(done.status, 200, JSON.stringify(done.data));
    assert.equal((await app.call("GET", "/api/online/applications/export.csv", { cookie: superCookie })).status, 200);

    assert.ok(await logged("?kind=admin", (e) => e.type === "admin.user_role" && e.target?._id === String(target._id)));
    const log = await events("?kind=admin");
    const change = log.find((e) => e.type === "admin.user_role" && e.target?._id === String(target._id));
    assert.ok(change, "the role change is logged");
    assert.equal(change.result, "success");
    assert.equal(change.details.role, "teacher");
    assert.equal(change.actor._id, String(superAdmin._id));
    assert.ok(await logged("?kind=auth.reauth", (e) => e.result === "failure"), "the wrong password is logged");
    assert.ok(await logged("?kind=export.applications", () => true), "the export is logged");
});

test("a sign-in from a new device tells the owner", async () => {
    const owner = await app.createUser({ role: "student" });
    await app.signIn(owner.email);   // the first device: nothing to report
    const res = await app.call("POST", "/api/auth/sign_in", { body: { identifier: owner.email, password: PASSWORD }, headers: { "User-Agent": PHONE } });
    assert.equal(res.status, 200);
    assert.ok(await logged(`?kind=auth.new_device&user=${owner._id}`, (e) => e.device === "Safari on iPhone"));
    const notes = await app.db.collection("notifications").find({ user: owner._id }).toArray();
    assert.ok(notes.some((n) => n.title === "New sign-in to your account"));
});

test("students can switch on 2-step sign-in; it then needs the emailed code", async () => {
    const learner = await app.createUser({ role: "student" });
    const cookie = await app.signIn(learner.email);
    assert.equal((await app.call("PATCH", "/api/auth/two-factor", { cookie, body: { enabled: true, password: "WrongPass123" } })).status, 400);
    const on = await app.call("PATCH", "/api/auth/two-factor", { cookie, body: { enabled: true, password: PASSWORD } });
    assert.equal(on.status, 200, JSON.stringify(on.data));
    assert.equal(on.data.data.security.twoFactor, true);

    const first = await app.call("POST", "/api/auth/sign_in", { body: { identifier: learner.email, password: PASSWORD } });
    assert.equal(first.status, 200);
    assert.equal(first.data.twoFactorRequired, true);
    assert.equal(first.cookie, "", "no session before the code");
    await knownCode(learner.email);
    assert.equal((await app.call("POST", "/api/auth/two-factor/verify", { body: { twoFactorToken: first.data.twoFactorToken, code: "000000" } })).status, 401);
    const second = await app.call("POST", "/api/auth/two-factor/verify", { body: { twoFactorToken: first.data.twoFactorToken, code: "123456" } });
    assert.equal(second.status, 200, JSON.stringify(second.data));
    // signing in with only an emailed code is not enough for an account with 2-step sign-in
    assert.equal((await app.call("POST", "/api/auth/sign_in", { body: { identifier: learner.email, otp: "123456" } })).status, 401);
    // admins cannot switch it off
    assert.equal((await app.call("PATCH", "/api/auth/two-factor", { cookie: superCookie, body: { enabled: false, password: PASSWORD } })).status, 400);
});

test("admins sign an account out on every device", async () => {
    const holder = await app.createUser({ role: "student" });
    const cookie = await app.signIn(holder.email);
    assert.equal((await app.call("GET", "/api/auth/me", { cookie })).status, 200);
    await app.call("POST", "/api/auth/confirm-password", { cookie: superCookie, body: { password: PASSWORD } });
    const listed = await app.call("GET", `/api/admin/users/${holder._id}/sessions`, { cookie: superCookie });
    assert.equal(listed.data.data.length, 1);
    const out = await app.call("POST", `/api/admin/users/${holder._id}/sessions/revoke`, { cookie: superCookie });
    assert.equal(out.status, 200, JSON.stringify(out.data));
    assert.equal(out.data.count, 1);
    assert.equal((await app.call("GET", "/api/auth/me", { cookie })).status, 401);
    // a standard admin cannot sign out an admin
    await app.call("POST", "/api/auth/confirm-password", { cookie: standardCookie, body: { password: PASSWORD } });
    assert.equal((await app.call("POST", `/api/admin/users/${superAdmin._id}/sessions/revoke`, { cookie: standardCookie })).status, 403);
});
