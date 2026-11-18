import mongoose from "mongoose";

export const FINANCE_CATEGORIES = ["tuition", "registration", "admission", "examination", "subscriptions", "course-sale", "donation", "salary", "rent", "utilities", "internet", "materials", "maintenance", "transport", "other"];
export const FINANCE_METHODS = ["cash", "bank", "evc", "merchant", "zaad", "sahal", "edahab", "card", "other"];

const financeTransactionSchema = new mongoose.Schema({
    type: { type: String, enum: ["income", "expense"], required: true, index: true },
    category: { type: String, enum: FINANCE_CATEGORIES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    amount: { type: Number, required: true, min: 0.01 },
    occurredAt: { type: Date, required: true, index: true },
    method: { type: String, enum: FINANCE_METHODS, default: "cash" },
    reference: { type: String, default: "", trim: true, maxlength: 120 },
    counterparty: { type: String, default: "", trim: true, maxlength: 120 },
    course: { type: String, default: "", trim: true, maxlength: 120 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true }
}, { timestamps: true });

financeTransactionSchema.index({ type: 1, occurredAt: -1 });
export const financeTransactionTable = mongoose.model("finance_transactions", financeTransactionSchema);

const financeAuditSchema = new mongoose.Schema({
    transaction: { type: mongoose.Schema.Types.ObjectId, index: true },
    action: { type: String, enum: ["created", "updated", "deleted"], required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    before: mongoose.Schema.Types.Mixed,
    after: mongoose.Schema.Types.Mixed,
    // Why a recorded amount was deleted or changed (required for deletions and for changes to paid salaries)
    reason: { type: String, default: undefined, maxlength: 300 }
}, { timestamps: true });

financeAuditSchema.index({ createdAt: -1 });
export const financeAuditTable = mongoose.model("finance_audits", financeAuditSchema);

const financeBalanceSchema = new mongoose.Schema({
    key: { type: String, default: "academy", unique: true },
    cash: { type: Number, default: 0, min: 0 },
    bank: { type: Number, default: 0, min: 0 },
    asOf: { type: Date, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true }
}, { timestamps: true });

export const financeBalanceTable = mongoose.model("finance_balances", financeBalanceSchema);
