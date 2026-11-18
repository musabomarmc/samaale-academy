// Deleting an account removes the person but keeps the academy's books (paid plans) and class records
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app;
before(async () => { app = await startApp("account-deletion"); });
after(async () => { await app?.stop(); });

test("a deleted student is anonymised, their paid plan stays in the books, and they can sign up again", async () => {
    const student = await app.createUser({ role: "student", phone: "+252611234567", city: "Mogadishu" });
    const cookie = await app.signIn(student.email);
    const paid = await app.db.collection("subscriptions").insertOne({ user: student._id, plan: "monthly", amount: 10, status: "active", createdAt: new Date(), updatedAt: new Date() });
    await app.db.collection("subscriptions").insertOne({ user: student._id, plan: "monthly", amount: 10, status: "pending", createdAt: new Date(), updatedAt: new Date() });
    await app.db.collection("notifications").insertOne({ user: student._id, title: "Hi", createdAt: new Date() });

    // the password is required
    assert.equal((await app.call("DELETE", `/api/auth/delete_account/${student._id}`, { cookie, body: { password: "wrong-password" } })).status, 400);
    const res = await app.call("DELETE", `/api/auth/delete_account/${student._id}`, { cookie, body: { password: "Testpass123" } });
    assert.equal(res.status, 200, JSON.stringify(res.data));

    const record = await app.db.collection("users").findOne({ _id: student._id });
    assert.equal(record.status, "deleted");
    assert.equal(record.fullName, "Deleted user");
    assert.notEqual(record.email, student.email);
    assert.equal(record.phone, undefined);
    assert.equal(record.city, undefined);
    // the paid plan stays (Finance), the unpaid request and private data go
    assert.ok(await app.db.collection("subscriptions").findOne({ _id: paid.insertedId }));
    assert.equal(await app.db.collection("subscriptions").countDocuments({ user: student._id }), 1);
    assert.equal(await app.db.collection("notifications").countDocuments({ user: student._id }), 0);
    // signed out everywhere, and the old email/password no longer sign in
    assert.equal((await app.call("GET", "/api/auth/me", { cookie })).status, 401);
    assert.equal((await app.call("POST", "/api/auth/sign_in", { body: { identifier: student.email, password: "Testpass123" } })).status, 401);
    // the email is free again
    assert.equal(await app.db.collection("users").countDocuments({ email: student.email }), 0);
});
