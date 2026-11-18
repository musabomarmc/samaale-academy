import mongoose from "mongoose";

// A discount code that admins create (Admin → Discount codes) and learners type at checkout.
// Either percentOff (1–100) or amountOff (USD) is set. Uses are counted from the payments that carry the code
// (utils/discounts.js), so a rejected or cancelled payment gives its use back automatically.
export const DISCOUNT_SCOPES = ["all", "plans", "courses"];

const discountCodeSchema = new mongoose.Schema(
    {
        code: { type: String, required: true, unique: true, uppercase: true, trim: true },   // e.g. RAMADAN25
        description: { type: String, default: "", trim: true },                              // shown to the learner
        percentOff: { type: Number, default: null, min: 1, max: 100 },
        amountOff: { type: Number, default: null, min: 0.01 },
        appliesTo: { type: String, enum: DISCOUNT_SCOPES, default: "all" },
        items: { type: [String], default: [] },      // only these plan ids / course ids (empty = every plan / course in scope)
        startsAt: { type: Date, default: null },
        expiresAt: { type: Date, default: null },
        maxUses: { type: Number, default: 0, min: 0 },  // 0 = no limit
        active: { type: Boolean, default: true },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

const discountCodeTable = mongoose.model("discount_codes", discountCodeSchema);
export default discountCodeTable;
