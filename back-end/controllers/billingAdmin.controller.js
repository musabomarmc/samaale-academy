// Discount codes (admins create them, learners use them at checkout) and refunds (admins give money back).
import discountCodeTable, { DISCOUNT_SCOPES } from "../models/discountCode.model.js";
import subscriptionTable from "../models/subscription.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import { financeAuditTable } from "../models/financeTransaction.model.js";
import { planById, plans, coursePrices, COURSE_NAMES } from "../config/plans.js";
import { normalizeCode, priceWithCode, usesOf } from "../utils/discounts.js";
import { inform } from "../utils/notify.js";
import transporter from "../config/email.js";
import { serverError } from "../utils/http.js";
import { shapeSubscription } from "./subscription.controller.js";
import { shapePurchase } from "./coursePurchase.controller.js";

const isId = (v) => /^[a-f0-9]{24}$/i.test(String(v || ""));
const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const dateOrNull = (v) => {
    if (v === null || v === "" || v === undefined) return null;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? undefined : d;
};
const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: lines.join("\n") }).catch((error) => console.error("Could not send email:", error.message));

// ---------- discount codes (admins) ----------

const shapeCode = (c, uses) => ({
    _id: c._id, code: c.code, description: c.description, percentOff: c.percentOff, amountOff: c.amountOff,
    appliesTo: c.appliesTo, items: c.items, startsAt: c.startsAt, expiresAt: c.expiresAt, maxUses: c.maxUses,
    active: c.active, uses, createdAt: c.createdAt
});

// The fields an admin sends → values, or { error }
const readCode = (body, { creating }) => {
    const values = {};
    if (creating) {
        values.code = normalizeCode(body.code);
        if (!/^[A-Z0-9_-]{3,30}$/.test(values.code)) return { error: "The code must be 3–30 letters, numbers, - or _" };
    }
    if (body.description !== undefined) values.description = text(body.description, 160);
    if (body.percentOff !== undefined || body.amountOff !== undefined || creating) {
        const percent = body.percentOff === "" || body.percentOff == null ? null : Number(body.percentOff);
        const amount = body.amountOff === "" || body.amountOff == null ? null : Number(body.amountOff);
        if ((percent === null) === (amount === null)) return { error: "Give either a percentage or an amount off (one of the two)" };
        if (percent !== null && !(Number.isInteger(percent) && percent >= 1 && percent <= 100)) return { error: "The percentage must be a whole number from 1 to 100" };
        if (amount !== null && !(amount >= 0.01 && amount <= 10000)) return { error: "The amount off must be from $0.01 to $10,000" };
        values.percentOff = percent;
        values.amountOff = amount === null ? null : Math.round(amount * 100) / 100;
    }
    if (body.appliesTo !== undefined) {
        if (!DISCOUNT_SCOPES.includes(body.appliesTo)) return { error: "Choose what the code applies to" };
        values.appliesTo = body.appliesTo;
    }
    if (body.items !== undefined) {
        const known = new Set([...plans().map((p) => p.id), ...Object.keys(coursePrices())]);
        const items = Array.isArray(body.items) ? body.items.map(String).filter(Boolean) : [];
        if (items.some((i) => !known.has(i))) return { error: "Unknown plan or course in the list" };
        values.items = [...new Set(items)];
    }
    for (const key of ["startsAt", "expiresAt"]) {
        if (body[key] === undefined) continue;
        const d = dateOrNull(body[key]);
        if (d === undefined) return { error: "Enter a valid date" };
        values[key] = d;
    }
    if (values.startsAt && values.expiresAt && values.expiresAt <= values.startsAt) return { error: "The end date must be after the start date" };
    if (body.maxUses !== undefined) {
        const max = Number(body.maxUses || 0);
        if (!(Number.isInteger(max) && max >= 0 && max <= 1000000)) return { error: "Maximum uses must be a whole number (0 = no limit)" };
        values.maxUses = max;
    }
    if (body.active !== undefined) values.active = Boolean(body.active);
    return { values };
};

