import crypto from "crypto";
import subscriptionTable from "../models/subscription.model.js";
import { financeAuditTable } from "../models/financeTransaction.model.js";
import videoViewTable from "../models/videoView.model.js";
import certificateTable from "../models/certificate.model.js";
import progressTable from "../models/progress.model.js";
import userTable from "../models/auth.model.js";
import applicationTable from "../models/application.model.js";
import onlineCourseTable from "../models/onlineCourse.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import { ownedCourses, ownsCourse, shapePurchase, reviewPurchase } from "./coursePurchase.controller.js";
import transporter from "../config/email.js";
import { inform, informAdmins } from "../utils/notify.js";
import { cardPaymentsEnabled, startCardPayment, cardPaymentResult, WaafiPayError } from "../config/waafipay.js";
import { readPaymentClaim, paymentAlreadyClaimed, ALREADY_CLAIMED, describePayment, somaliTime, receivedAmount } from "../utils/payments.js";
import { COURSE_IDS } from "../config/academics.js";
import { approvedVideo } from "./courseVideos.controller.js";
import { recordLessonOpened } from "./progress.controller.js";
import { staffCourse, countRealLessons } from "../utils/selfPacedCourses.js";
import {
    plans, planById, paymentMethods, paymentMethodName, PAYMENT_ACCOUNT_NAME, COURSE_LESSONS, COURSE_NAMES, coursePrices, todayKey, nextResetAt
} from "../config/plans.js";
import { serverError } from "../utils/http.js";
import { priceWithCode } from "../utils/discounts.js";

const DAY = 24 * 60 * 60 * 1000;
export { somaliTime };
const LESSON_ID_RE = /^[a-z0-9-]{1,100}$/i;


// Teachers and admins are never limited by plans
const isStaff = (user) => ["teacher", "admin"].includes(user?.role);

const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: [...lines, "", "Samaale Academy"].join("\n") })
        .catch((error) => console.error("Could not send email:", error.message));

// The plan covering this moment (renewals approved early start when the current one ends)
const currentSubscription = (userId, now = new Date()) =>
    subscriptionTable
        .findOne({ user: userId, status: "active", startsAt: { $lte: now }, expiresAt: { $gt: now } })
        .sort({ expiresAt: -1 });

const trialUsage = async (sub, userId) => {
    const plan = planById("trial");
    const day = todayKey();
    const videosToday = await videoViewTable.countDocuments({ user: userId, day });
    const coursesUsed = sub.trialCourses?.length || 0;
    return {
        videosToday,
        dailyLimit: plan.dailyVideoLimit,
        videosRemaining: Math.max(0, plan.dailyVideoLimit - videosToday),
        resetsAt: nextResetAt(),
        coursesUsed,
        courseLimit: plan.courseLimit,
        coursesRemaining: Math.max(0, plan.courseLimit - coursesUsed),
        trialCourses: sub.trialCourses || []
    };
};

export const shapeSubscription = (sub) => sub && {
    _id: sub._id,
    plan: sub.plan,
    planName: planById(sub.plan)?.name || sub.plan,
    status: sub.status,
    amount: sub.amount,
    startsAt: sub.startsAt,
    expiresAt: sub.expiresAt,
    payment: sub.payment?.method ? {
        method: sub.payment.method, phone: sub.payment.phone, paidAt: sub.payment.paidAt, amountPaid: sub.payment.amountPaid,
        smsText: sub.payment.smsText, transactionId: sub.payment.transactionId, gatewayTransactionId: sub.payment.gatewayTransactionId
    } : undefined,
    review: sub.review?.reviewedAt ? { reviewedAt: sub.review.reviewedAt, note: sub.review.note } : undefined,
    discount: sub.discount?.code ? { code: sub.discount.code, amountOff: sub.discount.amountOff, originalPrice: sub.discount.originalPrice } : undefined,
    refund: sub.refund?.at ? { amount: sub.refund.amount, reason: sub.refund.reason, method: sub.refund.method, at: sub.refund.at } : undefined,
    createdAt: sub.createdAt
};

