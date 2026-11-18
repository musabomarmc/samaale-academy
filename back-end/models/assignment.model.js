import mongoose from "mongoose";
import { QUESTION_TYPES } from "./quiz.model.js";

// Course assignments (Online program): each student works alone, at their own pace, between a start time and an end
// time (hours or days apart). They can leave and come back and change answers until they hand in; at the end time
// whatever they answered is handed in automatically. With no end time, allowResume says whether a student may leave
// and continue later.
export const ASSIGNMENT_STATUSES = ["draft", "published", "closed"];

const questionSchema = new mongoose.Schema({
    type: { type: String, enum: QUESTION_TYPES, default: "mcq" },
    text: { type: String, required: true, trim: true, maxlength: 600 },
    options: { type: [String], default: [] },
    answer: { type: Number, required: true },          // never sent to a student before they hand in
    points: { type: Number, default: 1, min: 0, max: 100 }
});

const assignmentSchema = new mongoose.Schema(
    {
        course: { type: mongoose.Schema.Types.ObjectId, ref: "online_courses", required: true, index: true },
        title: { type: String, required: true, trim: true, maxlength: 140 },
        instructions: { type: String, default: "", trim: true, maxlength: 3000 },
        questions: { type: [questionSchema], default: [] },
        startsAt: { type: Date, default: null },                            // students can start from then (null = as soon as it is open)
        endsAt: { type: Date, default: null },                              // handed in automatically then (null = no end time)
        allowResume: { type: Boolean, default: true },                      // no end time: may leave and continue later
        status: { type: String, enum: ASSIGNMENT_STATUSES, default: "draft" },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

const submissionSchema = new mongoose.Schema(
    {
        assignment: { type: mongoose.Schema.Types.ObjectId, ref: "online_assignments", required: true },
        course: { type: mongoose.Schema.Types.ObjectId, ref: "online_courses", required: true },
        student: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
        startedAt: { type: Date, required: true },
        deadlineAt: { type: Date, default: null },     // the end time when they started (the assignment's endsAt is what counts)
        answers: { type: [{ _id: false, q: Number, choice: Number }], default: [] },   // saved as the student works
        submittedAt: { type: Date, default: null },
        autoSubmitted: { type: Boolean, default: false },   // handed in by the system (time up, due date, left the page)
        results: { type: [{ _id: false, q: Number, choice: Number, correct: Boolean, points: Number }], default: [] },
        score: { type: Number, default: 0 },
        total: { type: Number, default: 0 }
    },
    { timestamps: true }
);
submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

export const submissionTable = mongoose.model("online_assignment_submissions", submissionSchema);
const assignmentTable = mongoose.model("online_assignments", assignmentSchema);
export default assignmentTable;
