import mongoose from "mongoose";

// The published Terms of Use / Privacy Policy (one document per slug). Each publish bumps the version.
const sectionSchema = new mongoose.Schema(
    {
        heading: { type: String, required: true, trim: true },
        body: { type: String, required: true }
    },
    { _id: false }
);

const legalSchema = new mongoose.Schema(
    {
        slug: { type: String, required: true, unique: true, enum: ["terms", "privacy"] },
        title: { type: String, required: true, trim: true },
        intro: { type: String, default: "" },
        sections: { type: [sectionSchema], default: [] },
        version: { type: Number, default: 1 },
        publishedAt: { type: Date, default: Date.now },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

const legalTable = mongoose.model("legal_documents", legalSchema);

export default legalTable;
