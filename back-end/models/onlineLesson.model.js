import mongoose from "mongoose";

// A lesson in an Online course: an uploaded video (MP4 / WebM in front-end/public/videos/online), materials (links or uploaded PDF, Word and
// PowerPoint files), and an optional quiz and assignment.
// Students in the course see visible lessons in their classroom, in `order`.
// A file uploaded by the teacher: materials in back-end/uploads/lessons (served only to the course's students and staff),
// videos in front-end/public/videos/online
export const lessonFileSchema = new mongoose.Schema(
    {
        filename: { type: String, required: true },     // random name on disk
        originalName: String,
        mimeType: String,
        size: Number,
        url: String                                     // videos in front-end/public/videos: the address to play them from
    },
    { _id: false }
);

// A material is either a link or an uploaded file
const resourceSchema = new mongoose.Schema(
    {
        label: { type: String, required: true, trim: true },
        url: { type: String, trim: true },
        file: { type: lessonFileSchema, default: undefined }
    },
    { _id: false }
);

const questionSchema = new mongoose.Schema(
    {
        question: { type: String, required: true, trim: true },
        options: { type: [String], default: [] },
        answer: { type: Number, required: true }   // index of the correct option
    },
    { _id: false }
);

const onlineLessonSchema = new mongoose.Schema(
    {
        course: { type: mongoose.Schema.Types.ObjectId, ref: "online_courses", required: true, index: true },
        title: { type: String, required: true, trim: true },
        description: { type: String, default: "", trim: true },
        order: { type: Number, default: 0 },
        // Lessons saved before videos had to be uploaded may still hold a YouTube / Vimeo link (kept until replaced)
        videoUrl: { type: String, default: "" },
        video: {
            provider: { type: String, enum: ["youtube", "vimeo"] },
            id: String,
            hash: String                            // private Vimeo links
        },
        videoFile: { type: lessonFileSchema, default: undefined },   // the uploaded MP4 / WebM
        durationMinutes: { type: Number, default: null },
        resources: { type: [resourceSchema], default: [] },
        quiz: { type: [questionSchema], default: [] },
        assignment: {
            instructions: { type: String, default: "" },
            dueDate: Date
        },
        visible: { type: Boolean, default: false },
        announcedAt: Date,                          // when students were told about it (once)
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

const onlineLessonTable = mongoose.model("online_lessons", onlineLessonSchema);
export default onlineLessonTable;
