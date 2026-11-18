import coursePurchaseTable from "../models/coursePurchase.model.js";
import { financeAuditTable } from "../models/financeTransaction.model.js";
import userTable from "../models/auth.model.js";
import transporter from "../config/email.js";
import { COURSE_NAMES, coursePrices } from "../config/plans.js";
import { cardPaymentsEnabled, startCardPayment, cardPaymentResult, WaafiPayError } from "../config/waafipay.js";
import { readPaymentClaim, paymentAlreadyClaimed, ALREADY_CLAIMED, describePayment, receivedAmount } from "../utils/payments.js";
import { inform, informAdmins } from "../utils/notify.js";
import { serverError } from "../utils/http.js";
import { priceWithCode } from "../utils/discounts.js";

// Buying one self-paced course with a single payment: every lesson of that course, no daily limit, its certificate.
// Works alongside plans and Online course fees; none of them blocks the others.

const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: [...lines, "", "Samaale Academy"].join("\n") })
        .catch((error) => console.error("Could not send email:", error.message));
const isStaff = (user) => ["teacher", "admin"].includes(user?.role);
const courseName = (id) => COURSE_NAMES[id] || id;

// The courses a learner owns
export const ownedCourses = async (userId) => coursePurchaseTable.distinct("course", { user: userId, status: "active" });
export const ownsCourse = (userId, course) => coursePurchaseTable.exists({ user: userId, course, status: "active" });

export const shapePurchase = (p) => p && {
    _id: p._id,
    kind: "course",
    course: p.course,
    courseName: courseName(p.course),
    price: p.price,
    status: p.status,
    discount: p.discount?.code ? { code: p.discount.code, amountOff: p.discount.amountOff, originalPrice: p.discount.originalPrice } : undefined,
    refund: p.refund?.at ? { amount: p.refund.amount, reason: p.refund.reason, method: p.refund.method, at: p.refund.at } : undefined,
    payment: p.payment?.method ? {
        method: p.payment.method, phone: p.payment.phone, paidAt: p.payment.paidAt, amountPaid: p.payment.amountPaid,
        smsText: p.payment.smsText, transactionId: p.payment.transactionId, gatewayTransactionId: p.payment.gatewayTransactionId
    } : undefined,
    review: p.review?.reviewedAt ? { reviewedAt: p.review.reviewedAt, note: p.review.note } : undefined,
    createdAt: p.createdAt
};

// Checks the course and the learner before a purchase, and applies a discount code (body.discountCode).
// Returns { course, price, discount, user } (price after the discount) or { status, message }.
const readPurchase = async (req) => {
    const course = String(req.body.course || "");
    const price = coursePrices()[course];
    if (price === undefined) return { status: 400, message: "Choose a course" };
    const user = await userTable.findById(req.user.id, "role email fullName firstName");
    if (isStaff(user)) return { status: 400, message: "Teachers and admins already have full access" };
    const existing = await coursePurchaseTable.findOne({ user: user._id, course, status: { $in: ["pending", "active"] } }, "status").lean();
    if (existing?.status === "active") return { status: 400, message: "You already own this course" };
    if (existing?.status === "pending") return { status: 400, message: "Your payment for this course is already waiting for confirmation" };
    const priced = await priceWithCode({ code: req.body.discountCode, kind: "course", item: course, price, userId: user._id });
    if (priced.error) return { status: 400, message: priced.error };
    return { course, price: priced.price, discount: priced.discount, user };
};

// POST /api/purchases/request  { course, method, phone, paidAt, amountPaid, smsText?, transactionId? } — mobile money, confirmed by an admin
export const request_purchase = async (req, res) => {
    try {
        const found = await readPurchase(req);
        if (found.message) return res.status(found.status).json({ success: false, message: found.message });
        const { course, price, user, discount } = found;
        if (price === 0) {
            const free = await coursePurchaseTable.create({ user: user._id, course, price: 0, status: "active", discount, payment: { method: "discount", amountPaid: 0 }, review: { reviewedAt: new Date(), note: discount ? `Free with code ${discount.code}` : "Free course" } });
            return res.status(201).json({ success: true, message: `${courseName(course)} is yours — free${discount ? " with your discount code" : ""}.`, data: shapePurchase(free) });
        }
        const { payment, error } = readPaymentClaim(req.body, {
            price,
            tooLittle: (sent) => `You sent $${sent}, but the ${courseName(course)} course costs $${price}. Send the rest, or contact us on WhatsApp.`
        });
        if (error) return res.status(400).json({ success: false, message: error });
        const claimed = await paymentAlreadyClaimed(payment);
        if (claimed) return res.status(409).json({ success: false, message: ALREADY_CLAIMED[claimed] });

        const purchase = await coursePurchaseTable.create({ user: user._id, course, price, status: "pending", payment, ...(discount && { discount }) });
        notify(process.env.CONTACT_EMAIL || process.env.EMAIL, `[Course purchase] ${courseName(course)} — $${payment.amountPaid} via ${payment.method.toUpperCase()}`, [
            `${user.fullName || user.firstName} (${user.email}) says they paid for the ${courseName(course)} course ($${price}).`,
            `${payment.method.toUpperCase()}: ${describePayment(payment)} (Somalia time)`,
            ...(payment.smsText ? ["", "Their confirmation SMS:", payment.smsText] : []),
            "", "Check your mobile-money history for this payment, then confirm or reject it in the admin dashboard → Payments."
        ]);
        informAdmins({ type: "payment", title: `Course purchase to confirm: ${courseName(course)}`, body: `${user.fullName || user.firstName} · $${payment.amountPaid} via ${payment.method.toUpperCase()}`, link: "/admin/payments" });
        return res.status(201).json({ success: true, message: "Payment submitted. The course opens as soon as an admin confirms it.", data: shapePurchase(purchase) });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ success: false, message: "Your payment for this course is already waiting for confirmation" });
        return serverError(res, error);
    }
};

