import progressTable from "../models/progress.model.js";
import { COURSE_IDS } from "../config/academics.js";
import { serverError } from "../utils/http.js";
import { isCourseLesson } from "../utils/selfPacedCourses.js";


const LESSON_ID_RE = /^[a-z0-9-]{1,100}$/i;

// Rejects unknown courses and malformed lesson ids before touching the database
export const validateTarget = (req, res, next) => {
    const { course, lessonId } = req.params;
    if (!COURSE_IDS.includes(course)) {
        return res.status(404).json({ success: false, message: "Unknown course" });
    }
    if (lessonId !== undefined && !LESSON_ID_RE.test(lessonId)) {
        return res.status(400).json({ success: false, message: "Invalid lesson id" });
    }
    // only real lessons of the course can be marked done (un-marking an old id is always allowed)
    if (lessonId !== undefined && req.method !== "DELETE" && !isCourseLesson(course, lessonId)) {
        return res.status(404).json({ success: false, message: "Lesson not found" });
    }
    next();
};

const shape = (doc) => ({
    course: doc.course,
    completedLessons: doc.completedLessons,
    lastLessonId: doc.lastLessonId,
    startedAt: doc.createdAt,
    updatedAt: doc.updatedAt
});

// GET /api/progress
export const my_progress = async (req, res) => {
    try {
        const docs = await progressTable.find({ user: req.user.id }).sort({ updatedAt: -1 });
        return res.json({ success: true, data: docs.map(shape) });
    } catch (error) {
        return serverError(res, error);
    }
};

const upsert = (userId, course, update) =>
    progressTable.findOneAndUpdate(
        { user: userId, course },
        update,
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

// POST /api/progress/:course/lessons/:lessonId  (mark done)
export const complete_lesson = async (req, res) => {
    const { course, lessonId } = req.params;
    try {
        const doc = await upsert(req.user.id, course, { $addToSet: { completedLessons: lessonId }, lastLessonId: lessonId });
        return res.json({ success: true, data: shape(doc) });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/progress/:course/lessons/:lessonId  (mark not done)
export const uncomplete_lesson = async (req, res) => {
    const { course, lessonId } = req.params;
    try {
        const doc = await upsert(req.user.id, course, { $pull: { completedLessons: lessonId } });
        return res.json({ success: true, data: shape(doc) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/progress/:course/last  { lessonId }  (resume point; also "enrolls" on first visit)
export const set_last_lesson = async (req, res) => {
    const { course } = req.params;
    const { lessonId } = req.body;
    if (!LESSON_ID_RE.test(lessonId || "") || !isCourseLesson(course, lessonId)) {
        return res.status(400).json({ success: false, message: "Invalid lesson id" });
    }
    try {
        const doc = await upsert(req.user.id, course, { lastLessonId: lessonId });
        return res.json({ success: true, data: shape(doc) });
    } catch (error) {
        return serverError(res, error);
    }
};
