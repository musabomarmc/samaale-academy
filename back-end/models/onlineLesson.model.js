import mongoose from "mongoose";

// A lesson in an Online course: an uploaded video (MP4 / WebM in private video storage), materials (links, uploaded documents,
// images, archives, design files and software to install), and an optional quiz and assignment.
// Students in the course see visible lessons in their classroom, in `order`.
// A file uploaded by the teacher: materials and videos in private storage outside the project (older materials in
// back-end/uploads/lessons), served only to the course's students and staff
export const lessonFileSchema = new mongoose.Schema(
    {
        filename: { type: String, required: true },     // random name on disk
        originalName: String,
        mimeType: String,
        size: Number,
        sha256: String,                                 // checksum of uploaded materials (students can verify installers)
        url: String                                     // private API route used to stream uploaded videos
    },
    { _id: false }
);

// A material is either a link or an uploaded file. kind "software" is a program students install on their own device:
// an official download link (e.g. Adobe Photoshop from adobe.com) or an installer an admin uploaded.
export const RESOURCE_KINDS = ["link", "document", "image", "archive", "design", "audio", "software"];
export const PLATFORMS = ["any", "windows", "mac", "linux", "android", "ios"];
export const resourceSchema = new mongoose.Schema(
    {
        label: { type: String, required: true, trim: true },
        kind: { type: String, enum: RESOURCE_KINDS, default: "link" },
        url: { type: String, trim: true },
        file: { type: lessonFileSchema, default: undefined },
        platform: { type: String, enum: PLATFORMS, default: undefined },   // software only
        note: { type: String, default: undefined, trim: true }              // software: install steps, licence, system needs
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
        // A video link (YouTube, Vimeo, Google Drive or a direct MP4 / WebM). A lesson can have a link and an upload:
        // the uploaded video plays first, the link is the fallback (utils/videoLink.js)
        videoUrl: { type: String, default: "" },
        video: {
            provider: { type: String, enum: ["youtube", "vimeo", "drive", "file"] },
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
