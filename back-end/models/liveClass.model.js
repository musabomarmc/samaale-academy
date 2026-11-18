import mongoose from "mongoose";

// A live class: an optional part of a lesson, like its video and documents. It never exists on its own: every live
// class belongs to one lesson (one live class per lesson), and students reach it through that lesson.
// "samaale" classes are held inside the website (the live room, /online/live/:id/room); the others are held on Zoom,
// Google Meet or another video-call service, with a link. The join button opens shortly before it starts.
export const LIVE_PLATFORMS = ["samaale", "zoom", "meet", "teams", "other"];

const liveClassSchema = new mongoose.Schema(
    {
        course: { type: mongoose.Schema.Types.ObjectId, ref: "online_courses", required: true, index: true },
        lesson: { type: mongoose.Schema.Types.ObjectId, ref: "online_lessons", required: true, unique: true },
        title: { type: String, required: true, trim: true },
        startsAt: { type: Date, required: true, index: true },
        durationMinutes: { type: Number, default: 60, min: 10, max: 480 },
        platform: { type: String, enum: LIVE_PLATFORMS, default: "other" },
        joinUrl: { type: String, default: "", trim: true },            // empty for "samaale" classes
        passcode: { type: String, default: "", trim: true },
        notes: { type: String, default: "", trim: true },
        recordingUrl: { type: String, default: "", trim: true },   // added after the class
        cancelled: { type: Boolean, default: false },
        startedAt: Date,                                            // the teacher opened the live room
        endedAt: Date,                                              // the teacher ended the class
        // Students who opened the join link (with the first time they did)
        // Students who opened the join link / entered the live room (first time, and for live-room classes the minutes they stayed)
        joined: { type: [{ student: { type: mongoose.Schema.Types.ObjectId, ref: "users" }, at: Date, minutes: Number, _id: false }], default: [] },
        reminders: { dayBefore: Date, soon: Date },               // when each reminder went out (sent once)
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

const liveClassTable = mongoose.model("online_live_classes", liveClassSchema);
export default liveClassTable;
