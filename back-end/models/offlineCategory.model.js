import mongoose from "mongoose";

// A category for self-paced courses added by an admin (next to the built-in ones in offlineCourse.model.js).
//   id: the short name used in links (/courses/<id>) and on each course · label: what learners read
const offlineCategorySchema = new mongoose.Schema(
    {
        id: { type: String, required: true, unique: true, trim: true },
        label: { type: String, required: true, trim: true, maxlength: 40 },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

const offlineCategoryTable = mongoose.model("offline_categories", offlineCategorySchema);

// Saves the starter categories the first time (a marker keeps deleted ones from coming back)
export const seedCategories = async (starters) => {
    const meta = mongoose.connection.collection("app_meta");
    if (await meta.findOne({ _id: "offline-categories-seeded" })) return;
    for (const c of starters) await offlineCategoryTable.updateOne({ id: c.id }, { $setOnInsert: { ...c, createdAt: new Date(0), updatedAt: new Date(0) } }, { upsert: true, timestamps: false });
    await meta.updateOne({ _id: "offline-categories-seeded" }, { $set: { at: new Date() } }, { upsert: true });
};
export default offlineCategoryTable;
