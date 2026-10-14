import mongoose from "mongoose";

// A self-paced ("offline") course created in Offline → Courses, next to the four built-in ones (React.js, React Native,
// Node.js, JavaScript, whose lessons live in the front-end). Learners take it in the same lesson player, with the same
// plans, free trial, single-course purchase and certificate. Its `slug` is the course id everywhere (progress,
// purchases, certificates, lesson videos), so it never changes once the course exists.
//   draft      being written (teachers and admins)
//   pending    a teacher sent it for approval
//   published  in the catalog (only admins publish)
export const OFFLINE_STATUSES = ["draft", "pending", "published"];
export const OFFLINE_CATEGORIES = ["programming", "design", "business"];
export const OFFLINE_LEVELS = ["Beginner", "Intermediate", "Advanced", "Beginner to advanced"];
export const OFFLINE_COLORS = ["blue", "purple", "green", "yellow", "orange", "teal"];

const lessonSchema = new mongoose.Schema(
    {
        id: { type: String, required: true },              // stable id used by progress and videos
        title: { type: String, required: true, trim: true },
        durationMinutes: { type: Number, default: null },
        notes: { type: String, default: "" }                // lesson notes (simple formatting: ## headings, - lists, ``` code)
    },
    { _id: false }
);

const sectionSchema = new mongoose.Schema(
    {
        id: { type: String, required: true },
        title: { type: String, required: true, trim: true },
        lessons: { type: [lessonSchema], default: [] }
    },
    { _id: false }
);

const offlineCourseSchema = new mongoose.Schema(
    {
        slug: { type: String, required: true, unique: true },
        title: { type: String, required: true, trim: true },
        summary: { type: String, default: "", trim: true },
        description: { type: String, default: "", trim: true },
        category: { type: String, enum: OFFLINE_CATEGORIES, default: "programming" },
        level: { type: String, enum: OFFLINE_LEVELS, default: "Beginner" },
        color: { type: String, enum: OFFLINE_COLORS, default: "blue" },
        instructor: { type: String, default: "", trim: true },
        coverImage: { type: String, default: "" },          // file in uploads/course-images
        price: { type: Number, default: 5, min: 0.5 },       // single-course purchase (USD)
        sections: { type: [sectionSchema], default: [] },
        status: { type: String, enum: OFFLINE_STATUSES, default: "draft", index: true },
        submittedAt: Date,
        publishedAt: Date,
        review: {
            note: { type: String, default: "" },
            reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
            reviewedAt: Date
        },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true }
    },
    { timestamps: true }
);

const offlineCourseTable = mongoose.model("offline_courses", offlineCourseSchema);
export default offlineCourseTable;
