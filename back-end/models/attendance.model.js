import mongoose from "mongoose";

// One class session of an Online course: who was Present, Absent, Late or Excused.
// `date` is the Somalia calendar day ("2026-10-05"), so reports group by the day classes really happened.
export const ATTENDANCE_STATUSES = ["present", "absent", "late", "excused"];

const recordSchema = new mongoose.Schema(
    {
        student: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
        status: { type: String, enum: ATTENDANCE_STATUSES, required: true },
        note: { type: String, default: "" }
    },
    { _id: false }
);

const attendanceSchema = new mongoose.Schema(
    {
        course: { type: mongoose.Schema.Types.ObjectId, ref: "online_courses", required: true },
        date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
        topic: { type: String, default: "" },
        records: { type: [recordSchema], default: [] },
        markedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
        submittedAt: Date,                 // null while it is a draft
        locked: { type: Boolean, default: false }, // locked sessions can only be changed after an admin unlocks them
        notifiedAbsent: { type: [mongoose.Schema.Types.ObjectId], default: [] } // students already emailed about this absence
    },
    { timestamps: true }
);

attendanceSchema.index({ course: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });

const attendanceTable = mongoose.model("online_attendance", attendanceSchema);
export default attendanceTable;
