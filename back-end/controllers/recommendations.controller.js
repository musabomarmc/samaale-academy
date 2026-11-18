import userTable from "../models/auth.model.js";
import progressTable from "../models/progress.model.js";
import applicationTable from "../models/application.model.js";
import onlineCourseTable from "../models/onlineCourse.model.js";
import offlineCourseTable from "../models/offlineCourse.model.js";
import subscriptionTable from "../models/subscription.model.js";
import { COURSE_IDS } from "../config/academics.js";
import { COURSE_LESSONS, COURSE_NAMES } from "../config/plans.js";
import { serverError } from "../utils/http.js";

// What a learner should do next, worked out from what they have started and finished, the course they said they want
// to start with, their free-trial course, and how the academy's courses lead into each other.

// A course the learner should know first, and the courses that naturally follow it
const PREREQUISITES = { reactjs: ["javascript"], nodejs: ["javascript"], "react-native": ["reactjs"] };
const FOLLOW_UPS = { javascript: ["reactjs", "nodejs"], reactjs: ["react-native", "nodejs"], nodejs: ["reactjs"] };
// An Online course (catalog id) teaches the same thing as this self-paced course
const ONLINE_TOPIC = { javascript: "javascript", react: "reactjs", nodejs: "nodejs", "react-native": "react-native" };
const FIRST_COURSE = "javascript";

const DAY = 24 * 60 * 60 * 1000;

// GET /api/recommendations?limit=6 → [{ kind: "course" | "online", …, reason: { code, name? }, score }] best first
export const my_recommendations = async (req, res) => {
    const limit = Math.min(12, Math.max(1, Number.parseInt(req.query.limit, 10) || 6));
    try {
        const now = new Date();
        const [user, records, applications, trial, customCourses, onlineRuns] = await Promise.all([
            userTable.findById(req.user.id, "role student.interest").lean(),
            progressTable.find({ user: req.user.id }).lean(),
            applicationTable.find({ student: req.user.id, status: { $in: ["pending", "approved", "completed"] } }, "course").lean(),
            subscriptionTable.findOne({ user: req.user.id, plan: "trial", status: "active", expiresAt: { $gt: now } }, "trialCourses").lean(),
            offlineCourseTable.find({ status: "published" }, "slug title category").lean(),
            onlineCourseTable.find({ published: true, "teachers.0": { $exists: true }, availability: { $in: ["open", "upcoming"] }, "approval.status": "approved" },
                "title slug summary category level price template coverImage schedule.startDate availability").lean()
        ]);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });

        const name = (id) => COURSE_NAMES[id] || id;
        const categoryOf = Object.fromEntries(customCourses.map((c) => [c.slug, c.category]));
        const percentOf = (record) => Math.min(100, Math.round((record.completedLessons.length / Math.max(1, COURSE_LESSONS[record.course] || 1)) * 100));

        const started = new Map(records.filter((r) => COURSE_IDS.includes(r.course)).map((r) => [r.course, percentOf(r)]));
        const finished = new Set([...started].filter(([, percent]) => percent >= 100).map(([id]) => id));
        const interest = COURSE_IDS.includes(user.student?.interest) ? user.student.interest : null;
        const trialCourses = trial?.trialCourses || [];
        const noSignals = !started.size && !interest;

        // Each candidate keeps its best-scoring reason
        const picks = new Map();
        const offer = (id, score, code, reasonName) => {
            if (finished.has(id)) return;
            const best = picks.get(id);
            if (!best || score > best.score) picks.set(id, { score, reason: { code, ...(reasonName && { name: reasonName }) } });
        };

        for (const id of COURSE_IDS) {
            const percent = started.get(id);
            if (percent !== undefined) {
                // Unfinished courses come first: the closer to the end, the higher
                offer(id, 100 + percent / 2, "continue");
                continue;
            }
            offer(id, 10, "popular");
            if (id === interest) offer(id, 60, "interest");
            if (trialCourses.includes(id)) offer(id, 50, "trial");
            if (noSignals && id === FIRST_COURSE) offer(id, 70, "start");

            // The next step after something finished (or nearly finished)
            for (const [from, next] of Object.entries(FOLLOW_UPS)) {
                if (!next.includes(id)) continue;
                const percentFrom = started.get(from) ?? 0;
                if (finished.has(from)) offer(id, 80, "after", name(from));
                else if (percentFrom >= 50) offer(id, 55, "after", name(from));
            }
            // Courses on the same subject as ones the learner already takes
            const category = categoryOf[id];
            if (category) {
                const sameSubject = [...started.keys()].find((other) => (categoryOf[other] || "programming") === category);
                if (sameSubject) offer(id, 35, "similar", name(sameSubject));
            }
        }

        // A course the learner wants (or is studying) needs its foundation first
        for (const wanted of new Set([...started.keys(), interest, ...trialCourses].filter(Boolean))) {
            for (const base of PREREQUISITES[wanted] || []) {
                if (COURSE_IDS.includes(base) && !started.has(base)) offer(base, 75, "foundation", name(wanted));
            }
        }
        // …and a course whose foundation is missing is not the right next step yet
        for (const [id, pick] of picks) {
            const missing = (PREREQUISITES[id] || []).some((base) => COURSE_IDS.includes(base) && !started.has(base));
            if (missing && started.get(id) === undefined && pick.reason.code !== "interest" && pick.reason.code !== "trial") pick.score -= 40;
        }

        const selfPaced = [...picks].map(([id, { score, reason }]) => ({ kind: "course", id, name: name(id), reason, score }));

        // Online courses: those that teach what the learner studies or wants, not already applied for
        const applied = new Set(applications.map((a) => String(a.course)));
        const topics = new Set([...started.keys(), interest].filter(Boolean));
        const online = onlineRuns
            .filter((c) => !applied.has(String(c._id)))
            .map((c) => {
                const topic = ONLINE_TOPIC[c.template];
                let score = 20;
                let reason = { code: "online" };
                if (topic && topics.has(topic)) { score = 70; reason = { code: "matches", name: name(topic) }; }
                else if (c.template === "full-stack" && started.size >= 2) { score = 60; reason = { code: "fullstack" }; }
                else if (topic && FOLLOW_UPS[topic]?.some((next) => topics.has(next))) { score = 40; reason = { code: "foundation-online", name: name(topic) }; }
                const startsIn = c.schedule?.startDate ? new Date(c.schedule.startDate) - now : null;
                if (startsIn !== null && startsIn > 0 && startsIn < 30 * DAY) score += 8;
                if (noSignals && c.level === "Beginner") score += 5;
                return {
                    kind: "online", id: String(c._id), slug: c.slug, title: c.title, summary: c.summary, category: c.category, level: c.level,
                    price: c.price, coverImage: c.coverImage ? `/uploads/course-images/${c.coverImage}` : "", startDate: c.schedule?.startDate || null,
                    reason, score
                };
            })
            .sort((a, b) => b.score - a.score);

        // At most two Online courses, placed by score among the self-paced ones
        const merged = [...selfPaced.sort((a, b) => b.score - a.score), ...online.slice(0, 2)].sort((a, b) => b.score - a.score);
        return res.json({ success: true, data: merged.slice(0, limit) });
    } catch (error) {
        return serverError(res, error);
    }
};
