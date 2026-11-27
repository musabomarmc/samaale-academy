import mongoose from "mongoose";

// A course in the Online program: scheduled classes with teachers, applications and (later) attendance.
// Separate from the self-paced video courses in the front-end catalog.
export const ONLINE_CATEGORIES = ["Programming", "Design", "Business", "Language", "Other"];
export const ONLINE_LEVELS = ["Beginner", "Intermediate", "Advanced"];
export const ONLINE_AVAILABILITY = ["open", "upcoming", "closed"];
export const WEEK_DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
export const TEACHING_LANGUAGES = ["so", "en", "both"];
// A teacher's course run: draft → pending (sent to the admins) → approved (published) or rejected (back to the teacher)
export const APPROVAL_STATUSES = ["draft", "pending", "approved", "rejected"];

const roadmapStepSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        description: { type: String, default: "", trim: true }
    },
    { _id: false }
);

// One topic of the course plan (utils/coursePlan.js): what the teacher covers, in order. Ticked after the class it was taught in.
const planTopicSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, maxlength: 160 },
    doneAt: { type: Date, default: null },
    doneDay: { type: String, default: "" },                     // the class day it was taught, Somalia date "YYYY-MM-DD"
    note: { type: String, default: "", trim: true, maxlength: 500 },
    doneBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
});

const onlineCourseSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        slug: { type: String, required: true, unique: true },
        summary: { type: String, default: "", trim: true },       // one line for course cards
        description: { type: String, default: "", trim: true },
        category: { type: String, enum: ONLINE_CATEGORIES, default: "Programming" },
        level: { type: String, enum: ONLINE_LEVELS, default: "Beginner" },
        price: { type: Number, default: 0, min: 0 },              // USD per month: students pay it every month of the course
        durationWeeks: { type: Number, default: 4, min: 1 },
        // Admins set the length in months (fees are monthly); durationWeeks is kept in step for filters and old pages
        durationMonths: { type: Number, min: 1, max: 24 },
        availability: { type: String, enum: ONLINE_AVAILABILITY, default: "upcoming" },
        published: { type: Boolean, default: false },
        // A cancelled course is hidden and closed; admins can restore it (as a draft)
        cancelled: {
            at: { type: Date, default: null },
            by: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
            reason: { type: String, default: "", trim: true, maxlength: 300 }
        },
        // Deleted by an admin while it had payments: kept (hidden everywhere, without lessons or students) only so the
        // payment records and receipts still show its name
        deleted: {
            at: { type: Date, default: null },
            by: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
        },
        // One teacher per course (the array is kept for older courses; admins change the teacher in the course form)
        teachers: [{ type: mongoose.Schema.Types.ObjectId, ref: "users" }],
        schedule: {
            startDate: Date,
            endDate: Date,
            days: { type: [String], default: [] },
            time: { type: String, default: "" }                   // e.g. "18:00 – 20:00" (Somalia time)
        },
        requirements: { type: String, default: "", trim: true },
        // Applicants must upload documents (e.g. a certificate) when this is set
        documentsRequired: { type: Boolean, default: false },
        documentsNote: { type: String, default: "", trim: true },
        capacity: { type: Number, default: 0, min: 0 },          // 0 = no limit
        // The learning path shown as a roadmap orbit on the course page
        roadmap: { type: [roadmapStepSchema], default: [] },
        // The course plan: topics from 1 to n, ticked by the teacher after each class (Online → a course → Course plan)
        plan: { type: [planTopicSchema], default: [] },
        planDays: {
            skipped: { type: [String], default: [] },    // class days the teacher marked "no new topic" (review, test…)
            reminded: { type: [String], default: [] }    // class days the teacher was already reminded about
        },
        // The catalog course this run is based on (config/onlineCatalog.js); its content comes from there
        template: { type: String, default: "" },
        // Pictures uploaded by the teacher or an admin (file names in uploads/course-images), both optional:
        //   cover = the main picture at the top of the course card · hero = the large banner at the top of the course page
        coverImage: { type: String, default: "" },
        heroImage: { type: String, default: "" },
        language: { type: String, enum: TEACHING_LANGUAGES, default: "so" },
        contactPhone: { type: String, default: "", trim: true },  // the teacher's number, for the admins
        approval: {
            status: { type: String, enum: APPROVAL_STATUSES, default: "approved" },
            submittedAt: Date,
            note: { type: String, default: "" },                 // the teacher's note to the admins
            reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
            reviewedAt: Date,
            reviewNote: { type: String, default: "" }            // the admins' answer (e.g. why it was rejected)
        },
        views: { type: Number, default: 0 },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

const onlineCourseTable = mongoose.model("online_courses", onlineCourseSchema);
export default onlineCourseTable;
