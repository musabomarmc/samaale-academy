// Finance: the numbers must be right. Course fees (partial payments, admin-confirmed amounts, refunds), plan amounts,
// the academy's own entries (duplicates, reasons), salaries already paid, Somalia-time months, the student statement
// and the cash balance.
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";
import { localDay } from "../utils/financeMath.js";

let app, admins = {}, courseId;
const today = () => localDay(new Date());
const sms = (amount) => ({ method: "evc", phone: `61${Math.floor(1000000 + Math.random() * 8999999)}`, paidAt: new Date(Date.now() - 5 * 60000).toISOString(), amountPaid: amount });
const report = async (from = today(), to = today()) => (await app.call("GET", `/api/admin/finance?from=${from}&to=${to}`, { cookie: admins.super_admin })).data.data;

// A student with an approved place in the $30/month course, fee not paid yet
const enrolled = async () => {
    const user = await app.createUser();
    const cookie = await app.signIn(user.email);
    const now = new Date();
    const { insertedId } = await app.db.collection("online_applications").insertOne({
        course: courseId, student: user._id, status: "approved", code: `APP-F-${Math.random().toString(36).slice(2, 8)}`,
        fee: { status: "unpaid", amount: 30, paidAmount: 0, payments: [], refunds: [], period: { number: 1, start: now, end: new Date(now.getTime() + 30 * 86400000) } },
        createdAt: now, updatedAt: now
    });
    return { user, cookie, id: insertedId };
};

before(async () => {
    app = await startApp("finance");
    for (const level of ["standard", "elevated", "super_admin"]) {
        const a = await app.createUser({ role: "admin", accessLevel: level });
        admins[level] = await app.signInAdmin(a.email);
    }
    courseId = (await app.db.collection("online_courses").insertOne({ title: "Finance Course", slug: "finance-course", teachers: [], published: true, availability: "open", price: 30, approval: { status: "approved" }, createdAt: new Date(), updatedAt: new Date() })).insertedId;
});
after(async () => { await app?.stop(); });

describe("course fees", () => {
    test("the admin confirms what really arrived: less than the fee is a partial payment, and the same SMS cannot be used again", async () => {
        const { cookie, id } = await enrolled();
        const claim = sms(30);
        assert.equal((await app.call("POST", `/api/online/fees/${id}/pay`, { cookie, body: claim })).status, 201);
        const confirmed = await app.call("PATCH", `/api/online/fees/${id}`, { cookie: admins.elevated, body: { decision: "approve", amountReceived: 20 } });
        assert.equal(confirmed.status, 200, JSON.stringify(confirmed.data));
        let a = await app.db.collection("online_applications").findOne({ _id: id });
        assert.equal(a.fee.status, "unpaid");
        assert.equal(a.fee.paidAmount, 20);
        assert.equal(a.fee.payment.amountClaimed, 30);
        assert.equal(a.fee.payments[0].phone, claim.phone);

        // the same mobile-money payment cannot be sent again for the rest
        assert.equal((await app.call("POST", `/api/online/fees/${id}/pay`, { cookie, body: { ...claim, amountPaid: 10 } })).status, 409);

        // "Not paid yet" counts only what is still owed (10), not the whole fee (30)
        const list = await app.call("GET", "/api/online/fees?status=unpaid", { cookie: admins.elevated });
        assert.equal(list.data.totals.outstanding, 10);

        const rest = await app.call("POST", `/api/online/fees/${id}/record`, { cookie: admins.elevated, body: { method: "cash", amount: 10, reference: "R-1001" } });
        assert.equal(rest.status, 200, JSON.stringify(rest.data));
        a = await app.db.collection("online_applications").findOne({ _id: id });
        assert.equal(a.fee.status, "paid");
        assert.equal(a.fee.paidAmount, 30);

        const r = await report();
        const tuition = r.transactions.filter((x) => x.source === "fee" && x.applicationId === String(id));
        assert.deepEqual(tuition.map((x) => x.amount).sort(), [10, 20]);
        assert.ok(tuition.every((x) => /^FEE-[A-Z0-9]+-1-[A-Z0-9]+$/.test(x.receiptNo)));
        assert.ok(!r.outstandingFees.some((x) => x.applicationId === String(id)));
    });

    test("refunds of a course fee: super admins only; the month is owed again; Finance and the statement show it", async () => {
        const { user, id } = await enrolled();
        await app.call("POST", `/api/online/fees/${id}/record`, { cookie: admins.elevated, body: { method: "cash", amount: 30 } });
        const url = `/api/online/fees/${id}/refund`;
        assert.equal((await app.call("POST", url, { cookie: admins.elevated, body: { amount: 15, method: "cash", reason: "Left the course" } })).status, 403);
        assert.equal((await app.call("POST", url, { cookie: admins.super_admin, body: { amount: 31, method: "cash", reason: "Too much" } })).status, 400);
        assert.equal((await app.call("POST", url, { cookie: admins.super_admin, body: { amount: 15, method: "cash", reason: "" } })).status, 400);
        const done = await app.call("POST", url, { cookie: admins.super_admin, body: { amount: 15, method: "cash", reason: "Left the course" } });
        assert.equal(done.status, 200, JSON.stringify(done.data));

        const a = await app.db.collection("online_applications").findOne({ _id: id });
        assert.equal(a.fee.status, "unpaid");
        assert.equal(a.fee.paidAmount, 15);
        assert.equal(a.fee.refunds[0].amount, 15);

        const r = await report();
        assert.ok(r.transactions.some((x) => x.source === "refund" && x.type === "expense" && x.amount === 15 && x.title.includes("Finance Course")));
        assert.ok(r.outstandingFees.some((x) => x.applicationId === String(id) && x.amount === 15));

        const st = await app.call("GET", `/api/admin/finance/students/${user._id}`, { cookie: admins.super_admin });
        assert.equal(st.status, 200);
        assert.equal(st.data.data.totals.charged, 30);
        assert.equal(st.data.data.totals.paid, 30);
        assert.equal(st.data.data.totals.refunded, 15);
        assert.equal(st.data.data.totals.balance, 15);
        assert.equal((await app.call("GET", `/api/admin/finance/students/${user._id}`, { cookie: admins.elevated })).status, 403);
    });
});

