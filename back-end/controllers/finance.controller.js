import mongoose from "mongoose";
import subscriptionTable from "../models/subscription.model.js";
import purchaseTable from "../models/coursePurchase.model.js";
import applicationTable from "../models/application.model.js";
import teacherPaymentTable from "../models/teacherPayment.model.js";
import userTable from "../models/auth.model.js";
import { financeTransactionTable, financeAuditTable, financeBalanceTable, FINANCE_CATEGORIES, FINANCE_METHODS } from "../models/financeTransaction.model.js";
import { paidFeeRows } from "./onlineFees.controller.js";
import { serverError } from "../utils/http.js";
import { cents, dollars, roundMoney, sumMoney, reportRange, monthsBetween, localMonth, localDay, dayStart } from "../utils/financeMath.js";

// Finance (super admins): every amount of money that came in or went out, from where it is really recorded —
//   plans and single courses (confirmed payments), Online course fees (each installment), refunds (plans, courses and
//   course fees), teacher salaries (paid), and the academy's own entries (rent, donations…).
// Nothing is copied into a second table: the report reads the payments themselves, so it can never disagree with them.
// Days and months are Somalia days and months; money is added up in cents (utils/financeMath.js).

const cleanText = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
const inRange = (field, range) => ({ [field]: { $gte: range.start, $lte: range.end } });
const nameOf = (u) => u?.fullName || [u?.firstName, u?.lastName].filter(Boolean).join(" ") || "";
const short = (id, n = 8) => String(id).slice(-n).toUpperCase();
const EXPENSE_CATEGORIES = ["salary", "rent", "utilities", "internet", "materials", "maintenance", "transport", "other"];
const USER_FIELDS = "fullName firstName lastName email student.studentId";

// Receipt / voucher numbers: stable for each money event, and the kind of event is visible in the prefix
//   MAN manual entry · PLN plan · CRS course · FEE course-fee installment · RFD refund · SAL salary
const feeReceipt = (application, period, paidAt) => `FEE-${short(application, 6)}-${period || 1}-${Math.floor(new Date(paidAt).getTime() / 1000).toString(36).toUpperCase()}`;

