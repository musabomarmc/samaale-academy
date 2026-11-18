import path from "path";
import progressTable from "../models/progress.model.js";
import courseVideoTable from "../models/courseVideo.model.js";
import { COURSE_IDS } from "../config/academics.js";
import { COURSE_VIDEO_DIR } from "../config/upload.js";
import { serverError } from "../utils/http.js";
import { isCourseLesson } from "../utils/selfPacedCourses.js";
import { videoSeconds } from "../utils/videoDuration.js";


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

// ---------- when may a lesson be marked done? ----------
// Completions lead to certificates, so they are not taken on the learner's word alone:
//   1. the lesson was opened through the access check (the learner's plan, trial or purchase allowed it), and
//   2. enough time has passed since then: half of the lesson video's real length (at least 20 seconds, at most
//      20 minutes), or 20 seconds for a lesson with no uploaded video (reading notes, a linked video).
// A script can no longer finish a course in seconds: it would have to spend about the time of the course itself.
const MIN_SECONDS = 20, MAX_SECONDS = 20 * 60;

/** Records that the learner opened a lesson (the first time only). Called by the access check. */
export const recordLessonOpened = async (userId, course, lessonId) => {
    if (!COURSE_IDS.includes(course) || !LESSON_ID_RE.test(lessonId || "")) return;
    const key = `opened.${lessonId}`;
    try {
        await progressTable.updateOne({ user: userId, course, [key]: { $exists: false } }, { $set: { [key]: new Date() } }, { upsert: true });
    } catch (error) {
        // already recorded (the upsert met the existing document): nothing to do
        if (error.code !== 11000) throw error;
    }
};

const durationCache = new Map();
/** Seconds a learner must spend on the lesson before it can be marked done */
export const requiredSeconds = async (course, lessonId) => {
    const video = await courseVideoTable.findOne({ course, lessonId, status: "approved" }, "file.filename file.durationSeconds").lean();
    if (!video) return MIN_SECONDS;
    let seconds = video.file?.durationSeconds;
    if (!seconds && video.file?.filename) {
        if (!durationCache.has(video.file.filename)) durationCache.set(video.file.filename, await videoSeconds(path.join(COURSE_VIDEO_DIR, video.file.filename)).catch(() => null));
        seconds = durationCache.get(video.file.filename);
    }
    return seconds > 0 ? Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, Math.round(seconds / 2))) : MIN_SECONDS;
};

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

// POST /api/progress/:course/lessons/:lessonId  (mark done, see the rules above)
export const complete_lesson = async (req, res) => {
    const { course, lessonId } = req.params;
    try {
        const current = await progressTable.findOne({ user: req.user.id, course });
        if (current?.completedLessons.includes(lessonId)) return res.json({ success: true, data: shape(current) });
        const openedAt = current?.opened?.get(lessonId);
        if (!openedAt) return res.status(403).json({ success: false, code: "LESSON_NOT_OPENED", message: "Open the lesson first" });
        const need = await requiredSeconds(course, lessonId);
        const spent = (Date.now() - new Date(openedAt).getTime()) / 1000;
        if (spent < need) {
            const left = Math.ceil(need - spent);
            return res.status(409).json({ success: false, code: "TOO_SOON", secondsLeft: left, message: `Finish the lesson first: about ${left >= 60 ? `${Math.ceil(left / 60)} min` : `${left} s`} left` });
        }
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
