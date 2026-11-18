import mongoose from "mongoose";

// A teacher's salary for one month of the Online program. One record per teacher per month.
export const PAYMENT_STATUSES = ["pending", "paid", "delayed"];
export const PAYOUT_METHODS = ["evc", "zaad", "sahal", "edahab", "bank", "cash"];

const teacherPaymentSchema = new mongoose.Schema(
    {
        teacher: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
        month: { type: String, required: true, match: /^\d{4}-\d{2}$/ },   // "2026-10"
        amount: { type: Number, required: true, min: 0 },                  // USD
        status: { type: String, enum: PAYMENT_STATUSES, default: "pending" },
        method: { type: String, enum: [...PAYOUT_METHODS, ""], default: "" },
        reference: { type: String, default: "" },                          // transaction ID or receipt number
        paidAt: Date,
        note: { type: String, default: "" },
        // How the month's pay was worked out when the record was saved (utils/teacherPay.js → payFor):
        // { salary, courses: [{ course, title, type, amount, income?, students?, earned }], total }
        breakdown: { type: mongoose.Schema.Types.Mixed, default: undefined },
        recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

teacherPaymentSchema.index({ teacher: 1, month: 1 }, { unique: true });

const teacherPaymentTable = mongoose.model("online_teacher_payments", teacherPaymentSchema);
export default teacherPaymentTable;