/** Every money event between range.start and range.end, newest first. */
export const moneyEvents = async (range) => {
    const [manual, plans, purchases, fees, salaries, refundedPlans, refundedPurchases, feeRefunds] = await Promise.all([
        financeTransactionTable.find(inRange("occurredAt", range)).lean(),
        // A refunded payment stays income on the day it was confirmed; the refund is an expense on its own day
        subscriptionTable.find({ status: { $in: ["active", "refunded"] }, plan: { $ne: "trial" }, ...inRange("review.reviewedAt", range) }).populate("user", USER_FIELDS).lean(),
        purchaseTable.find({ status: { $in: ["active", "refunded"] }, ...inRange("review.reviewedAt", range) }).populate("user", USER_FIELDS).lean(),
        applicationTable.aggregate([
            ...paidFeeRows(),
            { $match: inRange("paidAt", range) },
            { $lookup: { from: "users", localField: "student", foreignField: "_id", as: "student", pipeline: [{ $project: { fullName: 1, firstName: 1, lastName: 1, email: 1, "student.studentId": 1 } }] } },
            { $lookup: { from: "online_courses", localField: "course", foreignField: "_id", as: "courseInfo", pipeline: [{ $project: { title: 1 } }] } },
            { $set: { student: { $first: "$student" }, courseTitle: { $first: "$courseInfo.title" } } }
        ]),
        teacherPaymentTable.find({ status: "paid", ...inRange("paidAt", range) }).populate("teacher", "fullName firstName lastName").lean(),
        subscriptionTable.find({ status: "refunded", ...inRange("refund.at", range) }).populate("user", USER_FIELDS).lean(),
        purchaseTable.find({ status: "refunded", ...inRange("refund.at", range) }).populate("user", USER_FIELDS).lean(),
        // course-fee refunds: this month's and earlier months'
        applicationTable.aggregate([
            { $match: { $or: [{ "fee.refunds.at": { $gte: range.start, $lte: range.end } }, { "feeHistory.refunds.at": { $gte: range.start, $lte: range.end } }] } },
            { $project: { student: 1, course: 1, items: { $concatArrays: [
                { $map: { input: { $ifNull: ["$fee.refunds", []] }, in: { $mergeObjects: ["$$this", { period: "$fee.period.number" }] } } },
                { $reduce: { input: { $ifNull: ["$feeHistory", []] }, initialValue: [], in: { $concatArrays: ["$$value", { $map: { input: { $ifNull: ["$$this.refunds", []] }, as: "r", in: { $mergeObjects: ["$$r", { period: "$$this.period.number" }] } } }] } } }
            ] } } },
            { $unwind: "$items" },
            { $match: { "items.at": { $gte: range.start, $lte: range.end } } },
            { $lookup: { from: "users", localField: "student", foreignField: "_id", as: "student", pipeline: [{ $project: { fullName: 1, firstName: 1, lastName: 1, email: 1, "student.studentId": 1 } }] } },
            { $lookup: { from: "online_courses", localField: "course", foreignField: "_id", as: "courseInfo", pipeline: [{ $project: { title: 1 } }] } },
            { $project: { item: "$items", student: { $first: "$student" }, courseTitle: { $first: "$courseInfo.title" } } }
        ])
    ]);

    const event = (data) => ({ ...data, _id: String(data._id), amount: roundMoney(data.amount) });
    const studentRef = (u) => (u ? { _id: String(u._id), name: nameOf(u), studentId: u.student?.studentId || "" } : null);
    return [
        ...manual.map((x) => event({ ...x, date: x.occurredAt, source: "manual", receiptNo: `MAN-${short(x._id)}`, editable: true })),
        ...plans.map((x) => event({ _id: x._id, type: "income", category: "subscriptions", title: `Plan: ${x.plan}`, amount: x.payment?.amountPaid ?? x.amount, date: x.review?.reviewedAt, method: x.payment?.method, reference: x.payment?.transactionId || x.payment?.gatewayTransactionId || "", counterparty: nameOf(x.user), student: studentRef(x.user), source: "plan", receiptNo: `PLN-${short(x._id)}` })),
        ...purchases.map((x) => event({ _id: x._id, type: "income", category: "course-sale", title: `Course: ${x.course}`, amount: x.payment?.amountPaid ?? x.price, date: x.review?.reviewedAt, method: x.payment?.method, reference: x.payment?.transactionId || x.payment?.gatewayTransactionId || "", counterparty: nameOf(x.user), student: studentRef(x.user), source: "course", receiptNo: `CRS-${short(x._id)}` })),
        ...fees.map((x) => event({ _id: feeReceipt(x.application, x.period, x.paidAt), type: "income", category: "tuition", title: `${x.courseTitle || "Course fee"} · month ${x.period || 1}`, amount: x.paidAmount ?? x.amount, date: x.paidAt, method: x.method, reference: x.reference || "", counterparty: nameOf(x.student), student: studentRef(x.student), source: "fee", applicationId: String(x.application), receiptNo: feeReceipt(x.application, x.period, x.paidAt) })),
        ...[...refundedPlans.map((x) => ({ ...x, what: `Refund · plan: ${x.plan}` })), ...refundedPurchases.map((x) => ({ ...x, what: `Refund · course: ${x.course}` }))]
            .map((x) => event({ _id: `refund-${x._id}`, type: "expense", category: "refunds", title: x.what, amount: x.refund?.amount || 0, date: x.refund?.at, method: x.refund?.method, reference: x.refund?.reason, counterparty: nameOf(x.user), student: studentRef(x.user), source: "refund", receiptNo: `RFD-${short(x._id)}` })),
        ...feeRefunds.map((x) => event({ _id: `fee-refund-${x._id}-${new Date(x.item.at).getTime()}`, type: "expense", category: "refunds", title: `Refund · ${x.courseTitle || "course fee"} · month ${x.item.period || 1}`, amount: x.item.amount, date: x.item.at, method: x.item.method, reference: x.item.reason, counterparty: nameOf(x.student), student: studentRef(x.student), source: "refund", receiptNo: `RFD-${short(x._id, 6)}-${Math.floor(new Date(x.item.at).getTime() / 1000).toString(36).toUpperCase()}` })),
        ...salaries.map((x) => event({ _id: x._id, type: "expense", category: "salary", title: `Salary · ${x.month}`, amount: x.amount, date: x.paidAt, method: x.method, reference: x.reference, counterparty: nameOf(x.teacher), source: "payroll", receiptNo: `SAL-${short(x._id)}` }))
    ].filter((x) => x.date && x.amount > 0).sort((a, b) => new Date(b.date) - new Date(a.date));
};