// Everything the dashboard and course pages need to know about a student's access
const summaryFor = async (user) => {
    if (isStaff(user)) return { staff: true, unlimited: true };

    const now = new Date();
    const [current, upcoming, pending, recent, trialUsed, cardCheckout, owned, purchases, hadPlan] = await Promise.all([
        currentSubscription(user._id, now),
        subscriptionTable.find({ user: user._id, status: "active", startsAt: { $gt: now } }).sort({ startsAt: 1 }),
        subscriptionTable.find({ user: user._id, status: "pending" }).sort({ createdAt: -1 }),
        subscriptionTable.find({ user: user._id, status: { $in: ["active", "rejected"] } }).sort({ createdAt: -1 }).limit(10),
        subscriptionTable.exists({ user: user._id, plan: "trial" }),
        subscriptionTable.findOne({ user: user._id, status: "checkout", createdAt: { $gt: new Date(now - DAY) } }).sort({ createdAt: -1 }),
        ownedCourses(user._id),
        coursePurchaseTable.find({ user: user._id, status: { $in: ["pending", "active", "rejected"] } }).sort({ createdAt: -1 }).limit(20),
        subscriptionTable.exists({ user: user._id, plan: { $ne: "trial" }, status: "active" })
    ]);

    const plan = current && planById(current.plan);
    return {
        staff: false,
        unlimited: !!plan && plan.dailyVideoLimit === null && plan.courseLimit === null,
        current: current && {
            ...shapeSubscription(current),
            certificate: plan.certificate,
            materials: plan.materials,
            totalDays: plan.days
        },
        trial: current?.plan === "trial" ? await trialUsage(current, user._id) : undefined,
        // Paid access continues through renewals approved before expiry (a new paid plan starts after this)
        accessUntil: [current, ...upcoming]
            .filter((s) => s && s.plan !== "trial")
            .reduce((latest, s) => (!latest || s.expiresAt > latest ? s.expiresAt : latest), null),
        upcoming: upcoming.map(shapeSubscription),
        pending: pending.map(shapeSubscription),
        history: recent.map(shapeSubscription),
        trialAvailable: !trialUsed,
        // Had a paid plan before (now ended or still running)
        hadPlan: !!hadPlan,
        cardCheckout: cardCheckout ? { ref: cardCheckout.payment?.gatewayRef, planName: planById(cardCheckout.plan)?.name, amount: cardCheckout.amount, createdAt: cardCheckout.createdAt } : null,
        // Single courses bought one at a time (independent of plans)
        ownedCourses: owned,
        purchases: purchases.map(shapePurchase)
    };
};

// GET /api/plans (public)
export const list_plans = (req, res) => {
    res.json({
        success: true,
        data: {
            plans: plans(),
            coursePrices: coursePrices(),
            paymentMethods: paymentMethods(),
            accountName: PAYMENT_ACCOUNT_NAME(),
            cardPayments: cardPaymentsEnabled()
        }
    });
};

