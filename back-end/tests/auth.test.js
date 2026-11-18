// Sign-in, sign-out, sessions, password change and the forgot / reset password flow
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import { startApp, PASSWORD } from "./helpers.js";

let app;
before(async () => { app = await startApp("auth"); });
after(async () => { await app?.stop(); });

const signInRes = (identifier, password, extra = {}) => app.call("POST", "/api/auth/sign_in", { body: { identifier, password, ...extra } });

describe("sign-in", () => {
    test("wrong password and unknown email get the same generic answer", async () => {
        const user = await app.createUser();
        const wrong = await signInRes(user.email, "Wrongpass99");
        const unknown = await signInRes("nobody@test.local", "Wrongpass99");
        assert.equal(wrong.status, 401);
        assert.equal(wrong.data.message, "Invalid email or password");
        assert.deepEqual(unknown.data, wrong.data);
    });

    test("correct password: httpOnly cookie, no token or hash in the body", async () => {
        const user = await app.createUser();
        const res = await signInRes(user.email, PASSWORD);
        assert.equal(res.status, 200);
        assert.equal(res.data.token, undefined);
        assert.equal(res.data.data.password, undefined);
        assert.match(res.setCookie, /HttpOnly/i);
        assert.match(res.setCookie, /SameSite=Lax/i);
        const me = await app.call("GET", "/api/auth/me", { cookie: res.cookie });
        assert.equal(me.status, 200);
        assert.equal(me.data.data.email, user.email);
    });

    test("username works and is case-insensitive", async () => {
        const user = await app.createUser({ username: "learner.one" });
        assert.equal((await signInRes("LEARNER.ONE", PASSWORD)).status, 200);
        assert.ok(user);
    });

    test("operator injection in the identifier is not a query", async () => {
        const res = await app.call("POST", "/api/auth/sign_in", { body: { identifier: { $ne: null }, password: { $ne: null } } });
        assert.equal(res.status, 400);
    });

    test("suspended accounts cannot sign in, but only learn that with the right password", async () => {
        const user = await app.createUser({ status: "suspended" });
        assert.equal((await signInRes(user.email, "Wrongpass99")).data.message, "Invalid email or password");
        const right = await signInRes(user.email, PASSWORD);
        assert.equal(right.status, 403);
        assert.equal(right.data.code, "SUSPENDED");
    });

    test("10 wrong passwords lock the account name for every address", async () => {
        const user = await app.createUser();
        for (let i = 0; i < 10; i++) await signInRes(user.email, "Wrongpass99");
        const locked = await signInRes(user.email, PASSWORD);
        assert.equal(locked.status, 429);
        // unknown names lock the same way (nothing revealed)
        for (let i = 0; i < 10; i++) await signInRes("ghost@test.local", "Wrongpass99");
        assert.equal((await signInRes("ghost@test.local", "Wrongpass99")).status, 429);
    });

    test("admins need the emailed second step", async () => {
        const admin = await app.createUser({ role: "admin", accessLevel: "super_admin" });
        const first = await signInRes(admin.email, PASSWORD);
        assert.equal(first.data.twoFactorRequired, true);
        assert.equal(first.setCookie, "");
        // the right password twice within a minute still works (the code already sent is reused)
        assert.equal((await signInRes(admin.email, PASSWORD)).data.twoFactorRequired, true);
        const cookie = await app.signInAdmin(admin.email);
        assert.equal((await app.call("GET", "/api/auth/me", { cookie })).status, 200);
    });
});

