import mongoose from "mongoose";

// A self-paced course bought on its own with one payment (that course, its lessons and its certificate).
// Independent of plans and Online course fees: a learner can have all three at once.
//   checkout = a card payment was started on WaafiPay · pending = mobile money waiting for an admin
//   active = owned · rejected · cancelled · refunded (money given back, access ended)
export const PURCHASE_STATUSES = ["checkout", "pending", "active", "rejected", "cancelled", "refunded"];

const coursePurchaseSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
        course: { type: String, required: true },              // "reactjs", "javascript"…
        price: { type: Number, required: true, min: 0 },       // USD at the time of purchase
        status: { type: String, enum: PURCHASE_STATUSES, default: "pending", index: true },
        payment: {
            method: String,
            phone: String,
            paidAt: Date,
            amountPaid: Number,         // the amount actually received (an admin may correct the learner's figure when confirming)
            amountClaimed: Number,      // what the learner said they sent, when it differed
            smsText: String,
            transactionId: { type: String, trim: true },
            gatewayRef: String,
            gatewayTransactionId: String
        },
        // A discount code used for this payment (utils/discounts.js)
        discount: {
            code: String,
            amountOff: Number,
            originalPrice: Number
        },
        // Money given back by an admin (status "refunded"): access ends; the finance report counts it as an expense
        refund: {
            amount: Number,
            reason: String,
            method: String,          // how the money went back: the same mobile money, card (WaafiPay dashboard), cash…
            at: Date,
            by: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
        },
        review: {
            reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
            reviewedAt: Date,
            note: String
        }
    },
    { timestamps: true }
);

// One purchase per learner and course that is owned or waiting
coursePurchaseSchema.index({ user: 1, course: 1 }, { unique: true, partialFilterExpression: { status: { $in: ["pending", "active"] } } });

const coursePurchaseTable = mongoose.model("course_purchases", coursePurchaseSchema);
export default coursePurchaseTable;