// Fees students owe now, with how long each has been due (the fee of a month is due on its first day)
const AGING = [["current", 0], ["1-30", 1], ["31-60", 31], ["61-90", 61], ["90+", 91]];
const outstandingFeesNow = async (now = new Date()) => {
    const owed = await applicationTable.find({ status: { $in: ["approved", "completed"] }, "fee.status": { $in: ["unpaid", "pending"] } })
        .populate("student", USER_FIELDS).populate("course", "title").sort({ "fee.period.start": 1 }).lean();
    const rows = owed.map((a) => {
        const total = roundMoney(a.fee?.amount), paid = roundMoney(a.fee?.paidAmount);
        const dueAt = a.fee?.period?.start || a.review?.reviewedAt || null;
        const daysOverdue = dueAt ? Math.max(0, Math.floor((now - new Date(dueAt)) / 86400000)) : 0;
        return {
            id: a.code, applicationId: String(a._id), studentUserId: a.student ? String(a.student._id) : null,
            studentName: nameOf(a.student) || "Student", studentId: a.student?.student?.studentId || a.code,
            course: a.course?.title || "Course", month: a.fee?.period?.number || 1,
            total, paid, amount: dollars(Math.max(0, cents(total) - cents(paid))), status: a.fee?.status,
            dueAt, daysOverdue, aging: [...AGING].reverse().find(([, from]) => daysOverdue >= from)[0]
        };
    }).filter((r) => r.amount > 0);
    const aging = Object.fromEntries(AGING.map(([key]) => [key, sumMoney(rows.filter((r) => r.aging === key), (r) => r.amount)]));
    return { rows, aging };
};

