// Discount codes at checkout: the server alone decides the price (the browser only shows a preview).
//   const priced = await priceWithCode({ code, kind: "plan", item: "monthly", price: 10, userId });
//   if (priced.error) → 400 with priced.error
//   priced.price      → what the learner pays (0 = free, no payment needed)
//   priced.discount   → { code, amountOff, originalPrice } to store on the payment, or null without a code
import discountCodeTable from "../models/discountCode.model.js";
import subscriptionTable from "../models/subscription.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";

// A payment "uses" its code while it is waiting, done, being paid by card, or refunded (a refund does not give the use back)
const USING = ["pending", "active", "checkout", "refunded"];
export const normalizeCode = (code) => (typeof code === "string" ? code.trim().toUpperCase().replace(/\s+/g, "") : "");
const CODE_RE = /^[A-Z0-9_-]{3,30}$/;
const cents = (n) => Math.round(n * 100) / 100;

// How many payments use this code (all learners, or one learner)
export const usesOf = async (code, userId) => {
    const filter = { "discount.code": code, status: { $in: USING }, ...(userId && { user: userId }) };
    const [plans, courses] = await Promise.all([subscriptionTable.countDocuments(filter), coursePurchaseTable.countDocuments(filter)]);
    return plans + courses;
};

export const priceWithCode = async ({ code: raw, kind, item, price, userId }) => {
    const code = normalizeCode(raw);
    if (!code) return { price, discount: null };
    const invalid = { error: "This discount code is not valid" };
    if (!CODE_RE.test(code)) return invalid;

    const coupon = await discountCodeTable.findOne({ code }).lean();
    const now = new Date();
    if (!coupon || !coupon.active) return invalid;
    if (coupon.startsAt && coupon.startsAt > now) return { error: "This discount code is not active yet" };
    if (coupon.expiresAt && coupon.expiresAt < now) return { error: "This discount code has expired" };
    const scope = kind === "plan" ? "plans" : "courses";
    if (coupon.appliesTo !== "all" && coupon.appliesTo !== scope) return { error: kind === "plan" ? "This code is for single courses, not plans" : "This code is for plans, not single courses" };
    if (coupon.items?.length && !coupon.items.includes(item)) return { error: kind === "plan" ? "This code does not apply to this plan" : "This code does not apply to this course" };
    if (userId && await usesOf(code, userId)) return { error: "You have already used this discount code" };
    if (coupon.maxUses && await usesOf(code) >= coupon.maxUses) return { error: "This discount code has been used up" };

    const off = coupon.percentOff ? cents(price * coupon.percentOff / 100) : Math.min(price, coupon.amountOff || 0);
    const final = Math.max(0, cents(price - off));
    return {
        price: final,
        discount: { code, amountOff: cents(price - final), originalPrice: price },
        label: coupon.percentOff ? `${coupon.percentOff}% off` : `$${coupon.amountOff} off`,
        description: coupon.description
    };
};
