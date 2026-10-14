import mongoose from "mongoose";

// One student's progress in one lesson: when they opened it, whether they finished the video,
// their quiz result and their assignment submission (with the teacher's grade).
const lessonProgressSchema = new mongoose.Schema(
    {
        lesson: { type: mongoose.Schema.Types.ObjectId, ref: "online_lessons", required: true },
        course: { type: mongoose.Schema.Types.ObjectId, ref: "online_courses", required: true, index: true },
        student: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
        opens: { type: Number, default: 0 },
        firstOpenedAt: Date,
        lastOpenedAt: Date,
        completedAt: Date,                          // the student marked the video as watched
        quiz: {
            answers: { type: [Number], default: undefined },
            score: Number,
            total: Number,
            attempts: { type: Number, default: 0 },
            at: Date
        },
        submission: {
            text: String,
            link: String,
            at: Date,
            grade: Number,                          // out of 100
            feedback: String,
            gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
            gradedAt: Date
        }
    },
    { timestamps: true }
);

lessonProgressSchema.index({ lesson: 1, student: 1 }, { unique: true });

const lessonProgressTable = mongoose.model("online_lesson_progress", lessonProgressSchema, "online_lesson_progress");
export default lessonProgressTable;
