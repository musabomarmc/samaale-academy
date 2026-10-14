import mongoose from "mongoose"

// Lessons a free-trial student opened on a given day (one document per user/day/lesson)
const videoViewSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
        day: { type: String, required: true }, // YYYY-MM-DD, Mogadishu time
        course: { type: String, required: true },
        lessonId: { type: String, required: true },
        // Old counters clean themselves up after 30 days
        createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 }
    }
)

videoViewSchema.index({ user: 1, day: 1, course: 1, lessonId: 1 }, { unique: true });

const videoViewTable = mongoose.model("video_views", videoViewSchema)
export default videoViewTable;
