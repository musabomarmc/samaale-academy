import crypto from "crypto";
import builtInCourseMetaTable from "../models/builtInCourseMeta.model.js";
import { BUILT_IN_IDS } from "../utils/selfPacedCourses.js";
import { COURSE_NAMES } from "../config/plans.js";
import { serverError } from "../utils/http.js";

// Endpoints for editing the sections / lessons of the four built-in courses (React.js, React Native,
// Node.js, JavaScript).  Lesson content (the JSX components) still lives in the front-end; this only
// stores the list of sections and lesson metadata that the video-upload page and the admin UI use.
// Admins only — built-in courses are not created by teachers.

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const PART_ID_RE = /^[a-z0-9-]{3,60}$/;
const newId = (title) =>
    `${(title || "part")
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40) || "part"}-${crypto.randomBytes(3).toString("hex")}`;

// Validate and clean the sections payload (same rules as the offline course editor)
const readSections = (body) => {
    const sections = [];
    for (const [si, s] of (Array.isArray(body.sections) ? body.sections : []).entries()) {
        const sectionTitle = text(s?.title, 120);
        if (sectionTitle.length < 2) return { error: `Section ${si + 1} needs a title` };
        const lessons = [];
        for (const [li, l] of (Array.isArray(s.lessons) ? s.lessons : []).entries()) {
            const lessonTitle = text(l?.title, 140);
            if (lessonTitle.length < 2) return { error: `Section ${si + 1}, lesson ${li + 1} needs a title` };
            const minutes =
                l.durationMinutes === "" || l.durationMinutes == null
                    ? null
                    : Number(l.durationMinutes);
            if (
                minutes !== null &&
                (!Number.isInteger(minutes) || minutes < 1 || minutes > 600)
            )
                return { error: `"${lessonTitle}": the duration must be 1 to 600 minutes` };
            lessons.push({
                id: PART_ID_RE.test(l.id || "") ? l.id : newId(lessonTitle),
                title: lessonTitle,
                durationMinutes: minutes,
                notes: text(l.notes, 20000)
            });
        }
        if (lessons.length > 60) return { error: `Section ${si + 1} can have up to 60 lessons` };
        sections.push({
            id: PART_ID_RE.test(s.id || "") ? s.id : newId(sectionTitle),
            title: sectionTitle,
            lessons
        });
    }
    if (sections.length > 30) return { error: "A course can have up to 30 sections" };
    const ids = sections.flatMap((s) => s.lessons.map((l) => l.id));
    if (new Set(ids).size !== ids.length)
        return { error: "Two lessons have the same id. Reload and try again." };
    return { sections };
};

const shape = (doc) => ({
    courseId: doc.courseId,
    title: COURSE_NAMES[doc.courseId] || doc.courseId,
    sections: doc.sections,
    updatedAt: doc.updatedAt
});

// GET /api/offline/manage/built-in/:courseId
// Returns the saved metadata for a built-in course, or an empty record if none exists yet.
export const get_built_in_meta = async (req, res) => {
    const { courseId } = req.params;
    if (!BUILT_IN_IDS.includes(courseId))
        return res.status(404).json({ success: false, message: "Unknown built-in course" });
    try {
        const doc = await builtInCourseMetaTable.findOne({ courseId }).lean();
        return res.json({
            success: true,
            data: doc ? shape(doc) : { courseId, title: COURSE_NAMES[courseId] || courseId, sections: [] }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/offline/manage/built-in/:courseId  { sections: [...] }
// Creates or replaces the metadata for a built-in course.
export const save_built_in_meta = async (req, res) => {
    const { courseId } = req.params;
    if (!BUILT_IN_IDS.includes(courseId))
        return res.status(404).json({ success: false, message: "Unknown built-in course" });
    const { sections, error } = readSections(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        const doc = await builtInCourseMetaTable.findOneAndUpdate(
            { courseId },
            { $set: { sections, updatedBy: req.account._id } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        return res.json({ success: true, message: "Course metadata saved", data: shape(doc.toObject()) });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/offline/manage/built-in — list all four built-in courses with their saved section counts
export const list_built_in_meta = async (req, res) => {
    try {
        const docs = await builtInCourseMetaTable.find({ courseId: { $in: BUILT_IN_IDS } }).lean();
        const map = Object.fromEntries(docs.map((d) => [d.courseId, d]));
        return res.json({
            success: true,
            data: BUILT_IN_IDS.map((id) => ({
                courseId: id,
                title: COURSE_NAMES[id] || id,
                sections: map[id]?.sections?.length || 0,
                lessons: (map[id]?.sections || []).reduce((n, s) => n + s.lessons.length, 0),
                updatedAt: map[id]?.updatedAt || null
            }))
        });
    } catch (error) {
        return serverError(res, error);
    }
};

