// Trials, plan requests paid by mobile money, admin confirmation and access to lessons
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";
import mongoose from "mongoose";
const { ObjectId } = mongoose.Types;

let app, admin;
before(async () => {
    // a published self-paced course (courses are created in Offline → Courses)
    app = await startApp("payments", {}, (db) => db.collection("offline_courses").insertOne({
        slug: "test-course", title: "Test Course", status: "published", price: 5, createdBy: new ObjectId(),
        sections: [{ id: "s1", title: "Start", lessons: [{ id: "l1", title: "Hello" }] }]
    }));
    const account = await app.createUser({ role: "admin", accessLevel: "elevated" });
    admin = await app.signInAdmin(account.email);
});
after(async () => { await app?.stop(); });

const payment = (extra = {}) => ({
    plan: "monthly", method: "evc", phone: "612345678", paidAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    amountPaid: 100, transactionId: `TX${Date.now()}${Math.floor(Math.random() * 1000)}`, ...extra
});

test("public plan list", async () => {
    const res = await app.call("GET", "/api/public/plans");
    assert.equal(res.status, 200);
    assert.ok(JSON.stringify(res.data).includes("monthly"));
});

test("a free trial starts once per account", async () => {
    const student = await app.createUser();
    const cookie = await app.signIn(student.email);
    const first = await app.call("POST", "/api/subscription/trial", { cookie, body: { course: "test-course" } });
    assert.equal(first.status, 201, JSON.stringify(first.data));
    const second = await app.call("POST", "/api/subscription/trial", { cookie, body: { course: "test-course" } });
    assert.equal(second.status, 400);
});

test("plan request → admin confirms → the plan is active", async () => {
    const student = await app.createUser();
    const cookie = await app.signIn(student.email);
    const request = await app.call("POST", "/api/subscription/request", { cookie, body: payment() });
    assert.equal(request.status, 201, JSON.stringify(request.data));

    const sub = await app.db.collection("subscriptions").findOne({ user: student._id, status: "pending" });
    assert.ok(sub);
    const review = await app.call("PATCH", `/api/admin/payments/${sub._id}`, { cookie: admin, body: { decision: "approve" } });
    assert.equal(review.status, 200, JSON.stringify(review.data));
    const active = await app.db.collection("subscriptions").findOne({ _id: sub._id });
    assert.equal(active.status, "active");
});

test("payment claims are validated", async () => {
    const student = await app.createUser();
    const cookie = await app.signIn(student.email);
    const tooLittle = await app.call("POST", "/api/subscription/request", { cookie, body: payment({ amountPaid: 1 }) });
    assert.equal(tooLittle.status, 400);
    const future = await app.call("POST", "/api/subscription/request", { cookie, body: payment({ paidAt: new Date(Date.now() + 3600e3).toISOString() }) });
    assert.equal(future.status, 400);
    const badMethod = await app.call("POST", "/api/subscription/request", { cookie, body: payment({ method: "cash" }) });
    assert.equal(badMethod.status, 400);
});

test("the same payment cannot be claimed twice", async () => {
    const claim = payment();
    const a = await app.createUser();
    const b = await app.createUser();
    const first = await app.call("POST", "/api/subscription/request", { cookie: await app.signIn(a.email), body: claim });
    assert.equal(first.status, 201);
    const second = await app.call("POST", "/api/subscription/request", { cookie: await app.signIn(b.email), body: claim });
    assert.equal(second.status, 409);
});

test("a student cannot cancel another student's request", async () => {
    const owner = await app.createUser();
    await app.call("POST", "/api/subscription/request", { cookie: await app.signIn(owner.email), body: payment() });
    const sub = await app.db.collection("subscriptions").findOne({ user: owner._id, status: "pending" });
    const other = await app.createUser();
    await app.call("DELETE", `/api/subscription/request/${sub._id}`, { cookie: await app.signIn(other.email) });
    assert.equal((await app.db.collection("subscriptions").findOne({ _id: sub._id })).status, "pending");
});

test("standard admins cannot confirm payments", async () => {
    const standard = await app.createUser({ role: "admin", accessLevel: "standard" });
    const cookie = await app.signInAdmin(standard.email);
    const res = await app.call("PATCH", "/api/admin/payments/000000000000000000000000", { cookie, body: { decision: "approve" } });
    assert.equal(res.status, 403);
});

test("only published courses exist: the removed built-in ids are refused", async () => {
    const student = await app.createUser();
    const res = await app.call("POST", "/api/subscription/trial", { cookie: await app.signIn(student.email), body: { course: "reactjs" } });
    assert.equal(res.status, 400);
});
