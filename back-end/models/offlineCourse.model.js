import mongoose from "mongoose";
import { resourceSchema } from "./onlineLesson.model.js";

// A self-paced ("offline") course created in Offline → Courses, next to the four built-in ones (React.js, React Native,
// Node.js, JavaScript, whose lessons live in the front-end). Learners take it in the same lesson player, with the same
// plans, free trial, single-course purchase and certificate. Its `slug` is the course id everywhere (progress,
// purchases, certificates, lesson videos), so it never changes once the course exists.
//   draft      being written (teachers and admins)
//   pending    a teacher sent it for approval
//   published  in the catalog (only admins publish)
export const OFFLINE_STATUSES = ["draft", "pending", "published"];
// The first categories, saved once to the database (models/offlineCategory.model.js); after that admins add,
// rename and delete categories freely
export const STARTER_CATEGORIES = [{ id: "programming", label: "Programming" }, { id: "design", label: "Web design" }, { id: "business", label: "Business" }];
export const CATEGORY_ID = /^[a-z0-9][a-z0-9-]{1,39}$/;
export const OFFLINE_LEVELS = ["Beginner", "Intermediate", "Advanced", "Beginner to advanced"];
// The card colours offered in the course form (front-end/src/offline/offlineKit.jsx COLORS)
export const OFFLINE_COLORS = ["blue", "purple", "green", "yellow", "orange", "teal", "red", "pink", "indigo", "cyan", "lime", "emerald", "rose", "fuchsia", "violet", "sky", "amber",
    "slate", "gray", "zinc", "stone", "brown", "sunset", "ocean", "fire", "aurora", "candy", "midnight", "gold", "rainbow", "peach", "berry", "mint", "lava", "galaxy", "tropical"];

const lessonSchema = new mongoose.Schema(
    {
        id: { type: String, required: true },              // stable id used by progress and videos
        title: { type: String, required: true, trim: true },
        durationMinutes: { type: Number, default: null },  // whole minutes, rounded up (totals and older lessons)
        durationSeconds: { type: Number, default: null },  // the exact length the teacher typed, e.g. 37:42 → 2262
        notes: { type: String, default: "" },               // lesson notes (simple formatting: ## headings, - lists, ``` code)
        // A video link (YouTube, Vimeo, Google Drive, direct MP4 / WebM): played when the lesson has no approved upload
        videoUrl: { type: String, default: "" },
        video: {
            provider: { type: String, enum: ["youtube", "vimeo", "drive", "file"] },
            id: String,
            hash: String
        },
        // Files and links for the lesson: documents, pictures, ZIP and design files, programs to install (utils/lessonMaterials.js)
        resources: { type: [resourceSchema], default: [] }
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
        category: { type: String, default: "programming", match: CATEGORY_ID },
        level: { type: String, enum: OFFLINE_LEVELS, default: "Beginner" },
        color: { type: String, enum: OFFLINE_COLORS, default: "blue" },
        instructor: { type: String, default: "", trim: true },   // the instructor's name shown to learners
        // The teacher who teaches it (their photo, title and bio appear with the course); kept in step with `instructor`
        instructorId: { type: mongoose.Schema.Types.ObjectId, ref: "users", default: null },
        coverImage: { type: String, default: "" },          // file in uploads/course-images
        price: { type: Number, default: 5, min: 0 },         // single-course purchase (USD); 0 = free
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
