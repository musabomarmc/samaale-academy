import mongoose from "mongoose";

// A video uploaded for a lesson of a self-paced course (React.js, React Native, Node.js, JavaScript).
// The file is saved in private video storage. Unlike Online course videos it needs an admin's approval:
//   pending   uploaded by a teacher, waiting for an admin
//   approved  plays in the lesson (one per lesson; an admin's own upload is approved straight away)
//   rejected  an admin turned it down (the file is deleted, the note stays for the teacher)
//   replaced  a newer video was approved for the lesson, or the teacher uploaded again before review (file deleted)
export const COURSE_VIDEO_STATUSES = ["pending", "approved", "rejected", "replaced"];

const courseVideoSchema = new mongoose.Schema(
    {
        course: { type: String, required: true },          // "reactjs", "javascript"…
        lessonId: { type: String, required: true },
        lessonTitle: { type: String, default: "" },        // as shown to the uploader, for the admin's review list
        file: {
            filename: { type: String, required: true },
            originalName: String,
            mimeType: String,
            size: Number,
            durationSeconds: Number      // how long it plays (read from the file: utils/videoDuration.js)
        },
        status: { type: String, enum: COURSE_VIDEO_STATUSES, default: "pending", index: true },
        note: { type: String, default: "" },               // the teacher's message to the admin
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
        review: {
            reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
            reviewedAt: Date,
            note: String
        }
    },
    { timestamps: true }
);

courseVideoSchema.index({ course: 1, lessonId: 1, status: 1 });
// Only one approved video per lesson
courseVideoSchema.index({ course: 1, lessonId: 1 }, { unique: true, partialFilterExpression: { status: "approved" } });

const courseVideoTable = mongoose.model("course_videos", courseVideoSchema);
export default courseVideoTable;
