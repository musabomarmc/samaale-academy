import mongoose from "mongoose";

// A self-paced course bought on its own with one payment (that course, its lessons and its certificate).
// Independent of plans and Online course fees: a learner can have all three at once.
//   checkout = a card payment was started on WaafiPay · pending = mobile money waiting for an admin
//   active = owned · rejected · cancelled
export const PURCHASE_STATUSES = ["checkout", "pending", "active", "rejected", "cancelled"];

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
            amountPaid: Number,
            smsText: String,
            transactionId: { type: String, trim: true },
            gatewayRef: String,
            gatewayTransactionId: String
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
