import mongoose from "mongoose";

// Course quizzes (Online program): a live, synchronized test. The teacher starts it, every student gets the same
// "get ready" countdown, then one question at a time with its own timer and a short countdown between questions.
// The whole timeline is worked out from these dates on the server (utils/quizClock.js), never from a device's clock.
export const QUIZ_STATUSES = ["draft", "ready", "live", "finished"];   // draft: staff only · ready: students see it, waiting to start
export const QUESTION_TYPES = ["mcq", "tf"];                            // multiple choice · true / false

const questionSchema = new mongoose.Schema({
    type: { type: String, enum: QUESTION_TYPES, default: "mcq" },
    text: { type: String, required: true, trim: true, maxlength: 600 },
    options: { type: [String], default: [] },          // true / false: ["True", "False"]
    answer: { type: Number, required: true },          // index of the correct option (never sent to a student before the end)
    points: { type: Number, default: 1, min: 0, max: 100 },
    seconds: { type: Number, default: 30, min: 5, max: 600 }
});

const quizSchema = new mongoose.Schema(
    {
        course: { type: mongoose.Schema.Types.ObjectId, ref: "online_courses", required: true, index: true },
        title: { type: String, required: true, trim: true, maxlength: 140 },
        description: { type: String, default: "", trim: true, maxlength: 1500 },
        questions: { type: [questionSchema], default: [] },
        prepSeconds: { type: Number, default: 30, min: 5, max: 600 },      // "get ready" countdown before question 1
        gapSeconds: { type: Number, default: 5, min: 2, max: 60 },         // countdown between questions
        scheduledFor: { type: Date, default: null },                        // shown to students; the teacher still starts it
        status: { type: String, enum: QUIZ_STATUSES, default: "draft" },
        live: {
            startedAt: Date,      // when the teacher pressed Start
            firstAt: Date,        // when question 1 opens (startedAt + prepSeconds)
            pausedAt: Date,       // set while paused
            pausedMs: { type: Number, default: 0 },   // total time spent paused (pushes the whole timeline back)
            resumeAt: Date        // after Resume: a short "resuming" countdown until this moment
        },
        endedAt: Date,
        stopped: { type: Boolean, default: false },   // ended early by the teacher
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

// One student's answers to one quiz. An answer is saved the moment it is chosen and can never be changed.
const quizAttemptSchema = new mongoose.Schema(
    {
        quiz: { type: mongoose.Schema.Types.ObjectId, ref: "online_quizzes", required: true },
        course: { type: mongoose.Schema.Types.ObjectId, ref: "online_courses", required: true },
        student: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
        answers: {
            type: [{ _id: false, q: Number, choice: Number, at: Date, correct: Boolean, points: Number }],
            default: []
        },
        score: { type: Number, default: 0 },
        lastSeenAt: Date      // the student's screen is open on the quiz (for the teacher's "connected" count)
    },
    { timestamps: true }
);
quizAttemptSchema.index({ quiz: 1, student: 1 }, { unique: true });

export const quizAttemptTable = mongoose.model("online_quiz_attempts", quizAttemptSchema);
const quizTable = mongoose.model("online_quizzes", quizSchema);
export default quizTable;
