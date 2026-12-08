// Open pages update by themselves: GET /api/updates answers differently after an admin's decision or a new request
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp, PASSWORD } from "./helpers.js";

let app, student, studentCookie, otherCookie, adminCookie;
const version = async (cookie) => (await app.call("GET", "/api/updates", { cookie })).data.version;
// the counter goes up just after the answer (and the notification) is sent: wait a moment for it
const changes = async (cookie, from) => {
    for (let i = 0; i < 20; i++) {
        if (await version(cookie) !== from) return true;
        await new Promise((r) => setTimeout(r, 50));
    }
    return false;
};

before(async () => {
    app = await startApp("liveupdates");
    student = await app.createUser({ role: "student" });
    const other = await app.createUser({ role: "student" });
    const admin = await app.createUser({ role: "admin", accessLevel: "super_admin" });
    studentCookie = await app.signIn(student.email);
    otherCookie = await app.signIn(other.email);
    adminCookie = await app.signInAdmin(admin.email);
});
after(() => app.stop());

test("only signed-in people may ask, and the answer stays the same while nothing changes", async () => {
    assert.equal((await app.call("GET", "/api/updates")).status, 401);
    await new Promise((r) => setTimeout(r, 300));
    assert.equal(await version(studentCookie), await version(studentCookie));
});

for (const decision of ["approve", "reject"]) {
    test(`a plan payment: admins see it arrive, the student sees "${decision}", other students are left alone`, async () => {
        const [adminBefore, otherBefore] = [await version(adminCookie), await version(otherCookie)];
        const sent = await app.call("POST", "/api/subscription/request", {
            cookie: studentCookie,
            body: { plan: "weekly", method: "evc", phone: "612345678", amountPaid: 50, paidAt: new Date(Date.now() - (decision === "approve" ? 60000 : 120000)).toISOString() }
        });
        assert.equal(sent.status, 201, JSON.stringify(sent.data));
        assert.ok(await changes(adminCookie, adminBefore));
        await new Promise((r) => setTimeout(r, 300));

        const waiting = await version(studentCookie);
        const review = await app.call("PATCH", `/api/admin/payments/${sent.data.data._id}`, { cookie: adminCookie, body: { decision, note: "Checked", amountReceived: 50 } });
        assert.equal(review.status, 200, JSON.stringify(review.data));
        assert.ok(await changes(studentCookie, waiting));
        assert.equal(await version(otherCookie), otherBefore);
    });
}

test("someone waiting for their account to be approved can follow the decision, and nothing else", async () => {
    for (const [decision, approval] of [["approve", "active"], ["reject", "rejected"]]) {
        const person = await app.createUser({ role: "teacher", status: "pending" });
        assert.equal((await app.call("POST", "/api/auth/sign_in", { body: { identifier: person.email, password: "Wrongpass1" } })).data.approvalToken, undefined);
        const signIn = await app.call("POST", "/api/auth/sign_in", { body: { identifier: person.email, password: PASSWORD } });
        assert.equal(signIn.data.code, "PENDING_APPROVAL");
        const token = signIn.data.approvalToken;
        const ask = async () => (await app.call("POST", "/api/auth/approval-status", { body: { token } })).data;
        assert.deepEqual(await ask(), { success: true, approval: "pending" });
        // the token does not sign anyone in
        assert.equal((await app.call("GET", "/api/auth/me", { cookie: `access_token=${token}` })).status, 401);

        const review = await app.call("PATCH", `/api/admin/users/${person._id}/review`, { cookie: adminCookie, body: { decision } });
        assert.equal(review.status, 200, JSON.stringify(review.data));
        assert.deepEqual(await ask(), { success: true, approval });
    }
    const session = studentCookie.split("=")[1];
    assert.equal((await app.call("POST", "/api/auth/approval-status", { body: { token: session } })).status, 400);
    assert.equal((await app.call("POST", "/api/auth/approval-status", { body: {} })).status, 400);
});
