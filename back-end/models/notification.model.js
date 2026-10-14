import mongoose from "mongoose";

// An in-app notification (the bell in the navbar). Old notifications clean themselves up after 90 days.
export const NOTIFICATION_TYPES = ["application", "attendance", "lesson", "assignment", "grade", "rating", "salary", "course", "account", "payment", "report", "message", "alert", "live", "forum"];

const notificationSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
        type: { type: String, enum: NOTIFICATION_TYPES, default: "message" },
        title: { type: String, required: true },
        body: { type: String, default: "" },
        link: { type: String, default: "" },        // page inside the site, e.g. "/online/classroom/<id>"
        readAt: { type: Date, default: null },
        createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 90 }
    }
);

notificationSchema.index({ user: 1, createdAt: -1 });

const notificationTable = mongoose.model("notifications", notificationSchema);
export default notificationTable;