// GET /api/admin/finance?from=YYYY-MM-DD&to=YYYY-MM-DD (Somalia days)
export const finance_report = async (req, res) => {
    const range = reportRange(req.query);
    if (!range) return res.status(400).json({ success: false, message: "Choose a valid date range" });
    try {
        const [transactions, owed, balance, waived] = await Promise.all([
            moneyEvents(range),
            outstandingFeesNow(),
            financeBalanceTable.findOne({ key: "academy" }).lean(),
            // Scholarships / free places given in the period (not money, but what the academy chose not to collect)
            applicationTable.aggregate([
                { $project: { items: { $concatArrays: [
                    { $cond: [{ $eq: ["$fee.status", "waived"] }, [{ amount: "$fee.amount", at: "$fee.review.at" }], []] },
                    { $map: { input: { $filter: { input: { $ifNull: ["$feeHistory", []] }, cond: { $eq: ["$$this.status", "waived"] } } }, in: { amount: "$$this.amount", at: "$$this.review.at" } } }
                ] } } },
                { $unwind: "$items" },
                { $match: { "items.at": { $gte: range.start, $lte: range.end } } },
                { $group: { _id: null, total: { $sum: "$items.amount" }, count: { $sum: 1 } } }
            ])
        ]);

        const incomeRows = transactions.filter((x) => x.type === "income"), expenseRows = transactions.filter((x) => x.type === "expense");
        const income = sumMoney(incomeRows, (x) => x.amount), expenses = sumMoney(expenseRows, (x) => x.amount);
        const breakdown = (list) => {
            const out = {};
            for (const x of list) out[x.category] = dollars(cents(out[x.category] || 0) + cents(x.amount));
            return out;
        };
        const monthly = monthsBetween(range.start, range.end).map((month) => ({ month, income: 0, expenses: 0 }));
        for (const item of transactions) {
            const m = monthly.find((x) => x.month === localMonth(item.date));
            if (m) m[item.type === "income" ? "income" : "expenses"] = dollars(cents(m[item.type === "income" ? "income" : "expenses"]) + cents(item.amount));
        }
        const byMethod = {};
        for (const x of transactions) {
            const key = x.method || "other";
            const side = x.type === "income" ? "income" : "expenses";
            byMethod[key] ||= { income: 0, expenses: 0 };
            byMethod[key][side] = dollars(cents(byMethod[key][side]) + cents(x.amount));
        }

        // Cash and bank: the opening balances plus everything paid in or out by cash / bank since their date
        let cashBalance = null, bankBalance = null;
        if (balance) {
            const flow = await moneyEvents({ start: new Date(balance.asOf), end: new Date() });
            const net = (method) => dollars(flow.filter((x) => x.method === method).reduce((n, x) => n + (x.type === "income" ? cents(x.amount) : -cents(x.amount)), 0));
            cashBalance = dollars(cents(balance.cash) + cents(net("cash")));
            bankBalance = dollars(cents(balance.bank) + cents(net("bank")));
        }
        const outstanding = sumMoney(owed.rows, (x) => x.amount);
        return res.json({ success: true, data: {
            range: { from: range.start, to: range.end, fromDay: localDay(range.start), toDay: localDay(range.end) },
            totals: {
                income, expenses, net: dollars(cents(income) - cents(expenses)), outstandingFees: outstanding,
                refunds: sumMoney(expenseRows.filter((x) => x.category === "refunds"), (x) => x.amount),
                waived: roundMoney(waived[0]?.total), waivedCount: waived[0]?.count || 0,
                cashBalance, bankBalance, balanceAsOf: balance?.asOf || null,
                incomeCount: incomeRows.length, expenseCount: expenseRows.length
            },
            balances: balance ? { openingCash: balance.cash, openingBank: balance.bank, asOf: balance.asOf } : null,
            monthly, incomeBreakdown: breakdown(incomeRows), expenseBreakdown: breakdown(expenseRows), byMethod,
            feeCollection: { collected: sumMoney(transactions.filter((x) => x.source === "fee"), (x) => x.amount), outstanding },
            outstandingFees: owed.rows, aging: owed.aging,
            transactions, categories: FINANCE_CATEGORIES, methods: FINANCE_METHODS
        } });
    } catch (error) { return serverError(res, error); }
};

export const finance_set_balance = async (req, res) => {
    const cash = Number(req.body.cash), bank = Number(req.body.bank);
    const asOf = /^\d{4}-\d{2}-\d{2}$/.test(req.body.asOf || "") ? dayStart(req.body.asOf) : new Date(req.body.asOf);
    if (![cash, bank].every((n) => Number.isFinite(n) && n >= 0 && n <= 100000000) || !Number.isFinite(asOf?.getTime()) || asOf > new Date()) {
        return res.status(400).json({ success: false, message: "Enter valid cash and bank opening balances and an effective date" });
    }
    try {
        const before = await financeBalanceTable.findOne({ key: "academy" }).lean();
        const after = await financeBalanceTable.findOneAndUpdate({ key: "academy" }, { cash: roundMoney(cash), bank: roundMoney(bank), asOf, updatedBy: req.account._id }, { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true });
        await financeAuditTable.create({ action: "updated", actor: req.account._id, before, after: after.toObject() });
        return res.json({ success: true, message: "Opening balances saved", data: after });
    } catch (error) { return serverError(res, error); }
};

// ---------- the academy's own entries (rent, donations, materials…) ----------

