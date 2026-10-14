import mongoose from "mongoose";

// Where an ad can appear:
//   lesson     the break before a video, for learners on the free trial (closable after a 5-second countdown)
//   dashboard  banner on the student dashboard and My learning
//   courses    banner on the course catalog
export const AD_PLACEMENTS = ["lesson", "dashboard", "courses"];

const adSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 80 },
        text: { type: String, default: "", trim: true, maxlength: 240 },
        advertiser: { type: String, default: "", trim: true, maxlength: 60 },
        image: { type: String, default: "" },              // file in uploads/course-images
        link: { type: String, default: "", trim: true },   // https:// address, or a page of this site (/pricing)
        cta: { type: String, default: "", trim: true, maxlength: 30 },
        placements: { type: [{ type: String, enum: AD_PLACEMENTS }], default: ["lesson"] },
        active: { type: Boolean, default: true },
        startsAt: Date,
        endsAt: Date,
        views: { type: Number, default: 0 },
        clicks: { type: Number, default: 0 },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

adSchema.index({ active: 1, placements: 1 });

const adTable = mongoose.model("ads", adSchema);
export default adTable;
