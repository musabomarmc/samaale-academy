import subscriptionTable from "../models/subscription.model.js";
import applicationTable from "../models/application.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import { paymentMethods } from "../config/plans.js";

// Mobile-money payments a learner says they made (plans, single courses and Online course fees).
// EVC Plus confirmation SMS carry no transaction ID: the admin matches the number, amount and time
// against the academy's mobile-money history before confirming.

const DAY = 24 * 60 * 60 * 1000;
const TRANSACTION_RE = /^[A-Za-z0-9-]{4,40}$/;
const PAYMENT_WINDOW = 14 * DAY; // how old a payment can be when it is submitted

// "+252 61 234 5678", "0612345678" or "612345678" → "612345678" (null if it is not a 9-digit Somali mobile number)
export const localNumber = (phone = "") => {
    const digits = String(phone).replace(/\D/g, "").replace(/^(00)?252/, "").replace(/^0/, "");
    return /^\d{9}$/.test(digits) ? digits : null;
};

// Payment times are shown in Somalia time, as in the SMS
export const somaliTime = (date) =>
    new Date(date).toLocaleString("en-GB", { timeZone: "Africa/Mogadishu", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const describePayment = (p) =>
    `$${p.amountPaid ?? "?"} from +252 ${p.phone} on ${p.paidAt ? somaliTime(p.paidAt) : "?"}${p.transactionId ? ` (reference ${p.transactionId})` : ""}`;

/**
 * Checks { method, phone, paidAt, amountPaid, smsText?, transactionId? } against the price.
 * `tooLittle(amountPaid)` words the message when less than the price was sent.
 * Returns { payment } or { error }.
 */
export const readPaymentClaim = (body, { price, tooLittle }) => {
    const method = body.method;
    const phone = localNumber(body.phone);
    const paidAt = new Date(body.paidAt);
    const amountPaid = Math.round(Number(body.amountPaid) * 100) / 100;
    const smsText = typeof body.smsText === "string" ? body.smsText.trim().slice(0, 600) : "";
    const transactionId = typeof body.transactionId === "string" ? body.transactionId.trim().toUpperCase() : "";
    const now = Date.now();

    // only methods switched on now (Online → Settings)
    const active = paymentMethods();
    if (!active.some((m) => m.id === method)) return { error: `Choose how you paid (${active.map((m) => m.name).join(", ") || "no payment number is switched on"})` };
    if (!phone) return { error: "Enter the 9-digit number you paid from, for example 61 234 5678" };
    if (isNaN(paidAt)) return { error: "Enter the date and time of your payment. You will find them in the confirmation SMS." };
    if (paidAt.getTime() > now + 10 * 60 * 1000) return { error: "The payment time cannot be in the future. Check the date and time in your SMS." };
    if (paidAt.getTime() < now - PAYMENT_WINDOW) return { error: "This payment is more than 14 days old. Please contact us on WhatsApp and we will help you." };
    if (!(amountPaid > 0)) return { error: "Enter the amount you sent" };
    if (amountPaid < price) return { error: tooLittle(amountPaid) };
    if (transactionId && !TRANSACTION_RE.test(transactionId)) return { error: "The reference should be 4–40 letters or numbers" };

    return { payment: { method, phone, paidAt, amountPaid, smsText: smsText || undefined, transactionId: transactionId || undefined } };
};

// The same payment (number + time) or reference cannot pay for two things (a plan, a course and a course fee, or twice).
// Returns "payment", "reference" or null.
export const paymentAlreadyClaimed = async ({ method, phone, paidAt, transactionId }) => {
    const plan = { status: { $in: ["pending", "active"] } };
    const fee = { "fee.status": { $in: ["pending", "paid"] } };
    const samePayment = { "payment.method": method, "payment.phone": phone, "payment.paidAt": paidAt };
    const [samePlan, sameCourse, sameFee, refPlan, refCourse, refFee] = await Promise.all([
        subscriptionTable.exists({ ...plan, ...samePayment }),
        coursePurchaseTable.exists({ ...plan, ...samePayment }),
        applicationTable.exists({ $or: [
            { ...fee, "fee.payment.method": method, "fee.payment.phone": phone, "fee.payment.paidAt": paidAt },
            // earlier months of a monthly course fee
            { feeHistory: { $elemMatch: { "payment.method": method, "payment.phone": phone, "payment.paidAt": paidAt } } },
            // installments already confirmed (a partial payment leaves the fee unpaid, but its payment is used)
            { "fee.payments": { $elemMatch: { method, phone, sentAt: paidAt } } },
            { "feeHistory.payments": { $elemMatch: { method, phone, sentAt: paidAt } } }
        ] }),
        transactionId && subscriptionTable.exists({ "payment.transactionId": transactionId }),
        transactionId && coursePurchaseTable.exists({ ...plan, "payment.transactionId": transactionId }),
        transactionId && applicationTable.exists({ $or: [{ ...fee, "fee.payment.transactionId": transactionId }, { "feeHistory.payment.transactionId": transactionId }] })
    ]);
    return samePlan || sameCourse || sameFee ? "payment" : refPlan || refCourse || refFee ? "reference" : null;
};

export const ALREADY_CLAIMED = {
    payment: "This payment has already been submitted",
    reference: "This reference has already been used"
};

// What an admin found in the mobile-money history when confirming a plan or course payment (the learner's own figure
// is the default). Less than the price cannot unlock it: the admin rejects it and tells the learner what is missing.
export const receivedAmount = (typed, claimed, price) => {
    if (typed === undefined || typed === null || typed === "") return { amount: claimed, corrected: false };
    const amount = Math.round(Number(typed) * 100) / 100;
    if (!(amount > 0 && amount <= 100000)) return { error: "Enter the amount that was received" };
    if (Math.round(amount * 100) < Math.round(Number(price || 0) * 100)) return { error: `Less than the price ($${price}) was received. Reject the payment and tell the learner how much is missing.` };
    return { amount, corrected: Math.round(amount * 100) !== Math.round(Number(claimed || 0) * 100) };
};