// POST /api/purchases/free { course } — immediately grant access when an admin has set its price to $0.
export const claim_free_course = async (req, res) => {
    try {
        const found = await readPurchase(req);
        if (found.message) return res.status(found.status).json({ success: false, message: found.message });
        const { course, price, user } = found;
        if (price !== 0) return res.status(400).json({ success: false, message: "This course is not free" });
        const purchase = await coursePurchaseTable.create({ user: user._id, course, price: 0, status: "active", ...(found.discount && { discount: found.discount }), review: { reviewedAt: new Date(), note: found.discount ? `Free with code ${found.discount.code}` : "Free course" } });
        return res.status(201).json({ success: true, message: "Free course added to your account", data: shapePurchase(purchase) });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ success: false, message: "You already own this course" });
        return serverError(res, error);
    }
};

// DELETE /api/purchases/:id — withdraw your own purchase that is still waiting
export const cancel_purchase = async (req, res) => {
    try {
        const purchase = await coursePurchaseTable.findOneAndUpdate(
            { _id: req.params.id, user: req.user.id, status: "pending" },
            { status: "cancelled", $unset: { "payment.transactionId": 1 } },
            { returnDocument: "after" }
        );
        if (!purchase) return res.status(404).json({ success: false, message: "No pending request found" });
        return res.json({ success: true, message: "Request cancelled" });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/purchases/card  { course } → { hppUrl }: WaafiPay's secure card page
export const start_purchase_card = async (req, res) => {
    if (!cardPaymentsEnabled()) return res.status(503).json({ success: false, message: "Card payments are not available yet. Please pay by mobile money." });
    try {
        const found = await readPurchase(req);
        if (found.message) return res.status(found.status).json({ success: false, message: found.message });
        const { course, price, user, discount } = found;
        if (price === 0) return res.status(400).json({ success: false, message: "This course is free for you: use “Get it free” instead of paying by card." });
        // Only the latest card attempt for this course counts
        await coursePurchaseTable.updateMany({ user: user._id, course, status: "checkout" }, { status: "cancelled" });
        const purchase = new coursePurchaseTable({ user: user._id, course, price, status: "checkout", ...(discount && { discount }) });
        // SAC = Samaale Academy course; the card return page uses the prefix
        purchase.payment = { method: "card", amountPaid: price, gatewayRef: `SAC-${purchase._id}` };
        await purchase.save();
        try {
            const { hppUrl } = await startCardPayment({ referenceId: purchase.payment.gatewayRef, amount: price, description: `Samaale Academy course: ${courseName(course)}` });
            return res.json({ success: true, data: { hppUrl, ref: purchase.payment.gatewayRef } });
        } catch (error) {
            purchase.status = "cancelled";
            await purchase.save();
            console.error("WaafiPay HPP_PURCHASE failed:", error.message);
            return res.status(502).json({ success: false, message: "We could not open the card payment page. Please try again in a moment, or pay by mobile money." });
        }
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/purchases/card/verify  { ref, result? } — asks WaafiPay itself whether the payment was approved
export const verify_purchase_card = async (req, res) => {
    const ref = String(req.body.ref || "");
    try {
        const purchase = await coursePurchaseTable.findOne({ "payment.gatewayRef": ref, user: req.user.id });
        if (!ref || !purchase) return res.status(404).json({ success: false, message: "Payment not found" });
        const done = { success: true, state: "approved", course: purchase.course, message: `The ${courseName(purchase.course)} course is yours.` };
        if (purchase.status === "active") return res.json(done);
        if (purchase.status !== "checkout") return res.json({ success: true, state: "failed", message: "This card payment was not completed." });

        let result;
        try {
            result = await cardPaymentResult(ref);
        } catch (error) {
            if (!(error instanceof WaafiPayError)) console.error("WaafiPay HPP_GETTRANINFO failed:", error.message);
            result = { approved: false, status: "" };
        }
        const paidEnough = result.amount >= purchase.price && (!result.currency || String(result.currency).toUpperCase() === "USD");
        if (result.approved && paidEnough) {
            const now = new Date();
            const claimed = await coursePurchaseTable.findOneAndUpdate(
                { _id: purchase._id, status: "checkout" },
                {
                    status: "active", "payment.paidAt": now, "payment.amountPaid": result.amount, review: { reviewedAt: now, note: "Paid by card through WaafiPay" },
                    ...(result.transactionId && { "payment.gatewayTransactionId": result.transactionId, "payment.transactionId": `WP-${result.transactionId}` })
                },
                { returnDocument: "after" }
            ).populate("user", "email fullName firstName");
            if (claimed) {
                await financeAuditTable.create({ transaction: claimed._id, action: "updated", actor: req.user.id, before: { status: "checkout", course: claimed.course, amount: claimed.price }, after: { status: "active", course: claimed.course, amount: result.amount, method: "card" } });
                announceOwned(claimed, `We received your card payment of $${result.amount}.`);
            }
            return res.json(done);
        }
        const failed = req.body.result === "failure" || /declin|fail|cancel|expire|reject/i.test(result.status) || (result.approved && !paidEnough);
        if (failed) {
            await coursePurchaseTable.updateOne({ _id: purchase._id, status: "checkout" }, { status: "cancelled" });
            return res.json({ success: true, state: "failed", message: "The card payment was not completed. The course was not bought." });
        }
        return res.json({ success: true, state: "processing", message: "WaafiPay has not confirmed this payment yet." });
    } catch (error) {
        return serverError(res, error);
    }
};

// Tells the learner the course is theirs
const announceOwned = (purchase, how) => {
    const name = courseName(purchase.course);
    inform(purchase.user._id, { type: "payment", title: `The ${name} course is yours`, body: "Every lesson, no daily limit, and its certificate.", link: "/my-courses" });
    notify(purchase.user.email, `The ${name} course is yours`, [
        `Hello ${purchase.user.fullName || purchase.user.firstName},`, "",
        how,
        `You now own the ${name} course: every lesson, with no daily limit, and its certificate.`
    ]);
};

// Admin → Payments: confirm or reject a course purchase (called by review_payment for ids that are purchases)
export const reviewPurchase = async (req, res, purchase) => {
    const { decision } = req.body;
    const note = typeof req.body.note === "string" ? req.body.note.trim().slice(0, 500) : "";
    const before = { status: purchase.status, course: purchase.course, amount: purchase.price, method: purchase.payment?.method };
    purchase.review = { reviewedBy: req.account._id, reviewedAt: new Date(), note: note || undefined };
    const name = courseName(purchase.course);
    if (decision === "approve") {
        const received = receivedAmount(req.body.amountReceived, purchase.payment?.amountPaid ?? purchase.price, purchase.price);
        if (received.error) return res.status(400).json({ success: false, message: received.error });
        if (received.corrected && purchase.payment) { purchase.payment.amountClaimed = purchase.payment.amountPaid; purchase.payment.amountPaid = received.amount; }
        purchase.status = "active";
        await purchase.save();
        await financeAuditTable.create({ transaction: purchase._id, action: "updated", actor: req.account._id, before, after: { status: "active", course: purchase.course, amount: purchase.payment?.amountPaid || purchase.price, method: purchase.payment?.method } });
        announceOwned(purchase, `We confirmed your payment of $${purchase.price}.`);
        return res.json({ success: true, message: `${name} course unlocked`, data: { ...shapePurchase(purchase), user: purchase.user } });
    }
    purchase.status = "rejected";
    await purchase.save();
    await financeAuditTable.create({ transaction: purchase._id, action: "updated", actor: req.account._id, before, after: { ...before, status: "rejected" } });
    inform(purchase.user._id, { type: "payment", title: "We could not confirm your payment", body: note || "Please check the payment details and try again.", link: "/my-plan" });
    notify(purchase.user.email, "About your Samaale Academy payment", [
        `Hello ${purchase.user.fullName || purchase.user.firstName},`, "",
        `We could not confirm your payment for the ${name} course: ${purchase.payment?.phone ? describePayment(purchase.payment) : `$${purchase.price}`} (Somalia time).`,
        ...(note ? ["", `Note from the academy: ${note}`] : [])
    ]);
    return res.json({ success: true, message: "Payment rejected", data: { ...shapePurchase(purchase), user: purchase.user } });
};

