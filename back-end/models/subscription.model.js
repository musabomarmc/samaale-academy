import mongoose from "mongoose"

// A student's plan. Paid plans start as "pending" until an admin confirms the mobile-money payment.
const subscriptionSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
        plan: { type: String, required: true },
        status: {
            type: String,
            // checkout = a card payment was started on WaafiPay but has not been completed yet
            // refunded = an admin gave the money back; the plan ended
            enum: ["pending", "active", "rejected", "cancelled", "checkout", "refunded"],
            default: "pending"
        },
        amount: { type: Number, default: 0 },
        startsAt: Date,
        expiresAt: Date,
        // Free trial only: the course(s) the student chose
        trialCourses: { type: [String], default: undefined },
        // How the learner says they paid. EVC Plus confirmation SMS have no transaction ID, so a payment is
        // identified by the number it came from, the amount and the time shown in the SMS.
        payment: {
            method: String,
            phone: String,          // 9-digit local number, e.g. "612345678"
            paidAt: Date,           // the date and time in the SMS
            amountPaid: Number,         // the amount actually received (an admin may correct the learner's figure when confirming)
            amountClaimed: Number,      // what the learner said they sent, when it differed
            smsText: String,        // the confirmation message, if the learner pasted it
            transactionId: { type: String, trim: true }, // optional: only some services send one
            // Card payments through WaafiPay
            gatewayRef: String,           // our reference sent to WaafiPay
            gatewayTransactionId: String  // WaafiPay's transaction ID once approved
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
        },
        // When the learner was told the plan ends soon / has ended (each is sent once)
        reminders: {
            expiringAt: Date,
            expiredAt: Date
        }
    },
    {
        timestamps: true
    }
)

// A transaction ID can only be used for one request
subscriptionSchema.index({ "payment.transactionId": 1 }, { unique: true, partialFilterExpression: { "payment.transactionId": { $type: "string" } } });

const subscriptionTable = mongoose.model("subscriptions", subscriptionSchema)
export default subscriptionTable;