// GET /api/admin/discounts
export const list_discounts = async (req, res) => {
    try {
        const codes = await discountCodeTable.find({}).sort({ createdAt: -1 }).lean();
        const uses = await Promise.all(codes.map((c) => usesOf(c.code)));
        return res.json({
            success: true,
            data: codes.map((c, i) => shapeCode(c, uses[i])),
            options: {
                plans: plans().filter((p) => p.price > 0).map((p) => ({ id: p.id, name: p.name })),
                courses: Object.keys(coursePrices()).map((id) => ({ id, name: COURSE_NAMES[id] || id }))
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/admin/discounts
export const create_discount = async (req, res) => {
    const { values, error } = readCode(req.body, { creating: true });
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        if (await discountCodeTable.exists({ code: values.code })) return res.status(409).json({ success: false, message: "This code already exists" });
        const code = await discountCodeTable.create({ ...values, createdBy: req.account._id });
        return res.status(201).json({ success: true, message: `Code ${code.code} created`, data: shapeCode(code.toObject(), 0) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/admin/discounts/:id  (everything except the code itself)
export const update_discount = async (req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: "Code not found" });
    const { values, error } = readCode(req.body, { creating: false });
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        const code = await discountCodeTable.findById(req.params.id);
        if (!code) return res.status(404).json({ success: false, message: "Code not found" });
        Object.assign(code, values);
        if (code.startsAt && code.expiresAt && code.expiresAt <= code.startsAt) return res.status(400).json({ success: false, message: "The end date must be after the start date" });
        await code.save();
        return res.json({ success: true, message: "Saved", data: shapeCode(code.toObject(), await usesOf(code.code)) });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/admin/discounts/:id — only a code nobody used (a used code is switched off instead, to keep the history)
export const delete_discount = async (req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: "Code not found" });
    try {
        const code = await discountCodeTable.findById(req.params.id);
        if (!code) return res.status(404).json({ success: false, message: "Code not found" });
        const used = await subscriptionTable.exists({ "discount.code": code.code }) || await coursePurchaseTable.exists({ "discount.code": code.code });
        if (used) {
            code.active = false;
            await code.save();
            return res.json({ success: true, message: "This code was already used, so it was switched off instead of deleted", data: shapeCode(code.toObject(), await usesOf(code.code)) });
        }
        await code.deleteOne();
        return res.json({ success: true, message: "Code deleted" });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- discount preview (learners, at checkout) ----------

// POST /api/discounts/check  { code, plan } or { code, course } → the price with the code (the payment itself is priced again on the server)
export const check_discount = async (req, res) => {
    const plan = req.body.plan ? planById(req.body.plan) : null;
    const course = req.body.course ? String(req.body.course) : null;
    const listPrice = plan ? plan.price : course ? coursePrices()[course] : undefined;
    if (listPrice === undefined || (plan && plan.price === 0)) return res.status(400).json({ success: false, message: "Choose a plan or a course" });
    if (!normalizeCode(req.body.code)) return res.status(400).json({ success: false, message: "Enter a discount code" });
    try {
        const priced = await priceWithCode({ code: req.body.code, kind: plan ? "plan" : "course", item: plan ? plan.id : course, price: listPrice, userId: req.user.id });
        if (priced.error) return res.status(400).json({ success: false, message: priced.error });
        return res.json({ success: true, message: `Code applied: ${priced.label}`, data: { code: priced.discount.code, originalPrice: listPrice, price: priced.price, amountOff: priced.discount.amountOff, label: priced.label, description: priced.description } });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- refunds (admins) ----------

const REFUND_METHODS = ["evc", "merchant", "zaad", "sahal", "edahab", "card", "cash", "bank", "other"];

// PATCH /api/admin/payments/:id/refund  { amount, reason, method }
// A confirmed plan or course payment: the money is given back outside the site (mobile money, the WaafiPay
// dashboard for cards, cash…); this records it, ends the access and tells the learner.
export const refund_payment = async (req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: "Payment not found" });
    const reason = text(req.body.reason, 300);
    const method = REFUND_METHODS.includes(req.body.method) ? req.body.method : null;
    const amount = Math.round(Number(req.body.amount) * 100) / 100;
    if (reason.length < 3) return res.status(400).json({ success: false, message: "Write the reason for the refund" });
    if (!method) return res.status(400).json({ success: false, message: "Choose how the money was given back" });
    try {
        const sub = await subscriptionTable.findOne({ _id: req.params.id, status: "active", plan: { $ne: "trial" } }).populate("user", "email fullName firstName");
        const purchase = sub ? null : await coursePurchaseTable.findOne({ _id: req.params.id, status: "active" }).populate("user", "email fullName firstName");
        const item = sub || purchase;
        if (!item) return res.status(404).json({ success: false, message: "No confirmed payment with this id" });
        const paid = Number(item.payment?.amountPaid ?? (sub ? item.amount : item.price)) || 0;
        if (!(amount > 0) || amount > paid) return res.status(400).json({ success: false, message: `The refund must be more than $0 and at most what was paid ($${paid})` });

        const now = new Date();
        const before = { status: item.status, amount: paid, method: item.payment?.method, ...(sub ? { plan: sub.plan } : { course: purchase.course }) };
        item.status = "refunded";
        item.refund = { amount, reason, method, at: now, by: req.account._id };
        if (sub && sub.expiresAt > now) sub.expiresAt = now; // the plan ends now
        await item.save();
        await financeAuditTable.create({ transaction: item._id, action: "updated", actor: req.account._id, before, after: { ...before, status: "refunded", refund: amount, reason } });

        const what = sub ? `your ${planById(sub.plan)?.name || sub.plan}` : `the ${COURSE_NAMES[purchase.course] || purchase.course} course`;
        notify(item.user.email, "Your Samaale Academy refund", [
            `Hello ${item.user.fullName || item.user.firstName},`, "",
            `We have refunded $${amount} for ${what}${method === "card" ? " to your card" : ""}. Your access to it has ended.`,
            `Reason: ${reason}`, "",
            "If you have any question about this refund, reply to this email or contact us on WhatsApp."
        ]);
        inform(item.user._id, { type: "payment", title: `Refund of $${amount}`, body: `For ${what}. ${reason}`, link: "/my-plan" });
        return res.json({ success: true, message: `Refund of $${amount} recorded`, data: sub ? { ...shapeSubscription(sub), kind: "plan", user: sub.user } : { ...shapePurchase(purchase), user: purchase.user } });
    } catch (error) {
        return serverError(res, error);
    }
};