const readValues = (body) => {
    const type = body.type;
    const category = body.category;
    const title = cleanText(body.title, 120);
    const amount = Number(body.amount);
    const occurredAt = /^\d{4}-\d{2}-\d{2}$/.test(body.occurredAt || "") ? new Date(dayStart(body.occurredAt).getTime() + 12 * 3600000) : new Date(body.occurredAt);
    const method = body.method || "cash";
    if (!["income", "expense"].includes(type)) return { error: "Choose income or expense" };
    if (!FINANCE_CATEGORIES.includes(category)) return { error: "Choose a transaction category" };
    if (type === "income" && EXPENSE_CATEGORIES.includes(category) && category !== "other") return { error: "Choose an income category" };
    if (type === "expense" && !EXPENSE_CATEGORIES.includes(category)) return { error: "Choose an expense category" };
    if (title.length < 2) return { error: "Enter a transaction description" };
    if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) return { error: "Enter an amount greater than $0" };
    if (!Number.isFinite(occurredAt.getTime())) return { error: "Choose a valid transaction date" };
    if (occurredAt > new Date(Date.now() + 86400000)) return { error: "The transaction date cannot be in the future" };
    if (!FINANCE_METHODS.includes(method)) return { error: "Choose a payment method" };
    return { values: { type, category, title, amount: roundMoney(amount), occurredAt, method,
        description: cleanText(body.description, 1000), reference: cleanText(body.reference, 120),
        counterparty: cleanText(body.counterparty, 120), course: cleanText(body.course, 120) } };
};

// The same money entered twice is the most common bookkeeping mistake. Before saving, look for:
//  - an entry of the same kind, amount and Somalia day (with the same reference or the same person), or
//  - a reference that already belongs to a payment the site recorded by itself (plans, courses, course fees)
const findDuplicate = async (values, exceptId) => {
    const day = localDay(values.occurredAt);
    const sameDay = { $gte: dayStart(day), $lte: new Date(dayStart(day).getTime() + 86400000 - 1) };
    const sameEntry = await financeTransactionTable.findOne({
        ...(exceptId && { _id: { $ne: exceptId } }), type: values.type, amount: values.amount, occurredAt: sameDay,
        $or: [{ reference: values.reference || "\u0000" }, { counterparty: values.counterparty || "\u0000" }, { title: values.title }]
    }).lean();
    if (sameEntry) return { message: `A ${values.type} of $${values.amount} on ${day} is already recorded (“${sameEntry.title}”). Save anyway only if this is a different payment.` };
    if (values.reference && values.type === "income") {
        const ref = values.reference.toUpperCase();
        const automatic = await subscriptionTable.exists({ status: { $in: ["active", "refunded"] }, "payment.transactionId": ref })
            || await purchaseTable.exists({ status: { $in: ["active", "refunded"] }, "payment.transactionId": ref })
            || await applicationTable.exists({ $or: [{ "fee.payments.reference": ref }, { "feeHistory.payments.reference": ref }] });
        if (automatic) return { message: `Reference ${ref} is already recorded automatically (a plan, course or course-fee payment). Recording it here would count it twice.` };
    }
    return null;
};

export const finance_create = async (req, res) => {
    const { values, error } = readValues(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        if (req.body.allowDuplicate !== true) {
            const duplicate = await findDuplicate(values);
            if (duplicate) return res.status(409).json({ success: false, duplicate: true, message: duplicate.message });
        }
        const item = await financeTransactionTable.create({ ...values, createdBy: req.account._id, updatedBy: req.account._id });
        await financeAuditTable.create({ transaction: item._id, action: "created", actor: req.account._id, after: item.toObject() });
        return res.status(201).json({ success: true, message: "Transaction recorded", data: item });
    } catch (error) { return serverError(res, error); }
};

export const finance_update = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Transaction not found" });
    const { values, error } = readValues(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        const item = await financeTransactionTable.findById(req.params.id);
        if (!item) return res.status(404).json({ success: false, message: "Transaction not found" });
        const before = item.toObject();
        const reason = cleanText(req.body.reason, 300);
        // changing an amount, a date or income ↔ expense changes the books: say why
        const moneyChanged = before.amount !== values.amount || before.type !== values.type || localDay(before.occurredAt) !== localDay(values.occurredAt);
        if (moneyChanged && reason.length < 3) return res.status(400).json({ success: false, needsReason: true, message: "Write why the amount, date or type is being changed" });
        if (req.body.allowDuplicate !== true) {
            const duplicate = await findDuplicate(values, item._id);
            if (duplicate) return res.status(409).json({ success: false, duplicate: true, message: duplicate.message });
        }
        item.set({ ...values, updatedBy: req.account._id });
        await item.save();
        await financeAuditTable.create({ transaction: item._id, action: "updated", actor: req.account._id, before, after: item.toObject(), reason: reason || undefined });
        return res.json({ success: true, message: "Transaction updated", data: item });
    } catch (error) { return serverError(res, error); }
};

