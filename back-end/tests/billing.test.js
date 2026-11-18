// Discount codes, refunds and card payments (against a simulated WaafiPay that answers like the real API)
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import http from "http";
import mongoose from "mongoose";
import { startApp } from "./helpers.js";

// ---------- simulated WaafiPay (HPP_PURCHASE / HPP_GETTRANINFO) ----------
const waafi = { orders: new Map(), payLess: 0, requests: [] };
const mock = http.createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d)).on("end", () => {
        const msg = JSON.parse(body);
        waafi.requests.push(msg);
        const p = msg.serviceParams;
        const ok = (params) => res.end(JSON.stringify({ responseCode: "2001", responseMsg: "RCS_SUCCESS", params }));
        if (!p.merchantUid || !p.storeId || !p.hppKey) return res.end(JSON.stringify({ responseCode: "5310", responseMsg: "Invalid credentials" }));
        if (msg.serviceName === "HPP_PURCHASE") {
            const { referenceId, amount } = p.transactionInfo;
            waafi.orders.set(referenceId, { amount, approved: false });
            return ok({ hppUrl: `https://hpp.waafi.test/pay/${referenceId}`, orderId: `O-${referenceId}` });
        }
        if (msg.serviceName === "HPP_GETTRANINFO") {
            const order = waafi.orders.get(p.referenceId);
            if (!order) return res.end(JSON.stringify({ responseCode: "5206", responseMsg: "Transaction not found" }));
            return ok({ status: order.approved ? "Approved" : "Pending", tranAmount: String(order.amount - waafi.payLess), currency: "USD", transactionId: `T${Date.now()}` });
        }
        res.end(JSON.stringify({ responseCode: "5000", responseMsg: "Unknown service" }));
    });
});

let app, admins = {};
const paid = (amount, extra = {}) => ({ method: "evc", phone: `61${Math.floor(1000000 + Math.random() * 8999999)}`, paidAt: new Date(Date.now() - 5 * 60000).toISOString(), amountPaid: amount, ...extra });

before(async () => {
    await new Promise((r) => mock.listen(0, "127.0.0.1", r));
    app = await startApp("billing", {
        WAAFIPAY_MERCHANT_UID: "M0000001", WAAFIPAY_STORE_ID: "1000001", WAAFIPAY_HPP_KEY: "HPP-TEST",
        WAAFIPAY_ENDPOINT: `http://127.0.0.1:${mock.address().port}/asm`
    }, (db) => db.collection("offline_courses").insertOne({
        slug: "paid-course", title: "Paid Course", status: "published", price: 8, createdBy: new mongoose.Types.ObjectId(),
        sections: [{ id: "s1", title: "S", lessons: [{ id: "l1", title: "L" }] }]
    }));
    for (const level of ["standard", "elevated", "super_admin"]) {
        const a = await app.createUser({ role: "admin", accessLevel: level });
        admins[level] = await app.signInAdmin(a.email);
    }
});
after(async () => { await app?.stop(); mock.close(); });

const monthlyPrice = async () => (await app.call("GET", "/api/public/plans")).data.data.plans.find((p) => p.id === "monthly").price;
const newCode = (body) => app.call("POST", "/api/admin/discounts", { cookie: admins.elevated, body });
const student = async () => { const u = await app.createUser(); return { user: u, cookie: await app.signIn(u.email) }; };