describe("sessions", () => {
    test("sign-out ends the session on the server and clears the cookie", async () => {
        const user = await app.createUser();
        const cookie = await app.signIn(user.email);
        const out = await app.call("POST", "/api/auth/sign_out", { cookie });
        assert.match(out.setCookie, /access_token=;/);
        const me = await app.call("GET", "/api/auth/me", { cookie });
        assert.equal(me.status, 401);
        assert.equal(me.data.code, "SESSION_REVOKED");
    });

    test("protected routes refuse requests without a session", async () => {
        assert.equal((await app.call("GET", "/api/auth/me")).status, 401);
        assert.equal((await app.call("GET", "/api/progress")).status, 401);
        assert.equal((await app.call("GET", "/api/admin/stats")).status, 401);
    });

    test("a forged token is refused", async () => {
        const fake = "access_token=eyJhbGciOiJub25lIn0.eyJpZCI6IjEiLCJzaWQiOiIxIn0.";
        assert.equal((await app.call("GET", "/api/auth/me", { cookie: fake })).status, 401);
    });

    test("changing the password signs out the other devices", async () => {
        const user = await app.createUser();
        const phone = await app.signIn(user.email);
        const laptop = await app.signIn(user.email);
        const res = await app.call("PATCH", "/api/auth/password", { cookie: laptop, body: { currentPassword: PASSWORD, newPassword: "Another456" } });
        assert.equal(res.status, 200);
        assert.equal((await app.call("GET", "/api/auth/me", { cookie: phone })).status, 401);
        assert.equal((await app.call("GET", "/api/auth/me", { cookie: laptop })).status, 200);
    });

    test("the password rule is the same everywhere", async () => {
        const user = await app.createUser();
        const cookie = await app.signIn(user.email);
        for (const weak of ["short1", "abcdefghij", "password123"]) {
            const res = await app.call("PATCH", "/api/auth/password", { cookie, body: { currentPassword: PASSWORD, newPassword: weak } });
            assert.equal(res.status, 400, weak);
        }
    });

    test("users can only change their own account", async () => {
        const a = await app.createUser();
        const b = await app.createUser();
        const cookie = await app.signIn(a.email);
        const res = await app.call("PATCH", `/api/auth/update_account/${b._id}`, { cookie, body: { fullName: "Hacked Name" } });
        assert.equal(res.status, 403);
    });
});

describe("forgot / reset password", () => {
    const linkFor = async (email) => {
        await new Promise((r) => setTimeout(r, 400));
        const links = [...app.output().matchAll(new RegExp(`reset link for ${email.replace(".", "\\.")}: \\S+token=([A-Za-z0-9_-]+)`, "g"))];
        return links.at(-1)?.[1];
    };

    test("same answer whether or not the email exists", async () => {
        const user = await app.createUser();
        const known = await app.call("POST", "/api/auth/forgot-password", { body: { email: user.email } });
        const unknown = await app.call("POST", "/api/auth/forgot-password", { body: { email: "nobody@test.local" } });
        assert.equal(known.status, 200);
        assert.deepEqual(known.data, unknown.data);
    });

    test("full flow: hashed single-use token, 30 minutes, every device signed out", async () => {
        const user = await app.createUser();
        const session = await app.signIn(user.email);
        await app.call("POST", "/api/auth/forgot-password", { body: { email: user.email } });
        const token = await linkFor(user.email);
        assert.ok(token, "a reset link was created");

        const stored = await app.db.collection("password_resets").findOne({ user: user._id });
        assert.notEqual(stored.tokenHash, token);
        assert.equal(Math.round((stored.expiresAt - stored.createdAt) / 60000), 30);

        assert.equal((await app.call("POST", "/api/auth/reset-password/check", { body: { token } })).status, 200);
        assert.equal((await app.call("POST", "/api/auth/reset-password", { body: { token, password: "weak" } })).status, 400);
        assert.equal((await app.call("POST", "/api/auth/reset-password", { body: { token, password: "Newpass456", confirmPassword: "Different1" } })).status, 400);

        const reset = await app.call("POST", "/api/auth/reset-password", { body: { token, password: "Newpass456", confirmPassword: "Newpass456" } });
        assert.equal(reset.status, 200);
        const again = await app.call("POST", "/api/auth/reset-password", { body: { token, password: "Other789xyz" } });
        assert.equal(again.data.code, "RESET_LINK_INVALID");

        const old = await app.call("GET", "/api/auth/me", { cookie: session });
        assert.equal(old.status, 401);
        assert.equal(old.data.reason, "password_changed");
        assert.equal((await signInRes(user.email, PASSWORD)).status, 401);
        assert.equal((await signInRes(user.email, "Newpass456")).status, 200);
    });

    test("a second request within a minute does not create another link", async () => {
        const user = await app.createUser();
        await app.call("POST", "/api/auth/forgot-password", { body: { email: user.email } });
        await app.call("POST", "/api/auth/forgot-password", { body: { email: user.email } });
        await new Promise((r) => setTimeout(r, 400));
        assert.equal(await app.db.collection("password_resets").countDocuments({ user: user._id }), 1);
    });

    test("made-up tokens are refused", async () => {
        const res = await app.call("POST", "/api/auth/reset-password/check", { body: { token: "x".repeat(43) } });
        assert.equal(res.data.code, "RESET_LINK_INVALID");
    });
});
