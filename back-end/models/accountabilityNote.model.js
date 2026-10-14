import mongoose from "mongoose";

// A record on someone's accountability file in the Online program (a student or an online teacher):
//   reminder     sent from the flags the system found ("you missed 3 classes in a row")
//   warning      a formal warning; the person is asked to acknowledge it
//   commendation praise for good work
//   note         internal, only staff see it
export const NOTE_KINDS = ["reminder", "warning", "commendation", "note"];

const accountabilityNoteSchema = new mongoose.Schema(
    {
        subject: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
        subjectRole: { type: String, enum: ["student", "teacher"], required: true },
        course: { type: mongoose.Schema.Types.ObjectId, ref: "online_courses" },
        kind: { type: String, enum: NOTE_KINDS, required: true },
        text: { type: String, required: true, trim: true, maxlength: 1500 },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
        acknowledgedAt: Date
    },
    { timestamps: true }
);

const accountabilityNoteTable = mongoose.model("online_accountability_notes", accountabilityNoteSchema);
export default accountabilityNoteTable;
