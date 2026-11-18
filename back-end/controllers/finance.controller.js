import mongoose from "mongoose";
import subscriptionTable from "../models/subscription.model.js";
import purchaseTable from "../models/coursePurchase.model.js";
import applicationTable from "../models/application.model.js";
import teacherPaymentTable from "../models/teacherPayment.model.js";
import { financeTransactionTable, financeAuditTable, financeBalanceTable, FINANCE_CATEGORIES, FINANCE_METHODS } from "../models/financeTransaction.model.js";
import { paidFeeRows } from "./onlineFees.controller.js";
import { serverError } from "../utils/http.js";

const cleanText = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
const dateRange = (query) => {
    const end = query.to ? new Date(`${query.to}T23:59:59.999Z`) : new Date();
    const start = query.from ? new Date(`${query.from}T00:00:00.000Z`) : new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 5, 1));
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start > end) return null;
    return { start, end };
};
const inRange = (field, range) => ({ [field]: { $gte: range.start, $lte: range.end } });
const row = (data) => ({ ...data, _id: String(data._id), amount: Number(data.amount || 0) });

const readValues = (body) => {
    const type = body.type;
    const category = body.category;
    const title = cleanText(body.title, 120);
    const amount = Number(body.amount);
    const occurredAt = new Date(body.occurredAt);
    const method = body.method || "cash";
    if (!["income", "expense"].includes(type)) return { error: "Choose income or expense" };
    if (!FINANCE_CATEGORIES.includes(category)) return { error: "Choose a transaction category" };
    const expenseCategories = ["salary", "rent", "utilities", "internet", "materials", "maintenance", "transport", "other"];
    if (type === "income" && expenseCategories.includes(category) && category !== "other") return { error: "Choose an income category" };
    if (type === "expense" && !expenseCategories.includes(category)) return { error: "Choose an expense category" };
    if (title.length < 2) return { error: "Enter a transaction description" };
    if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) return { error: "Enter an amount greater than $0" };
    if (!Number.isFinite(occurredAt.getTime())) return { error: "Choose a valid transaction date" };
    if (!FINANCE_METHODS.includes(method)) return { error: "Choose a payment method" };
    return { values: { type, category, title, amount: Math.round(amount * 100) / 100, occurredAt, method,
        description: cleanText(body.description, 1000), reference: cleanText(body.reference, 120),
        counterparty: cleanText(body.counterparty, 120), course: cleanText(body.course, 120) } };
};

