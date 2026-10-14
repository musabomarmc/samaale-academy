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
        }
    },
    {
        timestamps: true
    }
)

progressSchema.index({ user: 1, course: 1 }, { unique: true });

const progressTable = mongoose.model("progress", progressSchema)
export default progressTable;
