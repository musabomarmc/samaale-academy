import mongoose from "mongoose";
import { BUILT_IN_IDS } from "../utils/selfPacedCourses.js";

// Editable metadata for the four built-in courses (React.js, React Native, Node.js, JavaScript).
// Their lesson content lives in front-end JSX files, but admins can extend / override the lesson
// list here — primarily so they can attach uploaded videos to specific lessons.
// When this record exists for a built-in course, the CourseVideos page uses these sections instead
// of the hard-coded courseData.js sections.

const lessonMetaSchema = new mongoose.Schema(
    {
        id: { type: String, required: true },       // stable id used by progress and videos
        title: { type: String, required: true, trim: true },
        durationMinutes: { type: Number, default: null },
        notes: { type: String, default: "" }
    },
    { _id: false }
);

const sectionMetaSchema = new mongoose.Schema(
    {
        id: { type: String, required: true },
        title: { type: String, required: true, trim: true },
        lessons: { type: [lessonMetaSchema], default: [] }
    },
    { _id: false }
);

const builtInCourseMetaSchema = new mongoose.Schema(
    {
        courseId: { type: String, required: true, unique: true },  // e.g. "reactjs", "javascript"
        sections: { type: [sectionMetaSchema], default: [] },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

const builtInCourseMetaTable = mongoose.model("built_in_course_meta", builtInCourseMetaSchema);
export default builtInCourseMetaTable;

