import crypto from "crypto";
import applicationTable, { FEE_DUE } from "../models/application.model.js";
import { financeAuditTable } from "../models/financeTransaction.model.js";
import userTable from "../models/auth.model.js";
import transporter from "../config/email.js";
import { paymentMethods, paymentMethodName, PAYMENT_ACCOUNT_NAME } from "../config/plans.js";
import { cardPaymentsEnabled, startCardPayment, cardPaymentResult, WaafiPayError } from "../config/waafipay.js";
import { readPaymentClaim, paymentAlreadyClaimed, ALREADY_CLAIMED, describePayment } from "../utils/payments.js";
import { inform, informAdmins } from "../utils/notify.js";
import { onlineSettings } from "../utils/onlineSettings.js";
import { serverError } from "../utils/http.js";
import { cents, dollars, roundMoney, monthStart } from "../utils/financeMath.js";

// Online course fees: once an application to a paid course is approved, the student pays the fee by mobile money
// (an admin confirms it) or by card through WaafiPay (confirmed automatically). The classroom opens when it is paid.
// The price is per month: when a paid month ends, the next month's fee is due (utils/onlineJobs.js → monthlyFees)
// and the classroom stays locked until it is paid.

const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: [...lines, "", "Samaale Academy"].join("\n") })
        .catch((error) => console.error("Could not send email:", error.message));