// Admin-only finance report: recorded revenue, teacher payroll and the academy's manually recorded ledger.
export const finance_report = async (req, res) => {
    const range = dateRange(req.query);
    if (!range) return res.status(400).json({ success: false, message: "Choose a valid date range" });
    try {
        // A refunded payment stays income on the day it was paid; the refund is an expense on the day it was given back
        const [manual, plans, purchases, fees, salaries, feeOwed, balance, refundedPlans, refundedPurchases] = await Promise.all([
            financeTransactionTable.find({ ...inRange("occurredAt", range) }).sort({ occurredAt: -1 }).lean(),
            subscriptionTable.find({ status: { $in: ["active", "refunded"] }, plan: { $ne: "trial" }, ...inRange("review.reviewedAt", range) }).populate("user", "fullName firstName lastName email student.studentId").lean(),
            purchaseTable.find({ status: { $in: ["active", "refunded"] }, ...inRange("review.reviewedAt", range) }).populate("user", "fullName firstName lastName email student.studentId").lean(),
            applicationTable.aggregate([
                ...paidFeeRows(),
                { $match: inRange("paidAt", range) },
                { $lookup: { from: "users", localField: "student", foreignField: "_id", as: "student", pipeline: [{ $project: { fullName: 1, firstName: 1, lastName: 1, email: 1, "student.studentId": 1 } }] } },
                { $lookup: { from: "online_courses", localField: "course", foreignField: "_id", as: "courseInfo", pipeline: [{ $project: { title: 1 } }] } },
                { $set: { student: { $first: "$student" }, courseTitle: { $first: "$courseInfo.title" } } },
                { $project: { amount: 1, paidAmount: 1, paidAt: 1, method: 1, period: 1, student: 1, courseTitle: 1, application: 1 } }
            ]),
            teacherPaymentTable.find({ status: "paid", ...inRange("paidAt", range) }).populate("teacher", "fullName firstName lastName teacher.employeeId teacher.specialization").lean(),
            applicationTable.find({ status: { $in: ["approved", "completed"] }, "fee.status": { $in: ["unpaid", "pending"] } })
                .populate("student", "fullName firstName lastName email student.studentId")
                .populate("course", "title").sort({ "fee.period.end": 1 }).lean(),
            financeBalanceTable.findOne({ key: "academy" }).lean(),
            subscriptionTable.find({ status: "refunded", ...inRange("refund.at", range) }).populate("user", "fullName firstName").lean(),
            purchaseTable.find({ status: "refunded", ...inRange("refund.at", range) }).populate("user", "fullName firstName").lean()
        ]);

        const transactions = [
            ...manual.map((x) => row({ ...x, date: x.occurredAt, source: "manual", student: null })),
            ...plans.map((x) => row({ _id: x._id, type: "income", category: "subscriptions", title: `Plan: ${x.plan}`, amount: x.payment?.amountPaid ?? x.amount, date: x.review?.reviewedAt, method: x.payment?.method, reference: x.payment?.transactionId, counterparty: x.user?.fullName || x.user?.firstName, source: "plan" })),
            ...purchases.map((x) => row({ _id: x._id, type: "income", category: "course-sale", title: `Course: ${x.course}`, amount: x.payment?.amountPaid ?? x.price, date: x.review?.reviewedAt, method: x.payment?.method, reference: x.payment?.transactionId, counterparty: x.user?.fullName || x.user?.firstName, source: "course" })),
            ...fees.map((x) => row({ _id: `${x.application}-${x.period || 1}`, type: "income", category: "tuition", title: `${x.courseTitle || "Course fee"} · month ${x.period || 1}`, amount: x.paidAmount ?? x.amount, date: x.paidAt, method: x.method, reference: String(x.application || ""), counterparty: x.student?.fullName || x.student?.firstName, source: "fee", student: x.student })),
            ...[...refundedPlans.map((x) => ({ ...x, what: `Refund · plan: ${x.plan}` })), ...refundedPurchases.map((x) => ({ ...x, what: `Refund · course: ${x.course}` }))]
                .map((x) => row({ _id: `refund-${x._id}`, type: "expense", category: "refunds", title: x.what, amount: x.refund?.amount || 0, date: x.refund?.at, method: x.refund?.method, reference: x.refund?.reason, counterparty: x.user?.fullName || x.user?.firstName, source: "refund" })),
            ...salaries.map((x) => row({ _id: x._id, type: "expense", category: "salary", title: `Salary · ${x.month}`, amount: x.amount, date: x.paidAt, method: x.method, reference: x.reference, counterparty: x.teacher?.fullName || x.teacher?.firstName, source: "payroll" }))
        ].filter((x) => x.date).sort((a, b) => new Date(b.date) - new Date(a.date));

        const income = transactions.filter((x) => x.type === "income").reduce((n, x) => n + x.amount, 0);
        const expenses = transactions.filter((x) => x.type === "expense").reduce((n, x) => n + x.amount, 0);
        const incomeBreakdown = {}, expenseBreakdown = {};
        for (const item of transactions) {
            const target = item.type === "income" ? incomeBreakdown : expenseBreakdown;
            target[item.category] = (target[item.category] || 0) + item.amount;
        }
        const monthly = [];
        const cursor = new Date(Date.UTC(range.start.getUTCFullYear(), range.start.getUTCMonth(), 1));
        const last = new Date(Date.UTC(range.end.getUTCFullYear(), range.end.getUTCMonth(), 1));
        while (cursor <= last && monthly.length < 240) {
            const key = cursor.toISOString().slice(0, 7);
            monthly.push({ month: key, income: 0, expenses: 0 });
            cursor.setUTCMonth(cursor.getUTCMonth() + 1);
        }
        for (const item of transactions) {
            const month = monthly.find((m) => m.month === new Date(item.date).toISOString().slice(0, 7));
            if (month) month[item.type === "income" ? "income" : "expenses"] += item.amount;
        }
        const outstandingFees = feeOwed.map((a) => ({
            id: a.code, studentName: a.student?.fullName || [a.student?.firstName, a.student?.lastName].filter(Boolean).join(" ") || "Student",
            studentId: a.student?.student?.studentId || a.code, course: a.course?.title || "Course", total: Number(a.fee?.amount || 0), paid: Number(a.fee?.paidAmount || 0), amount: Math.max(0, Number(a.fee?.amount || 0) - Number(a.fee?.paidAmount || 0)),
            status: a.fee?.status, dueAt: a.fee?.period?.end || null, applicationId: a._id
        }));
        let cashBalance = null, bankBalance = null;
        if (balance) {
            const since = { $gte: balance.asOf, $lte: new Date() };
            const [manualFlow, planFlow, purchaseFlow, feeFlow, salaryFlow] = await Promise.all([
                financeTransactionTable.aggregate([{ $match: { occurredAt: since, method: { $in: ["cash", "bank"] } } }, { $group: { _id: { type: "$type", method: "$method" }, total: { $sum: "$amount" } } }]),
                subscriptionTable.aggregate([{ $match: { status: "active", plan: { $ne: "trial" }, "review.reviewedAt": since, "payment.method": { $in: ["cash", "bank"] } } }, { $group: { _id: "$payment.method", total: { $sum: { $ifNull: ["$payment.amountPaid", "$amount"] } } } }]),
                purchaseTable.aggregate([{ $match: { status: "active", "review.reviewedAt": since, "payment.method": { $in: ["cash", "bank"] } } }, { $group: { _id: "$payment.method", total: { $sum: { $ifNull: ["$payment.amountPaid", "$price"] } } } }]),
                applicationTable.aggregate([...paidFeeRows(), { $match: { paidAt: since, method: { $in: ["cash", "bank"] } } }, { $group: { _id: "$method", total: { $sum: { $ifNull: ["$paidAmount", "$amount"] } } } }]),
                teacherPaymentTable.aggregate([{ $match: { status: "paid", paidAt: since, method: { $in: ["cash", "bank"] } } }, { $group: { _id: "$method", total: { $sum: "$amount" } } }])
            ]);
            const sumMethod = (list, method) => list.filter((x) => (x._id.method || x._id) === method).reduce((n, x) => n + x.total, 0);
            const manualNet = (method) => manualFlow.filter((x) => x._id.method === method).reduce((n, x) => n + (x._id.type === "income" ? x.total : -x.total), 0);
            cashBalance = balance.cash + manualNet("cash") + sumMethod(planFlow, "cash") + sumMethod(purchaseFlow, "cash") + sumMethod(feeFlow, "cash") - sumMethod(salaryFlow, "cash");
            bankBalance = balance.bank + manualNet("bank") + sumMethod(planFlow, "bank") + sumMethod(purchaseFlow, "bank") + sumMethod(feeFlow, "bank") - sumMethod(salaryFlow, "bank");
        }
        return res.json({ success: true, data: {
            range: { from: range.start, to: range.end }, totals: { income, expenses, net: income - expenses, outstandingFees: outstandingFees.reduce((n, x) => n + x.amount, 0),
                cashBalance, bankBalance, balanceAsOf: balance?.asOf || null, incomeCount: transactions.filter((x) => x.type === "income").length,
                expenseCount: transactions.filter((x) => x.type === "expense").length },
            balances: balance ? { openingCash: balance.cash, openingBank: balance.bank, asOf: balance.asOf } : null,
            monthly, incomeBreakdown, expenseBreakdown, feeCollection: { collected: transactions.filter((x) => x.source === "fee").reduce((n, x) => n + x.amount, 0), outstanding: outstandingFees.reduce((n, x) => n + x.amount, 0) },
            outstandingFees, transactions, categories: FINANCE_CATEGORIES, methods: FINANCE_METHODS
        } });
    } catch (error) { return serverError(res, error); }
};

