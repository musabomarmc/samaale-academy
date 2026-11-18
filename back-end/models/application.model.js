import mongoose from "mongoose";

// A student's application to an Online course. Approved applications are the course's enrolled students.
export const FEE_STATUSES = ["none", "unpaid", "pending", "paid", "waived"];
// The classroom stays locked while the fee is in one of these
export const FEE_DUE = ["unpaid", "pending"];

const fileSchema = new mongoose.Schema({ filename: String, originalName: String, mimeType: String, size: Number }, { _id: false });

const applicationSchema = new mongoose.Schema(
    {
        // Short, readable ID for searching and for the student, e.g. "APP-48213"
        code: { type: String, required: true, unique: true },
        course: { type: mongoose.Schema.Types.ObjectId, ref: "online_courses", required: true, index: true },
        student: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
        // pending → approved (enrolled) → completed; or rejected / withdrawn; dropped = removed from the course
        status: { type: String, enum: ["pending", "approved", "rejected", "withdrawn", "dropped", "completed"], default: "pending", index: true },
        phone: String,
        previousEducation: String,
        motivation: String,
        documents: { type: [fileSchema], default: [] },
        // Set when an enrolled student is removed, moved or completed
        change: {
            by: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
            at: Date,
            note: String
        },
        // The student's rating of the course and its teachers (1–5)
        feedback: {
            rating: { type: Number, min: 1, max: 5 },
            comment: String,
            at: Date
        },
        review: {
            reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
            reviewedAt: Date,
            note: String
        },
        // This month's course fee, set when the application is approved. The classroom opens once it is paid (or waived).
        //   none = free course · unpaid → pending (payment sent, waiting for an admin) → paid · waived
        // Fees are monthly: when a paid month ends, it moves to feeHistory and the next month's fee is due.
        // Applications approved before course fees existed have no fee and are treated as settled.
        fee: {
            status: { type: String, enum: FEE_STATUSES },
            amount: Number,                 // USD
            paidAmount: { type: Number, default: 0 },
            payments: { type: [{ _id: false, amount: Number, method: String, paidAt: Date, reference: String, phone: String, sentAt: Date, recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" } }], default: [] },
            // Money given back for this month (Finance counts each one as an expense on its day); paidAmount goes down by it
            refunds: { type: [{ _id: false, amount: Number, method: String, reason: String, at: Date, by: { type: mongoose.Schema.Types.ObjectId, ref: "users" } }], default: [] },
            period: {                       // the month this fee covers
                number: Number,             // 1 = first month of the course
                start: Date,
                end: Date,
                last: Boolean               // the course ends with this month: no fee after it
            },
            payment: {
                method: String,             // evc, merchant, zaad, sahal, edahab, card, cash, bank
                phone: String,
                paidAt: Date,               // the time in the SMS (or of the card / cash payment)
                amountPaid: Number,
                amountClaimed: Number,      // what the student said they sent, when the admin confirmed a different amount
                smsText: String,
                transactionId: { type: String, trim: true },
                gatewayRef: String,         // card payments through WaafiPay
                gatewayTransactionId: String
            },
            checkoutRef: String,            // a card payment started on WaafiPay and not finished yet
            submittedAt: Date,
            paidAt: Date,                   // when the payment was confirmed
            review: {
                by: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
                at: Date,
                note: String
            },
            remindedAt: Date                // last "your fee is still due" reminder
        },
        // Months already settled (paid or waived), oldest first
        feeHistory: {
            type: [{
                _id: false,
                period: { number: Number, start: Date, end: Date },
                status: { type: String, enum: ["paid", "waived"] },
                amount: Number,
                paidAt: Date,
                payment: { method: String, phone: String, paidAt: Date, amountPaid: Number, transactionId: String },
                payments: { type: [{ _id: false, amount: Number, method: String, paidAt: Date, reference: String, phone: String, sentAt: Date, recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" } }], default: [] },
                refunds: { type: [{ _id: false, amount: Number, method: String, reason: String, at: Date, by: { type: mongoose.Schema.Types.ObjectId, ref: "users" } }], default: [] },
                review: { by: { type: mongoose.Schema.Types.ObjectId, ref: "users" }, at: Date, note: String }
            }],
            default: []
        }
    },
    { timestamps: true }
);

applicationSchema.index({ "fee.status": 1 });
applicationSchema.index({ "fee.period.end": 1 });

// One active application per student per course
applicationSchema.index({ course: 1, student: 1 }, { unique: true, partialFilterExpression: { status: { $in: ["pending", "approved"] } } });

const applicationTable = mongoose.model("online_applications", applicationSchema);
export default applicationTable;