describe("plans", () => {
    test("confirming a plan: the real amount is kept; less than the price is refused", async () => {
        const price = (await app.call("GET", "/api/public/plans")).data.data.plans.find((p) => p.id === "monthly").price;
        const user = await app.createUser();
        const cookie = await app.signIn(user.email);
        await app.call("POST", "/api/subscription/request", { cookie, body: { plan: "monthly", ...sms(price + 5) } });
        const sub = await app.db.collection("subscriptions").findOne({ user: user._id, status: "pending" });
        assert.equal((await app.call("PATCH", `/api/admin/payments/${sub._id}`, { cookie: admins.elevated, body: { decision: "approve", amountReceived: price - 1 } })).status, 400);
        const ok = await app.call("PATCH", `/api/admin/payments/${sub._id}`, { cookie: admins.elevated, body: { decision: "approve", amountReceived: price } });
        assert.equal(ok.status, 200, JSON.stringify(ok.data));
        const saved = await app.db.collection("subscriptions").findOne({ _id: sub._id });
        assert.equal(saved.payment.amountPaid, price);
        assert.equal(saved.payment.amountClaimed, price + 5);
        assert.ok((await report()).transactions.some((x) => x.source === "plan" && x._id === String(sub._id) && x.amount === price));
    });
});

describe("the academy's own entries", () => {
    const entry = (extra = {}) => ({ type: "expense", category: "rent", title: "Office rent", amount: 250, occurredAt: today(), method: "bank", reference: "RENT-11", ...extra });

    test("the same entry twice is caught; a deletion or an amount change needs a reason, kept in the audit trail", async () => {
        const first = await app.call("POST", "/api/admin/finance/transactions", { cookie: admins.super_admin, body: entry() });
        assert.equal(first.status, 201);
        const again = await app.call("POST", "/api/admin/finance/transactions", { cookie: admins.super_admin, body: entry() });
        assert.equal(again.status, 409);
        assert.equal(again.data.duplicate, true);
        assert.equal((await app.call("POST", "/api/admin/finance/transactions", { cookie: admins.super_admin, body: { ...entry(), allowDuplicate: true } })).status, 201);

        // a fee reference already recorded by the site cannot be entered again as income
        const twice = await app.call("POST", "/api/admin/finance/transactions", { cookie: admins.super_admin, body: entry({ type: "income", category: "tuition", title: "Course fee", amount: 10, reference: "R-1001" }) });
        assert.equal(twice.status, 409);

        const id = first.data.data._id;
        assert.equal((await app.call("PUT", `/api/admin/finance/transactions/${id}`, { cookie: admins.super_admin, body: entry({ amount: 260 }) })).status, 400);
        assert.equal((await app.call("PUT", `/api/admin/finance/transactions/${id}`, { cookie: admins.super_admin, body: entry({ amount: 260, reason: "Receipt said 260", allowDuplicate: true }) })).status, 200);
        assert.equal((await app.call("PUT", `/api/admin/finance/transactions/${id}`, { cookie: admins.super_admin, body: entry({ amount: 260, description: "June", allowDuplicate: true }) })).status, 200, "text-only edits need no reason");

        assert.equal((await app.call("DELETE", `/api/admin/finance/transactions/${id}`, { cookie: admins.super_admin, body: {} })).status, 400);
        assert.equal((await app.call("DELETE", `/api/admin/finance/transactions/${id}`, { cookie: admins.super_admin, body: { reason: "Entered on the wrong account" } })).status, 200);
        const audit = await app.call("GET", "/api/admin/finance/audit", { cookie: admins.super_admin });
        assert.ok(audit.data.data.some((x) => x.action === "deleted" && x.reason === "Entered on the wrong account"));
        assert.ok(audit.data.data.some((x) => x.action === "updated" && x.reason === "Receipt said 260"));
    });

    test("days and months are Somalia days: 01:30 on 1 March in Mogadishu is March", async () => {
        const actor = (await app.db.collection("users").findOne({ role: "admin" }))._id;
        await app.db.collection("finance_transactions").insertOne({ type: "income", category: "donation", title: "Night donation", amount: 40, occurredAt: new Date("2026-02-28T22:30:00Z"), method: "cash", createdBy: actor, updatedBy: actor });
        const march = await report("2026-03-01", "2026-03-01");
        assert.ok(march.transactions.some((x) => x.title === "Night donation"));
        assert.equal(march.monthly.find((m) => m.month === "2026-03").income, 40);
        const february = await report("2026-02-28", "2026-02-28");
        assert.ok(!february.transactions.some((x) => x.title === "Night donation"));
    });

    test("money is added in cents", async () => {
        for (const amount of [0.1, 0.2]) {
            await app.call("POST", "/api/admin/finance/transactions", { cookie: admins.super_admin, body: { type: "income", category: "donation", title: `Cents ${amount}`, amount, occurredAt: "2026-04-10", method: "evc" } });
        }
        const r = await report("2026-04-10", "2026-04-10");
        assert.equal(r.totals.income, 0.3);
    });
});