describe("discount codes", () => {
    test("only elevated admins (and above) manage codes, and the rules are checked", async () => {
        assert.equal((await app.call("POST", "/api/admin/discounts", { cookie: admins.standard, body: { code: "NOPE10", percentOff: 10 } })).status, 403);
        assert.equal((await newCode({ code: "BOTH", percentOff: 10, amountOff: 2 })).status, 400);
        assert.equal((await newCode({ code: "x", percentOff: 10 })).status, 400);
        assert.equal((await newCode({ code: "HALF50", percentOff: 50, appliesTo: "plans", description: "Half price" })).status, 201);
        assert.equal((await newCode({ code: "half50", percentOff: 20 })).status, 409);
    });

    test("preview and payment use the same server price", async () => {
        const price = await monthlyPrice();
        const { cookie, user } = await student();
        const preview = await app.call("POST", "/api/discounts/check", { cookie, body: { code: "half50", plan: "monthly" } });
        assert.equal(preview.status, 200);
        assert.equal(preview.data.data.price, Math.round(price * 50) / 100);
        // paying the list price minus the discount is enough; less is refused
        const tooLittle = await app.call("POST", "/api/subscription/request", { cookie, body: { plan: "monthly", discountCode: "HALF50", ...paid(preview.data.data.price - 1) } });
        assert.equal(tooLittle.status, 400);
        const ok = await app.call("POST", "/api/subscription/request", { cookie, body: { plan: "monthly", discountCode: "HALF50", ...paid(preview.data.data.price) } });
        assert.equal(ok.status, 201, JSON.stringify(ok.data));
        const sub = await app.db.collection("subscriptions").findOne({ user: user._id, status: "pending" });
        assert.equal(sub.amount, preview.data.data.price);
        assert.equal(sub.discount.code, "HALF50");
        assert.equal(sub.discount.originalPrice, price);
    });

    test("limits: one use per learner, maximum uses, dates, scope", async () => {
        await newCode({ code: "ONCE", amountOff: 1, maxUses: 1 });
        await newCode({ code: "OLD", percentOff: 10, expiresAt: new Date(Date.now() - 86400000).toISOString() });
        await newCode({ code: "LATER", percentOff: 10, startsAt: new Date(Date.now() + 86400000).toISOString() });
        await newCode({ code: "COURSEONLY", percentOff: 10, appliesTo: "courses" });
        const price = await monthlyPrice();
        const a = await student();
        const b = await student();
        assert.equal((await app.call("POST", "/api/subscription/request", { cookie: a.cookie, body: { plan: "monthly", discountCode: "ONCE", ...paid(price - 1) } })).status, 201);
        const usedUp = await app.call("POST", "/api/discounts/check", { cookie: b.cookie, body: { code: "ONCE", plan: "monthly" } });
        assert.match(usedUp.data.message, /used up/);
        for (const [code, re] of [["OLD", /expired/], ["LATER", /not active yet/], ["COURSEONLY", /single courses/], ["MISSING", /not valid/]]) {
            const res = await app.call("POST", "/api/discounts/check", { cookie: b.cookie, body: { code, plan: "monthly" } });
            assert.equal(res.status, 400, code);
            assert.match(res.data.message, re, code);
        }
    });

    test("a rejected payment gives its use back", async () => {
        await newCode({ code: "RETRY", amountOff: 1, maxUses: 1 });
        const price = await monthlyPrice();
        const a = await student();
        await app.call("POST", "/api/subscription/request", { cookie: a.cookie, body: { plan: "monthly", discountCode: "RETRY", ...paid(price - 1) } });
        const sub = await app.db.collection("subscriptions").findOne({ user: a.user._id, status: "pending" });
        assert.equal((await app.call("PATCH", `/api/admin/payments/${sub._id}`, { cookie: admins.elevated, body: { decision: "reject" } })).status, 200);
        const b = await student();
        assert.equal((await app.call("POST", "/api/discounts/check", { cookie: b.cookie, body: { code: "RETRY", plan: "monthly" } })).status, 200);
    });

    test("a 100 % code gives the plan at once, with no payment", async () => {
        await newCode({ code: "FREEMONTH", percentOff: 100, appliesTo: "plans", items: ["monthly"] });
        const { cookie, user } = await student();
        const res = await app.call("POST", "/api/subscription/request", { cookie, body: { plan: "monthly", discountCode: "FREEMONTH" } });
        assert.equal(res.status, 201, JSON.stringify(res.data));
        const sub = await app.db.collection("subscriptions").findOne({ user: user._id });
        assert.equal(sub.status, "active");
        assert.equal(sub.amount, 0);
        const weekly = await app.call("POST", "/api/discounts/check", { cookie, body: { code: "FREEMONTH", plan: "weekly" } });
        assert.match(weekly.data.message, /does not apply to this plan/);
    });

    test("single courses: an amount off, and a code that makes the course free", async () => {
        await newCode({ code: "COURSE3", amountOff: 3, appliesTo: "courses" });
        await newCode({ code: "COURSEFREE", amountOff: 50, appliesTo: "courses" });
        const a = await student();
        const res = await app.call("POST", "/api/purchases/request", { cookie: a.cookie, body: { course: "paid-course", discountCode: "COURSE3", ...paid(5) } });
        assert.equal(res.status, 201, JSON.stringify(res.data));
        assert.equal((await app.db.collection("course_purchases").findOne({ user: a.user._id })).price, 5);
        const b = await student();
        const free = await app.call("POST", "/api/purchases/request", { cookie: b.cookie, body: { course: "paid-course", discountCode: "COURSEFREE" } });
        assert.equal(free.status, 201);
        assert.equal((await app.db.collection("course_purchases").findOne({ user: b.user._id })).status, "active");
    });

    test("a used code is switched off instead of deleted; an unused one is deleted", async () => {
        const list = (await app.call("GET", "/api/admin/discounts", { cookie: admins.elevated })).data.data;
        const used = list.find((c) => c.code === "HALF50");
        const unused = list.find((c) => c.code === "LATER");
        assert.ok(used.uses >= 1);
        assert.match((await app.call("DELETE", `/api/admin/discounts/${used._id}`, { cookie: admins.elevated })).data.message, /switched off/);
        assert.equal((await app.call("DELETE", `/api/admin/discounts/${unused._id}`, { cookie: admins.elevated })).data.message, "Code deleted");
    });
});

