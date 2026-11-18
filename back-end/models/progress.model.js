import mongoose from "mongoose"

// One document per (user, course): which lessons are done and where the learner stopped
const progressSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users",
            required: true
        },
        course: {
            type: String,
            required: true
        },
        completedLessons: {
            type: [String],
            default: []
        },
        lastLessonId: {
            type: String,
            default: null
        },
        // When the learner first opened each lesson through the access check (subscription.controller.js → check_access).
        // A lesson can only be marked done after it was opened there and enough time has passed (progress.controller.js).
        opened: {
            type: Map,
            of: Date,
            default: undefined
        }
    },
    {
        timestamps: true
    }
)

progressSchema.index({ user: 1, course: 1 }, { unique: true });

const progressTable = mongoose.model("progress", progressSchema)
export default progressTable;