// DELETE /api/admin/finance/transactions/:id  { reason } — the entry goes; the audit trail keeps it and the reason
export const finance_delete = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Transaction not found" });
    const reason = cleanText(req.body?.reason, 300);
    if (reason.length < 3) return res.status(400).json({ success: false, needsReason: true, message: "Write why this transaction is being deleted" });
    try {
        const item = await financeTransactionTable.findById(req.params.id);
        if (!item) return res.status(404).json({ success: false, message: "Transaction not found" });
        await financeAuditTable.create({ transaction: item._id, action: "deleted", actor: req.account._id, before: item.toObject(), reason });
        await item.deleteOne();
        return res.json({ success: true, message: "Transaction removed; the audit record was retained" });
    } catch (error) { return serverError(res, error); }
};

// GET /api/admin/finance/audit?page=1 — newest first, 100 per page
export const finance_audit = async (req, res) => {
    const page = Math.max(1, Math.min(1000, Number.parseInt(req.query.page, 10) || 1));
    try {
        const [data, total] = await Promise.all([
            financeAuditTable.find().sort({ createdAt: -1 }).skip((page - 1) * 100).limit(100).populate("actor", "fullName firstName lastName").lean(),
            financeAuditTable.countDocuments()
        ]);
        return res.json({ success: true, data, page, pages: Math.max(1, Math.ceil(total / 100)), total });
    } catch (error) { return serverError(res, error); }
};

// ---------- one student's account ----------

// GET /api/admin/finance/students?q= — learners to open a statement for (name, email or student ID)
export const finance_find_students = async (req, res) => {
    const q = cleanText(req.query.q, 60);
    if (q.length < 2) return res.json({ success: true, data: [] });
    try {
        const pattern = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
        const data = await userTable.find({ role: "student", $or: [{ fullName: pattern }, { email: pattern }, { "student.studentId": pattern }] }, USER_FIELDS).limit(20).lean();
        return res.json({ success: true, data: data.map((u) => ({ _id: u._id, name: nameOf(u), email: u.email, studentId: u.student?.studentId || "" })) });
    } catch (error) { return serverError(res, error); }
};

/**
 * GET /api/admin/finance/students/:id — the student's statement: every charge, payment, refund and waiver, oldest first,
 * with a running balance (what they still owe; below zero = in credit).
 *   Course fees: each month is a charge; installments are payments; a refund gives money back (the month is owed again);
 *   a waiver cancels the month's charge. Plans and single courses are paid in advance: the charge and the payment
 *   are the same amount, and a refund reverses both. Payments still waiting for an admin are listed apart.
 */