const text = (value, max = 500) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const money = (n) => `$${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const ENROLLED = ["approved", "completed"];
// Payment method names: cash and bank here, mobile money from .env (config/plans.js), so FEE_METHOD_NAMES[id] always has a name
export const FEE_METHOD_NAMES = new Proxy({ card: "Mastercard / Visa", cash: "Cash", bank: "Bank transfer" }, {
    get: (names, id) => (typeof id === "string" ? names[id] || paymentMethodName(id) : undefined)
});
const RECORD_METHODS = ["cash", "bank", "evc", "merchant", "zaad", "sahal", "edahab"];

// One calendar month later ("31 Jan" → "28 Feb")
export const addMonth = (date) => {
    const d = new Date(date);
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + 1);
    d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
    return d;
};

// The first month of a student's place: from the course's start (or from today, if it has already started)
export const firstPeriod = (course, now = new Date()) => {
    const startDate = course?.schedule?.startDate ? new Date(course.schedule.startDate) : null;
    const start = startDate && startDate > now ? startDate : now;
    return { number: 1, start, end: addMonth(start) };
};

// The fee a newly approved (or moved) student owes for a course: the first month
export const feeFor = (course, now = new Date()) => (course?.price > 0
    ? { status: "unpaid", amount: course.price, paidAmount: 0, payments: [], period: firstPeriod(course, now) }
    : { status: "none", amount: 0 });

// One row per recorded installment for current and previous monthly fees. Revenue totals include partial receipts,
// and remain intact when settled months move into feeHistory.
export const paidFeeRows = (match = {}) => [
    { $match: match },
    {
        $project: {
            course: 1, student: 1,
            items: {
                $concatArrays: [
                    {
                        $cond: [
                            { $gt: [{ $size: { $ifNull: ["$fee.payments", []] } }, 0] },
                            { $map: { input: "$fee.payments", in: { amount: "$$this.amount", paidAmount: "$$this.amount", paidAt: "$$this.paidAt", method: "$$this.method", reference: "$$this.reference", period: "$fee.period.number" } } },
                            { $cond: [{ $eq: ["$fee.status", "paid"] }, [{ amount: "$fee.amount", paidAmount: "$fee.payment.amountPaid", paidAt: "$fee.paidAt", method: "$fee.payment.method", reference: "$fee.payment.transactionId", period: "$fee.period.number" }], []] }
                        ]
                    },
                    {
                        $reduce: {
                            input: { $filter: { input: { $ifNull: ["$feeHistory", []] }, cond: { $eq: ["$$this.status", "paid"] } } },
                            initialValue: [],
                            in: {
                                $concatArrays: ["$$value", {
                                    $cond: [
                                        { $gt: [{ $size: { $ifNull: ["$$this.payments", []] } }, 0] },
                                        { $map: { input: "$$this.payments", as: "p", in: { amount: "$$p.amount", paidAmount: "$$p.amount", paidAt: "$$p.paidAt", method: "$$p.method", reference: "$$p.reference", period: "$$this.period.number" } } },
                                        [{ amount: "$$this.amount", paidAmount: "$$this.payment.amountPaid", paidAt: "$$this.paidAt", method: "$$this.payment.method", reference: "$$this.payment.transactionId", period: "$$this.period.number" }]
                                    ]
                                }]
                            }
                        }
                    }
                ]
            }
        }
    },
    { $unwind: "$items" },
    { $replaceRoot: { newRoot: { $mergeObjects: ["$items", { course: "$course", student: "$student", application: "$_id" }] } } }
];

// Whether the classroom is locked for this enrollment
export const feeDue = (application) => FEE_DUE.includes(application?.fee?.status);

const payLink = (application) => `/online/pay/${application._id}`;

// What the student sees of their fee (no gateway internals)
export const shapeFee = (fee) => fee?.status ? {
    status: fee.status, amount: fee.amount, paidAmount: fee.paidAmount || 0, remaining: Math.max(0, Number(fee.amount || 0) - Number(fee.paidAmount || 0)), submittedAt: fee.submittedAt, paidAt: fee.paidAt,
    payments: (fee.payments || []).map((p) => ({ amount: p.amount, method: p.method, paidAt: p.paidAt, reference: p.reference })),
    refunds: (fee.refunds || []).map((r) => ({ amount: r.amount, method: r.method, at: r.at, reason: r.reason })),
    period: fee.period?.start ? { number: fee.period.number, start: fee.period.start, end: fee.period.end } : undefined,
    payment: fee.payment?.method ? {
        method: fee.payment.method, phone: fee.payment.phone, paidAt: fee.payment.paidAt, amountPaid: fee.payment.amountPaid,
        transactionId: fee.payment.transactionId, smsText: fee.payment.smsText
    } : undefined,
    note: fee.review?.note
} : null;

// Tells the student their fee is settled and the classroom is open
const announcePaid = (application, how) => {
    const { student, course } = application;
    const month = application.fee.period?.number ? ` (month ${application.fee.period.number})` : "";
    inform(student._id, { type: "payment", title: `Course fee received: ${course.title}${month}`, body: `${money(application.fee.amount)} ${how}. Your classroom is open.`, link: `/online/classroom/${course._id}` });
    if (onlineSettings().notifications.emailStudents) notify(student.email, `Your classroom is open: ${course.title}`, [
        `Hello ${student.fullName || student.firstName},`, "",
        `We received your course fee of ${money(application.fee.amount)} for ${course.title} (${how}).`,
        "Your classroom is open: go to Online → My classroom to start."
    ]);
};

// ---------- students ----------

const myEnrollment = (req) => isId(req.params.id)
    ? applicationTable.findOne({ _id: req.params.id, student: req.account._id, status: { $in: ENROLLED } }).populate("course", "title slug price schedule")
    : null;

// GET /api/online/fees/:id — the student's fee for one enrollment, with where to pay
export const my_fee = async (req, res) => {
    try {
        const application = await myEnrollment(req);
        if (!application?.course) return res.status(404).json({ success: false, message: "Enrollment not found" });
        return res.json({
            success: true,
            data: {
                _id: application._id, code: application.code, status: application.status,
                course: { _id: application.course._id, title: application.course.title, slug: application.course.slug, schedule: application.course.schedule },
                fee: shapeFee(application.fee),
                // Months already settled (the fee is monthly)
                history: (application.feeHistory || []).map((h) => ({ period: h.period, status: h.status, amount: h.amount, paidAt: h.paidAt, method: h.payment?.method, payments: h.payments || [], refunds: (h.refunds || []).map((r) => ({ amount: r.amount, method: r.method, at: r.at, reason: r.reason })) })).reverse(),
                paymentMethods: paymentMethods(), accountName: PAYMENT_ACCOUNT_NAME(), cardPayments: cardPaymentsEnabled(),
                supportWhatsapp: onlineSettings().program.supportWhatsapp,
                // The number to pay from, filled in for the student: the one they paid from last time, else the one on
                // their application, else the one on their account
                phone: application.fee?.payment?.phone
                    || [...(application.feeHistory || [])].reverse().find((h) => h.payment?.phone)?.payment.phone
                    || application.phone || req.account.phone || ""
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/fees/:id/pay  { method, phone, paidAt, amountPaid, smsText?, transactionId? } — mobile money, confirmed by an admin
export const submit_fee = async (req, res) => {
    try {
        const application = await myEnrollment(req);
        if (!application?.course) return res.status(404).json({ success: false, message: "Enrollment not found" });
        if (application.fee?.status !== "unpaid") {
            return res.status(400).json({ success: false, message: application.fee?.status === "pending" ? "Your payment is already waiting for confirmation" : "There is no fee to pay for this course" });
        }
        const { payment, error } = readPaymentClaim(req.body, {
            price: Math.max(0, application.fee.amount - (application.fee.paidAmount || 0)),
            tooLittle: (sent) => `You sent $${sent}, but the remaining fee for ${application.course.title} is ${money(application.fee.amount - (application.fee.paidAmount || 0))}. Send the rest, or contact us on WhatsApp.`
        });
        if (error) return res.status(400).json({ success: false, message: error });
        const claimed = await paymentAlreadyClaimed(payment);
        if (claimed) return res.status(409).json({ success: false, message: ALREADY_CLAIMED[claimed] });

        // Only one claim at a time, even if the form is sent twice
        const updated = await applicationTable.findOneAndUpdate(
            { _id: application._id, "fee.status": "unpaid" },
            { $set: { "fee.status": "pending", "fee.payment": payment, "fee.submittedAt": new Date() }, $unset: { "fee.review": 1, "fee.checkoutRef": 1 } },
            { returnDocument: "after" }
        );
        if (!updated) return res.status(409).json({ success: false, message: "Your payment is already waiting for confirmation" });

        const methodName = FEE_METHOD_NAMES[payment.method];
        notify(process.env.CONTACT_EMAIL || process.env.EMAIL, `[Course fee] ${application.course.title} — $${payment.amountPaid} via ${methodName}`, [
            `${req.account.fullName} (${req.account.email}) says they paid the remaining fee for ${application.course.title} (${money(application.fee.amount - (application.fee.paidAmount || 0))}).`,
            `${methodName}: ${describePayment(payment)} (Somalia time)`,
            ...(payment.smsText ? ["", "Their confirmation SMS:", payment.smsText] : []),
            "", "Check your mobile-money history for this payment, then confirm or reject it in Online → Course fees."
        ]);
        informAdmins({ type: "payment", title: `Course fee to confirm: ${application.course.title}`, body: `${req.account.fullName} · $${payment.amountPaid} via ${methodName}`, link: "/online/fees" });
        return res.status(201).json({ success: true, message: "Payment submitted. Your classroom opens as soon as an admin confirms it.", data: shapeFee(updated.fee) });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/online/fees/:id/pay — the student withdraws a payment claim that is still waiting (e.g. wrong details)
export const cancel_fee = async (req, res) => {
    try {
        const application = await myEnrollment(req);
        if (!application) return res.status(404).json({ success: false, message: "Enrollment not found" });
        const updated = await applicationTable.findOneAndUpdate(
            { _id: application._id, "fee.status": "pending" },
            { $set: { "fee.status": "unpaid" }, $unset: { "fee.payment": 1, "fee.submittedAt": 1 } },
            { returnDocument: "after" }
        );
        if (!updated) return res.status(404).json({ success: false, message: "No payment is waiting for confirmation" });
        return res.json({ success: true, message: "Payment withdrawn. You can send the details again.", data: shapeFee(updated.fee) });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/fees/:id/card → { hppUrl }: opens WaafiPay's secure card page
export const start_fee_card = async (req, res) => {
    if (!cardPaymentsEnabled()) return res.status(503).json({ success: false, message: "Card payments are not available yet. Please pay by mobile money." });
    try {
        const application = await myEnrollment(req);
        if (!application?.course) return res.status(404).json({ success: false, message: "Enrollment not found" });
        if (application.fee?.status !== "unpaid") return res.status(400).json({ success: false, message: "There is no fee to pay for this course" });

        // SAF = Samaale Academy fee; the card return page uses the prefix to tell fees from plans
        const ref = `SAF-${application._id}-${crypto.randomBytes(3).toString("hex")}`;
        await applicationTable.updateOne({ _id: application._id }, { "fee.checkoutRef": ref });
        try {
            const remaining = Math.max(0, application.fee.amount - (application.fee.paidAmount || 0));
            const { hppUrl } = await startCardPayment({ referenceId: ref, amount: remaining, description: `Samaale Academy course fee: ${application.course.title}`.slice(0, 100) });
            return res.json({ success: true, data: { hppUrl, ref } });
        } catch (error) {
            await applicationTable.updateOne({ _id: application._id, "fee.checkoutRef": ref }, { $unset: { "fee.checkoutRef": 1 } });
            console.error("WaafiPay HPP_PURCHASE failed:", error.message);
            return res.status(502).json({ success: false, message: "We could not open the card payment page. Please try again in a moment, or pay by mobile money." });
        }
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/fees/card/verify  { ref, result? } — asks WaafiPay itself; what the browser reports is never trusted
export const verify_fee_card = async (req, res) => {
    const ref = String(req.body.ref || "");
    try {
        const application = await applicationTable.findOne({ student: req.account._id, $or: [{ "fee.checkoutRef": ref }, { "fee.payment.gatewayRef": ref }] })
            .populate("course", "title").populate("student", "email fullName firstName");
        if (!ref || !application) return res.status(404).json({ success: false, message: "Payment not found" });
        const done = { success: true, state: "approved", message: `Your fee for ${application.course.title} is paid. Your classroom is open.`, courseId: application.course._id };
        if (application.fee.status === "paid" && application.fee.payment?.gatewayRef === ref) return res.json(done);
        if (application.fee.status !== "unpaid" || application.fee.checkoutRef !== ref) return res.json({ success: true, state: "failed", message: "This card payment was not completed." });

        let result;
        try {
            result = await cardPaymentResult(ref);
        } catch (error) {
            if (!(error instanceof WaafiPayError)) console.error("WaafiPay HPP_GETTRANINFO failed:", error.message);
            result = { approved: false, status: "" };
        }

        const remaining = Math.max(0, application.fee.amount - (application.fee.paidAmount || 0));
        const paidEnough = result.amount >= remaining && (!result.currency || String(result.currency).toUpperCase() === "USD");
        if (result.approved && paidEnough) {
            const now = new Date();
            // Claim it atomically, so two checks at the same time cannot record it twice
            const claimed = await applicationTable.findOneAndUpdate(
                { _id: application._id, "fee.status": "unpaid", "fee.checkoutRef": ref },
                {
                    $set: {
                        "fee.status": "paid", "fee.paidAt": now, "fee.paidAmount": (application.fee.paidAmount || 0) + result.amount, "fee.submittedAt": now, "fee.review": { at: now, note: "Paid by card through WaafiPay" },
                        "fee.payment": { method: "card", paidAt: now, amountPaid: result.amount, gatewayRef: ref, ...(result.transactionId && { gatewayTransactionId: result.transactionId, transactionId: `WP-${result.transactionId}` }) }
                    },
                    $push: { "fee.payments": { amount: result.amount, method: "card", paidAt: now, reference: result.transactionId ? `WP-${result.transactionId}` : ref, recordedBy: req.account._id } },
                    $unset: { "fee.checkoutRef": 1 }
                },
                { returnDocument: "after" }
            ).populate("course", "title").populate("student", "email fullName firstName");
            if (claimed) {
                await financeAuditTable.create({ action: "updated", actor: req.account._id, before: { applicationId: claimed._id, status: "unpaid", amount: claimed.fee.amount }, after: { applicationId: claimed._id, student: claimed.student.fullName, course: claimed.course.title, status: "paid", amount: result.amount, method: "card" } });
                announcePaid(claimed, "paid by card");
                notify(process.env.CONTACT_EMAIL || process.env.EMAIL, `[Card payment] Course fee — ${claimed.course.title} — $${result.amount}`, [
                    `${claimed.student.fullName} (${claimed.student.email}) paid the course fee by card through WaafiPay.`,
                    `WaafiPay transaction ${result.transactionId || "-"}, reference ${ref}. The classroom was opened automatically.`
                ]);
            }
            return res.json(done);
        }

        const failed = req.body.result === "failure" || /declin|fail|cancel|expire|reject/i.test(result.status) || (result.approved && !paidEnough);
        if (failed) {
            await applicationTable.updateOne({ _id: application._id, "fee.checkoutRef": ref }, { $unset: { "fee.checkoutRef": 1 } });
            return res.json({ success: true, state: "failed", message: "The card payment was not completed. Your fee is still due." });
        }
        return res.json({ success: true, state: "processing", message: "WaafiPay has not confirmed this payment yet." });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- admins ----------

const FEE_VIEWS = ["pending", "unpaid", "paid", "waived"];

const feeFilter = async (query) => {
    const status = FEE_VIEWS.includes(query.status) ? query.status : "pending";
    const filter = { "fee.status": status, status: { $in: status === "unpaid" ? ["approved"] : ["approved", "completed", "dropped"] } };
    if (isId(query.course)) filter.course = query.course;
    const q = text(query.q, 60);
    if (q) {
        const pattern = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
        const students = await userTable.find({ role: "student", $or: [{ fullName: pattern }, { email: pattern }] }, "_id").limit(200);
        filter.$or = [{ code: pattern }, { "fee.payment.transactionId": pattern }, { student: { $in: students.map((s) => s._id) } }];
    }
    return { status, filter };
};

const loadFees = async (query, limit = 300) => {
    const { status, filter } = await feeFilter(query);
    const rows = await applicationTable.find(filter)
        .sort(status === "pending" ? { "fee.submittedAt": 1 } : status === "paid" ? { "fee.paidAt": -1 } : { "review.reviewedAt": -1 })
        .limit(limit)
        .populate("student", "fullName email phone avatar")
        .populate("course", "title slug price")
        .populate("fee.review.by", "fullName")
        .select("-documents -feedback")
        .lean();
    return { status, rows };
};

// GET /api/online/fees?status=pending|unpaid|paid|waived&course&q
export const list_fees = async (req, res) => {
    try {
        const { rows } = await loadFees(req.query);
        // "this month" = this Somalia calendar month (utils/financeMath.js)
        const [counts, collected, outstanding, month] = await Promise.all([
            applicationTable.aggregate([{ $match: { "fee.status": { $in: FEE_VIEWS } } }, { $group: { _id: "$fee.status", count: { $sum: 1 } } }]),
            applicationTable.aggregate([...paidFeeRows(), { $group: { _id: null, total: { $sum: "$amount" } } }]),
            // what is still owed: each fee minus what was already paid of it (partial payments)
            applicationTable.aggregate([{ $match: { "fee.status": { $in: FEE_DUE }, status: "approved" } }, { $group: { _id: null, total: { $sum: { $max: [0, { $subtract: [{ $ifNull: ["$fee.amount", 0] }, { $ifNull: ["$fee.paidAmount", 0] }] }] } }, count: { $sum: 1 } } }]),
            applicationTable.aggregate([...paidFeeRows(), { $match: { paidAt: { $gte: monthStart() } } }, { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }])
        ]);
        return res.json({
            success: true,
            data: rows,
            counts: Object.fromEntries(counts.map((c) => [c._id, c.count])),
            totals: {
                collected: roundMoney(collected[0]?.total),
                outstanding: roundMoney(outstanding[0]?.total), outstandingCount: outstanding[0]?.count || 0,
                thisMonth: roundMoney(month[0]?.total), thisMonthCount: month[0]?.count || 0
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

const loadForAdmin = (id, statuses) => isId(id)
    ? applicationTable.findOne({ _id: id, "fee.status": { $in: statuses } }).populate("course", "title").populate("student", "email fullName firstName")
    : null;

// PATCH /api/online/fees/:id  { decision: "approve" | "reject", note, amountReceived? } — a mobile-money payment the student submitted.
// amountReceived: what really arrived in the academy's mobile-money history (default: what the student said). Less than
// the remaining fee is kept as a partial payment (the fee stays due); the student's own figure is kept as amountClaimed.
export const review_fee = async (req, res) => {
    const { decision } = req.body;
    const note = text(req.body.note);
    const typed = req.body.amountReceived;
    const received = typed === undefined || typed === null || typed === "" ? null : roundMoney(typed);
    if (!["approve", "reject"].includes(decision)) return res.status(400).json({ success: false, message: "Decision must be approve or reject" });
    if (decision === "approve" && received !== null && !(received > 0 && received <= 100000)) return res.status(400).json({ success: false, message: "Enter the amount that was received" });
    if (decision === "reject" && !note) return res.status(400).json({ success: false, message: "Tell the student why the payment could not be confirmed" });
    try {
        const application = await loadForAdmin(req.params.id, ["pending"]);
        if (!application) return res.status(404).json({ success: false, message: "No payment waiting with this ID" });
        const now = new Date();
        const review = { by: req.account._id, at: now, note: note || undefined };
        if (decision === "approve") {
            const claimed = roundMoney(application.fee.payment?.amountPaid || application.fee.amount - (application.fee.paidAmount || 0));
            const amountReceived = received ?? claimed;
            const oldPaid = roundMoney(application.fee.paidAmount);
            const totalPaid = dollars(cents(oldPaid) + cents(amountReceived));
            const fullyPaid = cents(totalPaid) >= cents(application.fee.amount);
            const before = { applicationId: application._id, code: application.code, student: application.student.fullName, course: application.course.title, status: application.fee.status, amount: application.fee.amount, paidAmount: oldPaid };
            const method = application.fee.payment?.method;
            application.set({ "fee.status": fullyPaid ? "paid" : "unpaid", "fee.paidAt": fullyPaid ? now : undefined, "fee.review": review, "fee.paidAmount": totalPaid });
            if (amountReceived !== claimed) application.set({ "fee.payment.amountClaimed": claimed, "fee.payment.amountPaid": amountReceived });
            application.fee.payments.push({ amount: amountReceived, method, paidAt: now, reference: application.fee.payment?.transactionId, phone: application.fee.payment?.phone, sentAt: application.fee.payment?.paidAt, recordedBy: req.account._id });
            if (!fullyPaid) application.set({ "fee.submittedAt": undefined });
            await application.save();
            await financeAuditTable.create({ action: "updated", actor: req.account._id, before, after: { ...before, status: application.fee.status, paidAmount: totalPaid, amountReceived, ...(amountReceived !== claimed && { amountClaimed: claimed }), method } });
            if (fullyPaid) {
                announcePaid(application, `via ${FEE_METHOD_NAMES[method] || "mobile money"}`);
                return res.json({ success: true, message: `Fee confirmed; ${application.student.fullName}'s classroom is open` });
            }
            const left = dollars(cents(application.fee.amount) - cents(totalPaid));
            inform(application.student._id, { type: "payment", title: `Partial course fee received: ${application.course.title}`, body: `${money(amountReceived)} received. Remaining balance: ${money(left)}.`, link: payLink(application) });
            return res.json({ success: true, message: `${money(amountReceived)} confirmed as a partial payment; ${money(left)} remains due` });
        }
        const claim = application.fee.payment ? describePayment(application.fee.payment) : "";
        application.set({ "fee.status": "unpaid", "fee.review": review, "fee.payment": undefined, "fee.submittedAt": undefined });
        await application.save();
        inform(application.student._id, { type: "payment", title: `We could not confirm your payment: ${application.course.title}`, body: note, link: payLink(application) });
        if (onlineSettings().notifications.emailStudents) notify(application.student.email, `About your course fee for ${application.course.title}`, [
            `Hello ${application.student.fullName || application.student.firstName},`, "",
            `We could not confirm your payment for ${application.course.title}${claim ? `: ${claim} (Somalia time)` : ""}.`, "",
            `Reason: ${note}`, "", "Please check the details and send them again under Online → My applications."
        ]);
        return res.json({ success: true, message: "Payment rejected; the student has been told why" });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/fees/:id/record  { method, amount, reference?, note? } — a payment received outside the site (cash at the office, bank)
