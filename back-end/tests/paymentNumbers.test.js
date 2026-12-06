// Payment numbers: names and numbers come from .env, admins switch each one on or off
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";
import { allPaymentMethods } from "../config/plans.js";

let app, admin;
before(async () => {
    // Fixed methods, so the test does not depend on the PAYMENT_ settings in a local .env
    app = await startApp("payment-numbers", { PAYMENT_METHODS: "evc,zaad", PAYMENT_EVC_NUMBER: "0610000000", PAYMENT_ZAAD_NUMBER: "636000" });
    admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "super_admin" })).email);
});
after(async () => { await app?.stop(); });

test("each method's name, number, provider and account come from .env", () => {
    const saved = { ...process.env };
    try {
        process.env.PAYMENT_METHODS = "evc, premier ,bad id!";
        process.env.PAYMENT_EVC_NUMBER = "0610000000";
        process.env.PAYMENT_EVC_ACCOUNT = "Samaale EVC";
        process.env.PAYMENT_PREMIER_NAME = "Premier Wallet";
        process.env.PAYMENT_PREMIER_NUMBER = "0770000000";
        const methods = allPaymentMethods();
        assert.deepEqual(methods.map((m) => m.id), ["evc", "premier"]);
        assert.equal(methods[0].number, "0610000000");
        assert.equal(methods[0].accountName, "Samaale EVC");
        assert.equal(methods[1].name, "Premier Wallet");
        // a method without a number is not offered
        delete process.env.PAYMENT_PREMIER_NUMBER;
        assert.deepEqual(allPaymentMethods().map((m) => m.id), ["evc"]);
    } finally {
        for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key];
        Object.assign(process.env, saved);
    }
});

test("a switched-off number disappears from checkout and cannot be used to pay", async () => {
    const settings = (await app.call("GET", "/api/online/settings", { cookie: admin })).data.data;
    const ids = settings.platform.payments.map((p) => p.id);
    assert.ok(ids.includes("zaad"), JSON.stringify(ids));

    const off = await app.call("PUT", "/api/online/settings", { cookie: admin, body: { ...settings, platform: { ...settings.platform, disabledPayments: ["zaad"] } } });
    assert.equal(off.status, 200, JSON.stringify(off.data));
    const shown = (await app.call("GET", "/api/public/plans")).data.data.paymentMethods.map((m) => m.id);
    assert.ok(!shown.includes("zaad") && shown.includes("evc"), JSON.stringify(shown));

    const student = await app.createUser({ role: "student" });
    const cookie = await app.signIn(student.email);
    const pay = await app.call("POST", "/api/subscription/request", { cookie, body: { plan: "monthly", method: "zaad", phone: "612345678", paidAt: new Date().toISOString(), amountPaid: 1000 } });
    assert.equal(pay.status, 400);
    assert.match(pay.data.message, /Choose how you paid/);

    // at least one number must stay on
    const none = await app.call("PUT", "/api/online/settings", { cookie: admin, body: { ...settings, platform: { ...settings.platform, disabledPayments: ids } } });
    assert.equal(none.status, 400);
});