export const finance_student_statement = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Student not found" });
    try {
        const student = await userTable.findOne({ _id: req.params.id, role: "student" }, `${USER_FIELDS} phone`).lean();
        if (!student) return res.status(404).json({ success: false, message: "Student not found" });
        const [plans, purchases, applications] = await Promise.all([
            subscriptionTable.find({ user: student._id, plan: { $ne: "trial" }, status: { $in: ["active", "refunded", "pending"] } }).lean(),
            purchaseTable.find({ user: student._id, status: { $in: ["active", "refunded", "pending"] } }).lean(),
            applicationTable.find({ student: student._id, "fee.status": { $in: ["unpaid", "pending", "paid", "waived"] } }).populate("course", "title").lean()
        ]);
        const lines = [], waiting = [];
        const add = (date, kind, description, charge, payment, reference = "") => date && lines.push({ date, kind, description, charge: roundMoney(charge), payment: roundMoney(payment), reference });
        for (const p of plans) {
            const paid = p.payment?.amountPaid ?? p.amount;
            if (p.status === "pending") { waiting.push({ date: p.createdAt, description: `Plan: ${p.plan}`, amount: roundMoney(p.payment?.amountPaid ?? p.amount), method: p.payment?.method }); continue; }
            add(p.review?.reviewedAt, "charge", `Plan: ${p.plan}`, paid, 0);
            add(p.review?.reviewedAt, "payment", `Payment · plan ${p.plan}`, 0, paid, p.payment?.transactionId || `PLN-${short(p._id)}`);
            if (p.status === "refunded") { add(p.refund?.at, "refund", `Refund · plan ${p.plan}: ${p.refund?.reason || ""}`, -(p.refund?.amount || 0), -(p.refund?.amount || 0), `RFD-${short(p._id)}`); }
        }
        for (const p of purchases) {
            const paid = p.payment?.amountPaid ?? p.price;
            if (p.status === "pending") { waiting.push({ date: p.createdAt, description: `Course: ${p.course}`, amount: roundMoney(paid), method: p.payment?.method }); continue; }
            add(p.review?.reviewedAt, "charge", `Course: ${p.course}`, paid, 0);
            add(p.review?.reviewedAt, "payment", `Payment · course ${p.course}`, 0, paid, p.payment?.transactionId || `CRS-${short(p._id)}`);
            if (p.status === "refunded") add(p.refund?.at, "refund", `Refund · course ${p.course}: ${p.refund?.reason || ""}`, -(p.refund?.amount || 0), -(p.refund?.amount || 0), `RFD-${short(p._id)}`);
        }
        for (const a of applications) {
            const title = a.course?.title || "Course";
            const months = [...(a.feeHistory || []), ...(a.fee?.status && a.fee.amount > 0 ? [a.fee] : [])];
            for (const m of months) {
                const n = m.period?.number || 1;
                add(m.period?.start || a.review?.reviewedAt || a.createdAt, "charge", `${title} · month ${n} fee`, m.amount, 0, a.code);
                if (m.status === "waived") add(m.review?.at || m.period?.start, "waiver", `${title} · month ${n} waived: ${m.review?.note || ""}`, -m.amount, 0);
                const installments = m.payments?.length ? m.payments : (m.status === "paid" ? [{ amount: m.payment?.amountPaid ?? m.amount, paidAt: m.paidAt, method: m.payment?.method, reference: m.payment?.transactionId }] : []);
                for (const p of installments) add(p.paidAt, "payment", `${title} · month ${n} payment`, 0, p.amount, p.reference || feeReceipt(a._id, n, p.paidAt));
                for (const r of m.refunds || []) add(r.at, "refund", `${title} · month ${n} refund: ${r.reason || ""}`, 0, -r.amount);
            }
            if (a.fee?.status === "pending" && a.fee.payment) waiting.push({ date: a.fee.submittedAt, description: `${title} · month ${a.fee.period?.number || 1} fee`, amount: roundMoney(a.fee.payment.amountPaid), method: a.fee.payment.method });
        }
        const ORDER = { charge: 0, waiver: 1, payment: 2, refund: 3 };
        lines.sort((x, y) => new Date(x.date) - new Date(y.date) || ORDER[x.kind] - ORDER[y.kind]);
        let running = 0;
        for (const line of lines) { running += cents(line.charge) - cents(line.payment); line.balance = dollars(running); }
        return res.json({ success: true, data: {
            student: { _id: student._id, name: nameOf(student), email: student.email, phone: student.phone || "", studentId: student.student?.studentId || "" },
            lines, waiting,
            totals: {
                charged: sumMoney(lines, (l) => l.charge), paid: sumMoney(lines.filter((l) => l.kind === "payment"), (l) => l.payment),
                refunded: dollars(-lines.filter((l) => l.kind === "refund").reduce((n, l) => n + cents(l.payment), 0)),
                waived: dollars(-lines.filter((l) => l.kind === "waiver").reduce((n, l) => n + cents(l.charge), 0)),
                balance: dollars(running)
            },
            generatedAt: new Date()
        } });
    } catch (error) { return serverError(res, error); }
};