describe("card payments (simulated WaafiPay)", () => {
    test("card payment with a discount: WaafiPay is asked for the discounted amount, approval activates the plan", async () => {
        await newCode({ code: "CARD2", amountOff: 2 });
        const price = await monthlyPrice();
        const { cookie, user } = await student();
        const start = await app.call("POST", "/api/subscription/card", { cookie, body: { plan: "monthly", discountCode: "CARD2" } });
        assert.equal(start.status, 200, JSON.stringify(start.data));
        assert.match(start.data.data.hppUrl, /^https:\/\/hpp\.waafi\.test\/pay\//);
        const ref = start.data.data.ref;
        assert.equal(waafi.orders.get(ref).amount, price - 2);
        const purchaseCall = waafi.requests.find((r) => r.serviceName === "HPP_PURCHASE" && r.serviceParams.transactionInfo.referenceId === ref);
        assert.match(purchaseCall.serviceParams.hppSuccessCallbackUrl, /\/checkout\/card-return\?ref=/);

        // not paid yet → not active
        const pending = await app.call("POST", "/api/subscription/card/verify", { cookie, body: { ref } });
        assert.notEqual(pending.data.state, "approved");
        // WaafiPay approves → active (the server asks WaafiPay; the browser's word is not trusted)
        waafi.orders.get(ref).approved = true;
        const done = await app.call("POST", "/api/subscription/card/verify", { cookie, body: { ref, result: "success" } });
        assert.equal(done.data.state, "approved", JSON.stringify(done.data));
        const sub = await app.db.collection("subscriptions").findOne({ user: user._id });
        assert.equal(sub.status, "active");
        assert.equal(sub.discount.code, "CARD2");
    });

    test("a payment for less than the price is not accepted", async () => {
        const { cookie, user } = await student();
        const start = await app.call("POST", "/api/subscription/card", { cookie, body: { plan: "monthly" } });
        const ref = start.data.data.ref;
        waafi.orders.get(ref).approved = true;
        waafi.payLess = 1;
        try {
            await app.call("POST", "/api/subscription/card/verify", { cookie, body: { ref } });
        } finally {
            waafi.payLess = 0;
        }
        assert.notEqual((await app.db.collection("subscriptions").findOne({ user: user._id })).status, "active");
    });

    test("single course by card", async () => {
        const { cookie, user } = await student();
        const start = await app.call("POST", "/api/purchases/card", { cookie, body: { course: "paid-course" } });
        assert.equal(start.status, 200, JSON.stringify(start.data));
        waafi.orders.get(start.data.data.ref).approved = true;
        await app.call("POST", "/api/purchases/card/verify", { cookie, body: { ref: start.data.data.ref } });
        assert.equal((await app.db.collection("course_purchases").findOne({ user: user._id })).status, "active");
    });
});

describe("refunds", () => {
    test("super admins refund a confirmed payment: access ends, the learner is told, finance shows it", async () => {
        const price = await monthlyPrice();
        const { cookie, user } = await student();
        await app.call("POST", "/api/subscription/request", { cookie, body: { plan: "monthly", ...paid(price) } });
        const sub = await app.db.collection("subscriptions").findOne({ user: user._id, status: "pending" });
        await app.call("PATCH", `/api/admin/payments/${sub._id}`, { cookie: admins.elevated, body: { decision: "approve" } });

        const url = `/api/admin/payments/${sub._id}/refund`;
        assert.equal((await app.call("PATCH", url, { cookie: admins.elevated, body: { amount: price, reason: "Changed mind", method: "evc" } })).status, 403);
        assert.equal((await app.call("PATCH", url, { cookie: admins.super_admin, body: { amount: price + 1, reason: "Too much", method: "evc" } })).status, 400);
        assert.equal((await app.call("PATCH", url, { cookie: admins.super_admin, body: { amount: price, reason: "", method: "evc" } })).status, 400);
        const done = await app.call("PATCH", url, { cookie: admins.super_admin, body: { amount: price, reason: "Could not attend", method: "evc" } });
        assert.equal(done.status, 200, JSON.stringify(done.data));

        const after = await app.db.collection("subscriptions").findOne({ _id: sub._id });
        assert.equal(after.status, "refunded");
        assert.ok(after.expiresAt <= new Date());
        assert.equal(after.refund.amount, price);
        // the notification is saved in the background just after the answer: wait for it (up to 2 s)
        let notice = null;
        for (let i = 0; i < 20 && !notice; i++) {
            notice = await app.db.collection("notifications").findOne({ user: user._id, title: `Refund of $${price}` });
            if (!notice) await new Promise((r) => setTimeout(r, 100));
        }
        assert.ok(notice, "the learner was told about the refund");
        // a second refund of the same payment is refused
        assert.equal((await app.call("PATCH", url, { cookie: admins.super_admin, body: { amount: 1, reason: "Again", method: "evc" } })).status, 404);

        // Finance days are Somalia days (UTC+3)
        const today = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
        const report = await app.call("GET", `/api/admin/finance?from=${today}&to=${today}`, { cookie: admins.super_admin });
        const rows = JSON.stringify(report.data);
        assert.match(rows, /"category":"refunds"/);
    });
});