export const finance_set_balance = async (req, res) => {
    const cash = Number(req.body.cash), bank = Number(req.body.bank), asOf = new Date(req.body.asOf);
    if (![cash, bank].every((n) => Number.isFinite(n) && n >= 0 && n <= 100000000) || !Number.isFinite(asOf.getTime()) || asOf > new Date()) {
        return res.status(400).json({ success: false, message: "Enter valid cash and bank opening balances and an effective date" });
    }
    try {
        const before = await financeBalanceTable.findOne({ key: "academy" }).lean();
        const after = await financeBalanceTable.findOneAndUpdate({ key: "academy" }, { cash, bank, asOf, updatedBy: req.account._id }, { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true });
        await financeAuditTable.create({ action: "updated", actor: req.account._id, before, after: after.toObject() });
        return res.json({ success: true, message: "Opening balances saved", data: after });
    } catch (error) { return serverError(res, error); }
};

export const finance_create = async (req, res) => {
    const { values, error } = readValues(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    try {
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
        item.set({ ...values, updatedBy: req.account._id });
        await item.save();
        await financeAuditTable.create({ transaction: item._id, action: "updated", actor: req.account._id, before, after: item.toObject() });
        return res.json({ success: true, message: "Transaction updated", data: item });
    } catch (error) { return serverError(res, error); }
};

export const finance_delete = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Transaction not found" });
    try {
        const item = await financeTransactionTable.findById(req.params.id);
        if (!item) return res.status(404).json({ success: false, message: "Transaction not found" });
        await financeAuditTable.create({ transaction: item._id, action: "deleted", actor: req.account._id, before: item.toObject() });
        await item.deleteOne();
        return res.json({ success: true, message: "Transaction removed; the audit record was retained" });
    } catch (error) { return serverError(res, error); }
};

export const finance_audit = async (_req, res) => {
    try {
        const data = await financeAuditTable.find().sort({ createdAt: -1 }).populate("actor", "fullName firstName lastName").lean();
        return res.json({ success: true, data });
    } catch (error) { return serverError(res, error); }
};
