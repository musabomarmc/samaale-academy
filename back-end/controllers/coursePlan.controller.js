import onlineCourseTable from "../models/onlineCourse.model.js";
import { lastClassStatus } from "../utils/coursePlan.js";
import { somaliDay } from "../utils/onlineEnrollments.js";
import { serverError } from "../utils/http.js";

// The course plan (utils/coursePlan.js), for the course's teachers and admins:
//   GET    /api/online/teach/:id/plan                  the topics, what is done, and whether the last class is logged
//   PUT    /api/online/teach/:id/plan                  { topics: [{ _id?, title }] } the list itself (ticks are kept)
//   PATCH  /api/online/teach/:id/plan/:topicId          { done, day?, note? } tick or untick a topic
//   POST   /api/online/teach/:id/plan/skip              { day } "no new topic" for a class day (review, test…)

const MAX_TOPICS = 100;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

const courseFor = async (req) => {
    if (!isId(req.params.id)) return null;
    const course = await onlineCourseTable.findById(req.params.id, "title teachers schedule roadmap plan planDays");
    if (!course) return null;
    if (req.account.role === "admin" || course.teachers.some((t) => String(t) === String(req.account._id))) return course;
    return null;
};
const NOT_FOUND = { success: false, message: "Course not found" };

const shape = (course) => ({
    plan: course.plan.map((t) => ({ _id: t._id, title: t.title, doneAt: t.doneAt, doneDay: t.doneDay, note: t.note })),
    roadmap: (course.roadmap || []).map((s) => s.title),
    lastClass: lastClassStatus(course),
    skipped: course.planDays?.skipped || [],
    today: somaliDay()
});

export const get_plan = async (req, res) => {
    try {
        const course = await courseFor(req);
        if (!course) return res.status(404).json(NOT_FOUND);
        return res.json({ success: true, data: shape(course) });
    } catch (error) {
        return serverError(res, error);
    }
};

export const save_plan = async (req, res) => {
    const list = Array.isArray(req.body.topics) ? req.body.topics : [];
    const topics = list.map((t) => ({ _id: isId(t?._id) ? String(t._id) : null, title: text(t?.title, 160) })).filter((t) => t.title);
    if (topics.length > MAX_TOPICS) return res.status(400).json({ success: false, message: `A course plan can have up to ${MAX_TOPICS} topics` });
    try {
        const course = await courseFor(req);
        if (!course) return res.status(404).json(NOT_FOUND);
        const before = new Map(course.plan.map((t) => [String(t._id), t]));
        course.plan = topics.map((t) => {
            const kept = t._id && before.get(t._id);
            return kept ? { _id: kept._id, title: t.title, doneAt: kept.doneAt, doneDay: kept.doneDay, note: kept.note, doneBy: kept.doneBy } : { title: t.title };
        });
        await course.save();
        return res.json({ success: true, message: "Course plan saved", data: shape(course) });
    } catch (error) {
        return serverError(res, error);
    }
};

export const tick_topic = async (req, res) => {
    const done = req.body.done === true;
    const today = somaliDay();
    const day = DAY_RE.test(req.body.day || "") ? req.body.day : today;
    if (done && day > today) return res.status(400).json({ success: false, message: "Choose today or an earlier class day" });
    try {
        const course = await courseFor(req);
        if (!course) return res.status(404).json(NOT_FOUND);
        const topic = isId(req.params.topicId) ? course.plan.id(req.params.topicId) : null;
        if (!topic) return res.status(404).json({ success: false, message: "Topic not found" });
        Object.assign(topic, done
            ? { doneAt: new Date(), doneDay: day, note: text(req.body.note, 500), doneBy: req.account._id }
            : { doneAt: null, doneDay: "", note: "", doneBy: undefined });
        await course.save();
        return res.json({ success: true, message: done ? "Marked as taught" : "Marked as not taught yet", data: shape(course) });
    } catch (error) {
        return serverError(res, error);
    }
};

export const skip_day = async (req, res) => {
    const day = DAY_RE.test(req.body.day || "") ? req.body.day : null;
    if (!day || day > somaliDay()) return res.status(400).json({ success: false, message: "Choose a class day" });
    try {
        const course = await courseFor(req);
        if (!course) return res.status(404).json(NOT_FOUND);
        const skipped = new Set(course.planDays?.skipped || []);
        skipped.add(day);
        course.planDays = { ...(course.planDays?.toObject?.() || {}), skipped: [...skipped].sort().slice(-60) };
        await course.save();
        return res.json({ success: true, message: "Noted: no new topic in that class", data: shape(course) });
    } catch (error) {
        return serverError(res, error);
    }
};