// GET /api/subscription/me
export const my_subscription = async (req, res) => {
    try {
        const user = await userTable.findById(req.user.id, "role");
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        return res.json({ success: true, data: await summaryFor(user) });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/subscription/trial  { course } — one free week per account. It starts only when the learner asks for it,
// on the course they chose (never by opening a lesson).
export const start_trial = async (req, res) => {
    const { course } = req.body;
    if (!COURSE_IDS.includes(course)) return res.status(400).json({ success: false, message: "Choose the course for your free trial" });
    try {
        const user = await userTable.findById(req.user.id, "role");
        if (isStaff(user)) return res.status(400).json({ success: false, message: "Teachers and admins already have full access" });
        if (await subscriptionTable.exists({ user: user._id, plan: "trial" })) {
            return res.status(400).json({ success: false, message: "You have already used your free trial" });
        }
        if (await currentSubscription(user._id)) {
            return res.status(400).json({ success: false, message: "You already have an active plan" });
        }

        const now = new Date();
        await subscriptionTable.create({
            user: user._id, plan: "trial", status: "active", amount: 0,
            startsAt: now, expiresAt: new Date(now.getTime() + planById("trial").days * DAY), trialCourses: [course]
        });
        return res.status(201).json({ success: true, message: `Your ${planById("trial").days}-day free trial of ${COURSE_NAMES[course]} has started`, data: await summaryFor(user) });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/subscription/request  { plan, method, phone, paidAt, amountPaid, smsText?, transactionId? }
// EVC Plus confirmation SMS carry no transaction ID: the admin matches the number, amount and time
// against the academy's mobile-money history before confirming.
export const request_plan = async (req, res) => {
    const plan = planById(req.body.plan);
    if (!plan || plan.price === 0) return res.status(400).json({ success: false, message: "Choose a paid plan" });

    try {
        const user = await userTable.findById(req.user.id, "role email fullName firstName");
        if (isStaff(user)) return res.status(400).json({ success: false, message: "Teachers and admins already have full access" });
        if (await subscriptionTable.exists({ user: user._id, status: "pending" })) {
            return res.status(400).json({ success: false, message: "You already have a payment waiting for confirmation" });
        }
        // A discount code changes what the learner pays (the server decides the price)
        const priced = await priceWithCode({ code: req.body.discountCode, kind: "plan", item: plan.id, price: plan.price, userId: user._id });
        if (priced.error) return res.status(400).json({ success: false, message: priced.error });
        const price = priced.price;
        if (price === 0) {
            const sub = new subscriptionTable({ user: user._id, plan: plan.id, status: "pending", amount: 0, discount: priced.discount, payment: { method: "discount", amountPaid: 0 }, review: { reviewedAt: new Date(), note: `Free with code ${priced.discount.code}` } });
            await activateSubscription(sub);
            inform(user._id, { type: "account", title: `Your ${plan.name} is active`, body: `Free with the code ${priced.discount.code}.`, link: "/my-plan" });
            return res.status(201).json({ success: true, message: `Your ${plan.name} is active — free with your discount code.`, data: shapeSubscription(sub) });
        }
        const { payment, error } = readPaymentClaim(req.body, {
            price,
            tooLittle: (sent) => `You sent ${sent}, but the ${plan.name} costs ${price}. Choose a plan that matches the amount, or contact us on WhatsApp.`
        });
        if (error) return res.status(400).json({ success: false, message: error });
        const { method, amountPaid, smsText } = payment;
        // The same payment (number + time) or reference cannot be claimed twice, for a plan or a course fee
        const claimed = await paymentAlreadyClaimed(payment);
        if (claimed) return res.status(409).json({ success: false, message: ALREADY_CLAIMED[claimed] });

        const sub = await subscriptionTable.create({ user: user._id, plan: plan.id, status: "pending", amount: price, payment, ...(priced.discount && { discount: priced.discount }) });

        notify(process.env.CONTACT_EMAIL || process.env.EMAIL, `[Payment] ${plan.name} — ${amountPaid} via ${method.toUpperCase()}`, [
            `${user.fullName || user.firstName} (${user.email}) says they paid for the ${plan.name} (${price}${priced.discount ? `, code ${priced.discount.code}: ${priced.discount.amountOff} off ${plan.price}` : ""}).`,
            `${method.toUpperCase()}: ${describePayment(payment)} (Somalia time)`,
            ...(smsText ? ["", "Their confirmation SMS:", smsText] : []),
            "",
            "Check your mobile-money history for this payment, then confirm or reject it in the admin dashboard → Payments."
        ]);
        informAdmins({ type: "account", title: `Payment to confirm: ${plan.name}`, body: `${user.fullName || user.firstName} · $${amountPaid} via ${method.toUpperCase()}`, link: "/admin/payments" });

        return res.status(201).json({
            success: true,
            message: "Payment submitted. Your plan starts as soon as an admin confirms it.",
            data: shapeSubscription(sub)
        });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ success: false, message: "This reference has already been used" });
        return serverError(res, error);
    }
};

// ---------- Card payments (Mastercard / Visa through WaafiPay) ----------

// POST /api/subscription/card  { plan } → { hppUrl }: opens WaafiPay's secure card page
export const start_card_payment = async (req, res) => {
    const plan = planById(req.body.plan);
    if (!cardPaymentsEnabled()) return res.status(503).json({ success: false, message: "Card payments are not available yet. Please pay by mobile money." });
    if (!plan || plan.price === 0) return res.status(400).json({ success: false, message: "Choose a paid plan" });

    try {
        const user = await userTable.findById(req.user.id, "role");
        if (isStaff(user)) return res.status(400).json({ success: false, message: "Teachers and admins already have full access" });
        if (await subscriptionTable.exists({ user: user._id, status: "pending" })) {
            return res.status(400).json({ success: false, message: "You already have a payment waiting for confirmation" });
        }
        // Only the latest card attempt counts (cancelled attempts give their discount-code use back)
        await subscriptionTable.updateMany({ user: user._id, status: "checkout" }, { status: "cancelled" });

        const priced = await priceWithCode({ code: req.body.discountCode, kind: "plan", item: plan.id, price: plan.price, userId: user._id });
        if (priced.error) return res.status(400).json({ success: false, message: priced.error });
        if (priced.price === 0) return res.status(400).json({ success: false, message: "With this code the plan is free: use “Get it free” instead of paying by card." });
        const sub = new subscriptionTable({ user: user._id, plan: plan.id, status: "checkout", amount: priced.price, ...(priced.discount && { discount: priced.discount }) });
        sub.payment = { method: "card", amountPaid: priced.price, gatewayRef: `SA-${sub._id}` };
        await sub.save();

        try {
            const { hppUrl } = await startCardPayment({ referenceId: sub.payment.gatewayRef, amount: priced.price, description: `Samaale Academy ${plan.name}` });
            return res.json({ success: true, data: { hppUrl, ref: sub.payment.gatewayRef } });
        } catch (error) {
            sub.status = "cancelled";
            await sub.save();
            console.error("WaafiPay HPP_PURCHASE failed:", error.message);
            return res.status(502).json({ success: false, message: "We could not open the card payment page. Please try again in a moment, or pay by mobile money." });
        }
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/subscription/card/verify  { ref, result? }
// Asks WaafiPay directly whether the payment was approved; what the browser reports is never trusted.
export const verify_card_payment = async (req, res) => {
    const ref = String(req.body.ref || "");
    try {
        const sub = await subscriptionTable.findOne({ "payment.gatewayRef": ref, user: req.user.id });
        if (!sub) return res.status(404).json({ success: false, message: "Payment not found" });
        const plan = planById(sub.plan);
        if (sub.status === "active") return res.json({ success: true, state: "approved", data: shapeSubscription(sub) });
        if (sub.status !== "checkout") return res.json({ success: true, state: "failed", message: "This card payment was not completed." });

        let result;
        try {
            result = await cardPaymentResult(ref);
        } catch (error) {
            // WaafiPay has no record yet (the page was closed, or it is still processing)
            if (!(error instanceof WaafiPayError)) console.error("WaafiPay HPP_GETTRANINFO failed:", error.message);
            result = { approved: false, status: "" };
        }

        const paidEnough = result.amount >= sub.amount && (!result.currency || String(result.currency).toUpperCase() === "USD");
        if (result.approved && paidEnough) {
            const before = { status: sub.status, plan: sub.plan, amount: sub.amount };
            // Claim it atomically, so two checks at the same time cannot start the plan twice
            const claimed = await subscriptionTable.findOneAndUpdate(
                { _id: sub._id, status: "checkout" },
                { status: "pending", "payment.paidAt": new Date(), "payment.amountPaid": result.amount, ...(result.transactionId && { "payment.gatewayTransactionId": result.transactionId, "payment.transactionId": `WP-${result.transactionId}` }) },
                { returnDocument: "after" }
            ).populate("user", "email fullName firstName");
            if (!claimed) return res.json({ success: true, state: "approved", data: shapeSubscription(await subscriptionTable.findById(sub._id)) });

            claimed.review = { reviewedAt: new Date(), note: "Paid by card through WaafiPay" };
            await activateSubscription(claimed);
            await financeAuditTable.create({ transaction: claimed._id, action: "updated", actor: req.user.id, before, after: { status: "active", plan: claimed.plan, amount: result.amount, method: "card" } });
            notify(claimed.user.email, `Your ${plan.name} is active`, [
                `Hello ${claimed.user.fullName || claimed.user.firstName},`,
                "",
                `We received your card payment of $${result.amount}. Your ${plan.name} runs until ${claimed.expiresAt.toUTCString()}.`
            ]);
            notify(process.env.CONTACT_EMAIL || process.env.EMAIL, `[Card payment] ${plan.name} — $${result.amount}`, [
                `${claimed.user.fullName || claimed.user.firstName} (${claimed.user.email}) paid by card through WaafiPay.`,
                `WaafiPay transaction ${result.transactionId || "-"}, reference ${ref}. The plan was activated automatically.`
            ]);
            return res.json({ success: true, state: "approved", message: `Your ${plan.name} is active.`, data: shapeSubscription(claimed) });
        }

        const failed = req.body.result === "failure" || /declin|fail|cancel|expire|reject/i.test(result.status) || (result.approved && !paidEnough);
        if (failed) {
            await subscriptionTable.updateOne({ _id: sub._id, status: "checkout" }, { status: "cancelled" });
            return res.json({ success: true, state: "failed", message: "The card payment was not completed. No plan was started." });
        }
        return res.json({ success: true, state: "processing", message: "WaafiPay has not confirmed this payment yet." });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/subscription/request/:id — withdraw your own pending request
export const cancel_request = async (req, res) => {
    try {
        const sub = await subscriptionTable.findOneAndUpdate(
            { _id: req.params.id, user: req.user.id, status: "pending" },
            { status: "cancelled", $unset: { "payment.transactionId": 1 } },
            { returnDocument: "after" }
        );
        if (!sub) return res.status(404).json({ success: false, message: "No pending request found" });
        return res.json({ success: true, message: "Request cancelled" });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/subscription/trial/course  { course } — add another course to the free trial, while it has room (when the
// trial allows more than one course). Like starting the trial, this is always the learner's choice.
export const add_trial_course = async (req, res) => {
    const { course } = req.body;
    if (!COURSE_IDS.includes(course)) return res.status(400).json({ success: false, message: "Unknown course or lesson" });
    try {
        const sub = await currentSubscription(req.user.id);
        if (sub?.plan !== "trial") return res.status(400).json({ success: false, message: "You don't have a free trial running" });
        const limit = planById("trial").courseLimit;
        const claimed = await subscriptionTable.findOneAndUpdate(
            { _id: sub._id, [`trialCourses.${limit - 1}`]: { $exists: false } },
            { $addToSet: { trialCourses: course } },
            { returnDocument: "after" }
        );
        if (!claimed?.trialCourses.includes(course)) return res.status(400).json({ success: false, message: "Your free trial has no room for another course" });
        return res.json({ success: true, message: `${COURSE_NAMES[course]} added to your free trial` });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/subscription/access  { course, lessonId } — called whenever a student opens a lesson.
// When the lesson may be opened, `video` is the address of its admin-approved uploaded video (or null).
export const check_access = async (req, res) => {
    const { course, lessonId } = req.body;
    // An allowed lesson is recorded as opened: only then can it later be marked done (progress.controller.js)
    const allow = async (extra = {}) => {
        await recordLessonOpened(req.user.id, course, lessonId);
        return res.json({ success: true, allowed: true, video: await approvedVideo(course, lessonId), ...extra });
    };
    if (!LESSON_ID_RE.test(lessonId || "")) return res.status(400).json({ success: false, message: "Unknown course or lesson" });
    if (!COURSE_IDS.includes(course)) {
        // teachers and admins can preview a created course (and its videos) before it is published
        const viewer = await userTable.findById(req.user.id, "role").catch(() => null);
        if (isStaff(viewer) && await staffCourse(course)) return allow();
        return res.status(400).json({ success: false, message: "Unknown course or lesson" });
    }

    try {
        const user = await userTable.findById(req.user.id, "role");
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        if (isStaff(user)) return allow();
        // A self-paced course set to $0 by an admin is open to every learner without a purchase.
        if (coursePrices()[course] === 0) return allow({ owned: true, free: true });
        // A course bought on its own: every lesson, no daily limit, whatever the plan
        if (await ownsCourse(user._id, course)) return allow({ owned: true });

        const sub = await currentSubscription(user._id);
        if (!sub) {
            const [trialUsed, hadPlan] = await Promise.all([
                subscriptionTable.exists({ user: user._id, plan: "trial" }),
                subscriptionTable.exists({ user: user._id, plan: { $ne: "trial" }, status: "active" })
            ]);
            // A plan that ended is reported as such; the free trial is only ever started by the learner
            if (hadPlan) return res.json({ success: true, allowed: false, reason: "PLAN_ENDED", trialAvailable: !trialUsed });
            return res.json({ success: true, allowed: false, reason: trialUsed ? "NO_PLAN" : "TRIAL_AVAILABLE" });
        }

        const plan = planById(sub.plan);
        if (plan.dailyVideoLimit === null && plan.courseLimit === null) return allow();

        // Free trial: only the course(s) the learner chose. Opening another course never adds it by itself:
        // with room left they are asked (TRIAL_CHOOSE_COURSE), otherwise it is outside the trial.
        if (!sub.trialCourses?.includes(course)) {
            const room = (sub.trialCourses?.length || 0) < plan.courseLimit;
            return res.json({ success: true, allowed: false, reason: room ? "TRIAL_CHOOSE_COURSE" : "TRIAL_COURSE_LIMIT", usage: await trialUsage(sub, user._id) });
        }

        // Re-opening a lesson already counted today is free
        const day = todayKey();
        const seen = await videoViewTable.exists({ user: user._id, day, course, lessonId });
        if (!seen) {
            const today = await videoViewTable.countDocuments({ user: user._id, day });
            if (today >= plan.dailyVideoLimit) {
                return res.json({ success: true, allowed: false, reason: "DAILY_LIMIT", usage: await trialUsage(sub, user._id) });
            }
            await videoViewTable.create({ user: user._id, day, course, lessonId }).catch((error) => {
                if (error.code !== 11000) throw error; // the same lesson opened twice at once
            });
        }
        return allow({ usage: await trialUsage(sub, user._id) });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- Certificates ----------

const shapeCertificate = (cert) => ({
    code: cert.code,
    course: cert.course,
    courseName: cert.courseName || COURSE_NAMES[cert.course] || cert.course,
    online: cert.course.startsWith("online-"),
    name: cert.name,
    issuedAt: cert.issuedAt
});

// GET /api/certificates
export const my_certificates = async (req, res) => {
    try {
        const certs = await certificateTable.find({ user: req.user.id }).sort({ issuedAt: -1 });
        return res.json({ success: true, data: certs.map(shapeCertificate) });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/certificates/:course — issue (or return) the certificate for a finished course
export const issue_certificate = async (req, res) => {
    const { course } = req.params;
    const online = /^online-([a-f0-9]{24})$/.exec(course);
    if (online) return issueOnlineCertificate(req, res, course, online[1]);
    if (!COURSE_IDS.includes(course)) return res.status(404).json({ success: false, message: "Unknown course" });

    try {
        const existing = await certificateTable.findOne({ user: req.user.id, course });
        if (existing) return res.json({ success: true, data: shapeCertificate(existing) });

        const user = await userTable.findById(req.user.id, "role fullName firstName lastName");
        const progress = await progressTable.findOne({ user: req.user.id, course });
        // only lessons the course has today count (not removed lessons or made-up ids)
        const done = countRealLessons(course, progress?.completedLessons);
        if (done < COURSE_LESSONS[course]) {
            return res.status(400).json({ success: false, message: `Finish all ${COURSE_LESSONS[course]} lessons first (${done} done)` });
        }

        if (!isStaff(user) && !(await ownsCourse(user._id, course))) {
            const sub = await currentSubscription(user._id);
            if (!sub || !planById(sub.plan).certificate) {
                return res.status(403).json({ success: false, code: "PLAN_REQUIRED", message: "Certificates are included with any paid plan or a bought course" });
            }
        }

        const part = () => crypto.randomBytes(2).toString("hex").toUpperCase();
        const cert = await certificateTable.create({
            user: user._id,
            course,
            code: `SA-${part()}-${part()}`,
            name: user.fullName || [user.firstName, user.lastName].filter(Boolean).join(" ")
        });
        return res.status(201).json({ success: true, data: shapeCertificate(cert) });
    } catch (error) {
        return serverError(res, error);
    }
};

const certificateCode = () => {
    const part = () => crypto.randomBytes(2).toString("hex").toUpperCase();
    return `SA-${part()}-${part()}`;
};

// Online courses: the certificate is earned once a teacher or admin marks the student's enrollment as completed
// (and the course fee is settled). No plan is needed.
const issueOnlineCertificate = async (req, res, course, courseId) => {
    try {
        const existing = await certificateTable.findOne({ user: req.user.id, course });
        if (existing) return res.json({ success: true, data: shapeCertificate(existing) });
        const enrollment = await applicationTable.findOne({ course: courseId, student: req.user.id, status: { $in: ["approved", "completed"] } }, "status fee").lean();
        if (!enrollment) return res.status(404).json({ success: false, message: "You are not enrolled in this course" });
        if (["unpaid", "pending"].includes(enrollment.fee?.status)) return res.status(403).json({ success: false, code: "FEE_DUE", message: "Pay the course fee first" });
        if (enrollment.status !== "completed") {
            return res.status(400).json({ success: false, code: "NOT_COMPLETED", message: "Your certificate is ready once your teacher marks the course as completed" });
        }
        const [user, onlineCourse] = await Promise.all([
            userTable.findById(req.user.id, "fullName firstName lastName"),
            onlineCourseTable.findById(courseId, "title").lean()
        ]);
        const cert = await certificateTable.create({
            user: user._id, course, courseName: onlineCourse?.title || "Online course", code: certificateCode(),
            name: user.fullName || [user.firstName, user.lastName].filter(Boolean).join(" ")
        });
        return res.status(201).json({ success: true, data: shapeCertificate(cert) });
    } catch (error) {
        if (error.code === 11000) return res.json({ success: true, data: shapeCertificate(await certificateTable.findOne({ user: req.user.id, course })) });
        return serverError(res, error);
    }
};

// GET /api/public/certificates/:code — anyone can verify a certificate
export const verify_certificate = async (req, res) => {
    try {
        const cert = await certificateTable.findOne({ code: String(req.params.code).toUpperCase() });
        if (!cert) return res.status(404).json({ success: false, message: "No certificate with this code" });
        return res.json({ success: true, data: shapeCertificate(cert) });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- Admin: payments ----------

// GET /api/admin/payments?status=pending — plan payments and single-course purchases together
export const list_payments = async (req, res) => {
    const status = ["pending", "active", "rejected", "refunded"].includes(req.query.status) ? req.query.status : "pending";
    const people = "fullName firstName lastName email avatar student.studentId";
    const order = { createdAt: status === "pending" ? 1 : -1 };
    try {
        const [subs, purchases, pendingPlans, pendingCourses, planRevenue, courseRevenue] = await Promise.all([
            subscriptionTable.find({ status, plan: { $ne: "trial" } }).sort(order).limit(100).populate("user", people),
            coursePurchaseTable.find({ status }).sort(order).limit(100).populate("user", people),
            subscriptionTable.countDocuments({ status: "pending" }),
            coursePurchaseTable.countDocuments({ status: "pending" }),
            subscriptionTable.aggregate([{ $match: { status: "active", plan: { $ne: "trial" } } }, { $group: { _id: null, total: { $sum: { $ifNull: ["$payment.amountPaid", "$amount"] } } } }]),
            coursePurchaseTable.aggregate([{ $match: { status: "active" } }, { $group: { _id: null, total: { $sum: { $ifNull: ["$payment.amountPaid", "$price"] } } } }])
        ]);
        const rows = [
            ...subs.map((s) => ({ ...shapeSubscription(s), kind: "plan", user: s.user, methodName: paymentMethodName(s.payment?.method) })),
            ...purchases.map((p) => ({ ...shapePurchase(p), user: p.user, methodName: paymentMethodName(p.payment?.method) }))
        ].sort((a, b) => (a.createdAt - b.createdAt) * order.createdAt).slice(0, 100);
        return res.json({
            success: true,
            data: rows,
            pending: pendingPlans + pendingCourses,
            revenue: (planRevenue[0]?.total || 0) + (courseRevenue[0]?.total || 0)
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// Starts a paid plan once its payment is confirmed (by an admin, or by WaafiPay for card payments).
// Renewing a paid plan before expiry: the new plan starts when the paid access ends.
// Upgrading from the free trial: the paid plan starts now and the trial ends.
export const activateSubscription = async (sub) => {
    const plan = planById(sub.plan);
    const userId = sub.user._id || sub.user;
    const now = new Date();
    const latest = await subscriptionTable
        .findOne({ user: userId, status: "active", plan: { $ne: "trial" }, expiresAt: { $gt: now } })
        .sort({ expiresAt: -1 });
    sub.startsAt = latest ? latest.expiresAt : now;
    if (!latest) {
        await subscriptionTable.updateMany({ user: userId, plan: "trial", status: "active", expiresAt: { $gt: now } }, { expiresAt: now });
    }
    sub.expiresAt = new Date(sub.startsAt.getTime() + plan.days * DAY);
    sub.status = "active";
    await sub.save();
    return sub;
};

// PATCH /api/admin/payments/:id  { decision: "approve" | "reject", note?, amountReceived? }
export const review_payment = async (req, res) => {
    const { decision, note } = req.body;
    if (!["approve", "reject"].includes(decision)) {
        return res.status(400).json({ success: false, message: "Decision must be approve or reject" });
    }

    try {
        const sub = await subscriptionTable.findOne({ _id: req.params.id, status: "pending" }).populate("user", "email fullName firstName");
        if (!sub) {
            const purchase = await coursePurchaseTable.findOne({ _id: req.params.id, status: "pending" }).populate("user", "email fullName firstName");
            if (purchase) return reviewPurchase(req, res, purchase);
            return res.status(404).json({ success: false, message: "No pending payment with this id" });
        }
        const plan = planById(sub.plan);
        const auditBefore = { status: sub.status, plan: sub.plan, amount: sub.amount, method: sub.payment?.method };
        if (decision === "approve") {
            const received = receivedAmount(req.body.amountReceived, sub.payment?.amountPaid ?? sub.amount, sub.amount);
            if (received.error) return res.status(400).json({ success: false, message: received.error });
            if (received.corrected && sub.payment) { sub.payment.amountClaimed = sub.payment.amountPaid; sub.payment.amountPaid = received.amount; }
        }

        sub.review = { reviewedBy: req.account._id, reviewedAt: new Date(), note: note?.trim() || undefined };

        if (decision === "approve") await activateSubscription(sub);
        else {
            sub.status = "rejected";
            await sub.save();
        }
        await financeAuditTable.create({ transaction: sub._id, action: "updated", actor: req.account._id, before: auditBefore, after: { status: sub.status, plan: sub.plan, amount: sub.payment?.amountPaid || sub.amount, method: sub.payment?.method } });

        notify(sub.user.email, decision === "approve" ? `Your ${plan.name} is active` : "About your Samaale Academy payment", [
            `Hello ${sub.user.fullName || sub.user.firstName},`,
            "",
            decision === "approve"
                ? `We confirmed your payment of $${sub.amount}. Your ${plan.name} runs until ${sub.expiresAt.toUTCString()}.`
                : `We could not confirm your payment for the ${plan.name}: ${describePayment(sub.payment)} (Somalia time).`,
            ...(note ? ["", `Note from the academy: ${note}`] : [])
        ]);

        inform(sub.user._id, decision === "approve"
            ? { type: "account", title: `Your ${plan.name} is active`, body: `Payment of $${sub.amount} confirmed.`, link: "/my-plan" }
            : { type: "account", title: "We could not confirm your payment", body: note?.trim() || "Please check the payment details and try again.", link: "/my-plan" });
        return res.json({
            success: true,
            message: decision === "approve" ? `${plan.name} activated` : "Payment rejected",
            data: { ...shapeSubscription(sub), kind: "plan", user: sub.user }
        });
    } catch (error) {
        return serverError(res, error);
    }
};