export const record_fee = async (req, res) => {
    const method = req.body.method;
    const amount = Math.round(Number(req.body.amount) * 100) / 100;
    const reference = text(req.body.reference, 40).toUpperCase();
    if (!RECORD_METHODS.includes(method)) return res.status(400).json({ success: false, message: "Choose how the fee was paid" });
    if (!(amount > 0)) return res.status(400).json({ success: false, message: "Enter the amount received" });
    try {
        const application = await loadForAdmin(req.params.id, ["unpaid", "pending"]);
        if (!application) return res.status(404).json({ success: false, message: "No fee due with this ID" });
        const now = new Date();
        const oldPaid = Number(application.fee.paidAmount || 0);
        const remaining = Math.max(0, application.fee.amount - oldPaid);
        if (amount > remaining) return res.status(400).json({ success: false, message: `The remaining fee is ${money(remaining)}; record no more than this amount` });
        const totalPaid = oldPaid + amount;
        const fullyPaid = totalPaid >= application.fee.amount;
        const before = { applicationId: application._id, code: application.code, student: application.student.fullName, course: application.course.title, status: application.fee.status, amount: application.fee.amount, paidAmount: oldPaid };
        application.set({
            "fee.status": fullyPaid ? "paid" : "unpaid", "fee.paidAmount": totalPaid,
            "fee.paidAt": fullyPaid ? now : undefined, "fee.submittedAt": fullyPaid ? (application.fee.submittedAt || now) : undefined,
            "fee.payment": { method, amountPaid: amount, paidAt: now, transactionId: reference || undefined },
            "fee.review": { by: req.account._id, at: now, note: text(req.body.note) || `Recorded by ${req.account.fullName}` }
        });
        application.fee.payments.push({ amount, method, paidAt: now, reference, recordedBy: req.account._id });
        await application.save();
        await financeAuditTable.create({ action: "updated", actor: req.account._id, before, after: { ...before, status: application.fee.status, paidAmount: totalPaid, amountReceived: amount, method } });
        if (fullyPaid) announcePaid(application, `recorded by the academy (${FEE_METHOD_NAMES[method]})`);
        else inform(application.student._id, { type: "payment", title: `Partial course fee recorded: ${application.course.title}`, body: `${money(amount)} received. Remaining balance: ${money(application.fee.amount - totalPaid)}.`, link: payLink(application) });
        return res.json({ success: true, message: fullyPaid ? `${money(amount)} recorded; ${application.student.fullName}'s classroom is open` : `${money(amount)} recorded; ${money(application.fee.amount - totalPaid)} remains due` });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/fees/:id/refund  { amount, method, reason } — money given back for this month's fee (outside the site:
// mobile money, cash, the WaafiPay dashboard for cards). What was paid goes down by it, so a refunded month is due again
// and the classroom locks until it is paid; Finance shows the refund as an expense on its day.
const REFUND_METHODS = ["evc", "merchant", "zaad", "sahal", "edahab", "card", "cash", "bank", "other"];
export const refund_fee = async (req, res) => {
    const amount = roundMoney(req.body.amount);
    const reason = text(req.body.reason, 300);
    const method = REFUND_METHODS.includes(req.body.method) ? req.body.method : null;
    if (reason.length < 3) return res.status(400).json({ success: false, message: "Write the reason for the refund" });
    if (!method) return res.status(400).json({ success: false, message: "Choose how the money was given back" });
    try {
        const application = await loadForAdmin(req.params.id, ["paid", "unpaid", "pending"]);
        if (!application) return res.status(404).json({ success: false, message: "No course fee with this ID" });
        const paid = roundMoney(application.fee.paidAmount);
        if (!(amount > 0) || cents(amount) > cents(paid)) return res.status(400).json({ success: false, message: `The refund must be more than $0 and at most what was paid for this month (${money(paid)})` });
        const now = new Date();
        const before = { applicationId: application._id, code: application.code, student: application.student.fullName, course: application.course.title, status: application.fee.status, amount: application.fee.amount, paidAmount: paid };
        const left = dollars(cents(paid) - cents(amount));
        application.fee.refunds.push({ amount, method, reason, at: now, by: req.account._id });
        application.set({ "fee.paidAmount": left });
        if (application.fee.status === "paid" && cents(left) < cents(application.fee.amount)) application.set({ "fee.status": "unpaid", "fee.paidAt": undefined, "fee.submittedAt": undefined });
        await application.save();
        await financeAuditTable.create({ action: "updated", actor: req.account._id, before, after: { ...before, status: application.fee.status, paidAmount: left, refund: amount, method }, reason });
        const title = application.course.title;
        inform(application.student._id, { type: "payment", title: `Refund of ${money(amount)}: ${title}`, body: reason, link: payLink(application) });
        if (onlineSettings().notifications.emailStudents) notify(application.student.email, `Your refund for ${title}`, [
            `Hello ${application.student.fullName || application.student.firstName},`, "",
            `We have refunded ${money(amount)} of your course fee for ${title}${method === "card" ? " to your card" : ""}.`,
            `Reason: ${reason}`,
            ...(application.fee.status === "unpaid" ? ["", `The fee for this month is due again (${money(dollars(cents(application.fee.amount) - cents(left)))}).`] : [])
        ]);
        return res.json({ success: true, message: `Refund of ${money(amount)} recorded` });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/fees/:id/waive  { note } — scholarship or free place
export const waive_fee = async (req, res) => {
    const note = text(req.body.note);
    if (!note) return res.status(400).json({ success: false, message: "Give a reason (for example: scholarship)" });
    try {
        const application = await loadForAdmin(req.params.id, ["unpaid", "pending"]);
        if (!application) return res.status(404).json({ success: false, message: "No fee due with this ID" });
        application.set({ "fee.status": "waived", "fee.review": { by: req.account._id, at: new Date(), note } });
        await application.save();
        inform(application.student._id, { type: "payment", title: `No fee to pay: ${application.course.title}`, body: `${note}. Your classroom is open.`, link: `/online/classroom/${application.course._id}` });
        if (onlineSettings().notifications.emailStudents) notify(application.student.email, `Your classroom is open: ${application.course.title}`, [
            `Hello ${application.student.fullName || application.student.firstName},`, "",
            `You do not need to pay the fee for ${application.course.title} (${note}).`, "Your classroom is open: go to Online → My classroom to start."
        ]);
        return res.json({ success: true, message: `Fee waived for ${application.student.fullName}` });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/fees/export.csv?status — opens in Excel
export const export_fees = async (req, res) => {
    try {
        const { status, rows } = await loadFees(req.query, 5000);
        const cell = (value) => {
            const s = String(value ?? "");
            return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
        };
        const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");
        const lines = [
            ["Application ID", "Student", "Email", "Course", "Fee (USD)", "Status", "Method", "Amount sent", "From number", "Reference", "Paid on", "Confirmed on", "Confirmed by", "Note"],
            ...rows.map((a) => [a.code, a.student?.fullName, a.student?.email, a.course?.title, a.fee.amount, a.fee.status, FEE_METHOD_NAMES[a.fee.payment?.method] || "",
                a.fee.payment?.amountPaid ?? "", a.fee.payment?.phone ? `+252 ${a.fee.payment.phone}` : "", a.fee.payment?.transactionId, day(a.fee.payment?.paidAt), day(a.fee.paidAt), a.fee.review?.by?.fullName, a.fee.review?.note])
        ].map((row) => row.map(cell).join(","));
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="online-course-fees-${status}-${new Date().toISOString().slice(0, 10)}.csv"`);
        return res.send(`﻿${lines.join("\r\n")}`);
    } catch (error) {
        return serverError(res, error);
    }
};