describe("salaries", () => {
    test("a paid salary cannot be changed or deleted without a reason", async () => {
        const teacher = await app.createUser({ role: "teacher", program: "online" });
        const body = { teacher: String(teacher._id), month: "2026-05", status: "paid", amount: 100, method: "cash" };
        const paid = await app.call("PUT", "/api/online/teacher-payments", { cookie: admins.elevated, body });
        assert.equal(paid.status, 200, JSON.stringify(paid.data));
        assert.equal((await app.call("PUT", "/api/online/teacher-payments", { cookie: admins.elevated, body: { ...body, amount: 120 } })).status, 400);
        assert.equal((await app.call("PUT", "/api/online/teacher-payments", { cookie: admins.elevated, body: { ...body, amount: 120, reason: "Bonus added" } })).status, 200);
        const id = paid.data.data._id;
        assert.equal((await app.call("DELETE", `/api/online/teacher-payments/${id}`, { cookie: admins.elevated, body: {} })).status, 400);
        assert.equal((await app.call("DELETE", `/api/online/teacher-payments/${id}`, { cookie: admins.elevated, body: { reason: "Paid twice by mistake" } })).status, 200);
    });
});

describe("cash balance", () => {
    test("opening cash + cash in − cash out, refunds included", async () => {
        // start the balance after everything the earlier tests paid in cash
        await new Promise((r) => setTimeout(r, 1200));
        const asOf = new Date(Date.now() - 100).toISOString();
        assert.equal((await app.call("PUT", "/api/admin/finance/balance", { cookie: admins.super_admin, body: { cash: 100, bank: 0, asOf } })).status, 200);
        await app.call("POST", "/api/admin/finance/transactions", { cookie: admins.super_admin, body: { type: "income", category: "donation", title: "Cash gift", amount: 50, occurredAt: new Date().toISOString(), method: "cash" } });
        const { id } = await enrolled();
        await app.call("POST", `/api/online/fees/${id}/record`, { cookie: admins.elevated, body: { method: "cash", amount: 30 } });
        await app.call("POST", `/api/online/fees/${id}/refund`, { cookie: admins.super_admin, body: { amount: 12.5, method: "cash", reason: "Partial refund" } });
        const r = await report();
        assert.equal(r.totals.cashBalance, 100 + 50 + 30 - 12.5);
    });
});
