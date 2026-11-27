import forumPostTable from "../models/forumPost.model.js";
import onlineCourseTable from "../models/onlineCourse.model.js";
import applicationTable from "../models/application.model.js";
import { inform } from "../utils/notify.js";
import { feeDue } from "./onlineFees.controller.js";
import { serverError } from "../utils/http.js";

// The discussion forum of each Online course: topics and replies.
// Who takes part: the course's students (enrolled, fee paid), its teachers and admins.
// Teachers and admins can pin and lock topics and remove any post; a topic's author or a teacher can mark a reply as the answer.

const text = (value, max) => (typeof value === "string" ? value.replace(/\r\n/g, "\n").trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const AUTHOR = "fullName firstName lastName avatar role";
const PAGE = 20;
const POSTS_PER_MINUTE = 5;     // a simple guard against floods

// The account's place in the course: "staff", "student", or null (no access)
const accessTo = async (account, courseId) => {
    if (!isId(courseId)) return { role: null };
    const course = await onlineCourseTable.findById(courseId, "title teachers").lean();
    if (!course) return { role: null };
    if (account.role === "admin" || course.teachers.some((t) => String(t) === String(account._id))) return { role: "staff", course };
    if (account.role !== "student") return { role: null, course };
    const enrollment = await applicationTable.findOne({ course: courseId, student: account._id, status: { $in: ["approved", "completed"] } }, "fee").lean();
    if (!enrollment) return { role: null, course };
    if (feeDue(enrollment)) return { role: null, course, feeDue: true };
    return { role: "student", course };
};
const denied = (res, access) => access.feeDue
    ? res.status(402).json({ success: false, code: "FEE_DUE", message: "Pay the course fee to open your classroom." })
    : res.status(404).json({ success: false, message: "Course not found" });

const shapeAuthor = (u) => u && { _id: u._id, fullName: u.fullName || [u.firstName, u.lastName].filter(Boolean).join(" "), avatar: u.avatar, staff: ["admin", "teacher"].includes(u.role), role: u.role };
const shapePost = (p, account, role) => ({
    _id: p._id, thread: p.thread, title: p.title,
    body: p.deletedAt ? "" : p.body, deleted: !!p.deletedAt,
    author: p.deletedAt ? null : shapeAuthor(p.author),
    pinned: p.pinned, locked: p.locked, answer: p.answer, replyCount: p.replyCount,
    lastActivityAt: p.lastActivityAt, createdAt: p.createdAt, editedAt: p.editedAt,
    mine: !p.deletedAt && String(p.author?._id || p.author) === String(account._id),
    canEdit: !p.deletedAt && String(p.author?._id || p.author) === String(account._id),
    canRemove: !p.deletedAt && (role === "staff" || String(p.author?._id || p.author) === String(account._id))
});

const tooFast = async (account) =>
    (await forumPostTable.countDocuments({ author: account._id, createdAt: { $gt: new Date(Date.now() - 60 * 1000) } })) >= POSTS_PER_MINUTE;

// GET /api/online/forum — the courses whose forum the account can open, with activity
export const forum_courses = async (req, res) => {
    try {
        const account = req.account;
        let courses;
        if (account.role === "admin") courses = await onlineCourseTable.find({ "deleted.at": null }, "title teachers").sort({ title: 1 }).lean();
        else if (account.role === "teacher") courses = await onlineCourseTable.find({ teachers: account._id }, "title teachers").sort({ title: 1 }).lean();
        else {
            const enrolled = await applicationTable.find({ student: account._id, status: { $in: ["approved", "completed"] } }, "course fee").lean();
            const ids = enrolled.filter((e) => !feeDue(e)).map((e) => e.course);
            courses = await onlineCourseTable.find({ _id: { $in: ids } }, "title teachers").sort({ title: 1 }).lean();
        }
        const ids = courses.map((c) => c._id);
        const stats = await forumPostTable.aggregate([
            { $match: { course: { $in: ids }, thread: null, deletedAt: null } },
            { $group: { _id: "$course", topics: { $sum: 1 }, unanswered: { $sum: { $cond: [{ $and: [{ $eq: ["$answer", null] }, { $eq: ["$replyCount", 0] }] }, 1, 0] } }, lastActivityAt: { $max: "$lastActivityAt" } } }
        ]);
        const byCourse = Object.fromEntries(stats.map((s) => [String(s._id), s]));
        return res.json({
            success: true,
            data: courses.map((c) => ({ _id: c._id, title: c.title, topics: byCourse[c._id]?.topics || 0, unanswered: byCourse[c._id]?.unanswered || 0, lastActivityAt: byCourse[c._id]?.lastActivityAt || null }))
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/forum/:courseId?search=&page=&filter=unanswered|mine
export const list_topics = async (req, res) => {
    try {
        const access = await accessTo(req.account, req.params.courseId);
        if (!access.role) return denied(res, access);
        const filter = { course: req.params.courseId, thread: null, deletedAt: null };
        const search = text(req.query.search, 80);
        if (search) filter.$or = [{ title: new RegExp(escapeRe(search), "i") }, { body: new RegExp(escapeRe(search), "i") }];
        if (req.query.filter === "unanswered") Object.assign(filter, { replyCount: 0, answer: null });
        if (req.query.filter === "mine") filter.author = req.account._id;
        const page = Math.max(1, Number(req.query.page) || 1);
        const [topics, total] = await Promise.all([
            forumPostTable.find(filter).sort({ pinned: -1, lastActivityAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).populate("author", AUTHOR).lean(),
            forumPostTable.countDocuments(filter)
        ]);
        return res.json({
            success: true,
            data: {
                course: { _id: access.course._id, title: access.course.title },
                role: access.role,
                topics: topics.map((t) => ({ ...shapePost(t, req.account, access.role), body: t.body.slice(0, 220) })),
                total, page, pages: Math.max(1, Math.ceil(total / PAGE))
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/forum/:courseId  { title, body }
export const create_topic = async (req, res) => {
    try {
        const access = await accessTo(req.account, req.params.courseId);
        if (!access.role) return denied(res, access);
        const title = text(req.body.title, 140), body = text(req.body.body, 5000);
        if (title.length < 3) return res.status(400).json({ success: false, message: "Give your topic a short title" });
        if (body.length < 2) return res.status(400).json({ success: false, message: "Write your question or message" });
        if (await tooFast(req.account)) return res.status(429).json({ success: false, message: "You are posting very fast. Please wait a minute." });
        const topic = await forumPostTable.create({ course: req.params.courseId, author: req.account._id, title, body, lastActivityAt: new Date() });
        // The course's teachers hear about new topics
        const teachers = (access.course.teachers || []).filter((t) => String(t) !== String(req.account._id));
        inform(teachers, { type: "forum", title: `New question in ${access.course.title}: ${title}`, body: `${req.account.fullName || ""}`, link: `/online/forum/${req.params.courseId}/${topic._id}` });
        await topic.populate("author", AUTHOR);
        return res.status(201).json({ success: true, message: "Topic posted", data: shapePost(topic.toObject(), req.account, access.role) });
    } catch (error) {
        return serverError(res, error);
    }
};

// The topic (with access checked) or a response already sent
const topicFor = async (req, res, id) => {
    const topic = isId(id) ? await forumPostTable.findOne({ _id: id, thread: null }) : null;
    if (!topic) { res.status(404).json({ success: false, message: "Topic not found" }); return null; }
    const access = await accessTo(req.account, topic.course);
    if (!access.role) { denied(res, access); return null; }
    if (topic.deletedAt && access.role !== "staff") { res.status(404).json({ success: false, message: "Topic not found" }); return null; }
    return { topic, access };
};

// GET /api/online/forum/topics/:id — the topic and its replies
export const get_topic = async (req, res) => {
    try {
        const found = await topicFor(req, res, req.params.id);
        if (!found) return;
        const { topic, access } = found;
        await topic.populate("author", AUTHOR);
        const replies = await forumPostTable.find({ thread: topic._id }).sort({ createdAt: 1 }).populate("author", AUTHOR).lean();
        const isAuthor = String(topic.author?._id) === String(req.account._id);
        return res.json({
            success: true,
            data: {
                course: { _id: access.course._id, title: access.course.title },
                role: access.role,
                topic: shapePost(topic.toObject(), req.account, access.role),
                replies: replies.map((r) => shapePost(r, req.account, access.role)),
                canModerate: access.role === "staff",
                canMarkAnswer: access.role === "staff" || isAuthor
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/forum/topics/:id/replies  { body }
export const reply_topic = async (req, res) => {
    try {
        const found = await topicFor(req, res, req.params.id);
        if (!found) return;
        const { topic, access } = found;
        if (topic.deletedAt) return res.status(404).json({ success: false, message: "Topic not found" });
        if (topic.locked && access.role !== "staff") return res.status(403).json({ success: false, message: "This topic is closed for replies" });
        const body = text(req.body.body, 5000);
        if (body.length < 2) return res.status(400).json({ success: false, message: "Write your reply" });
        if (await tooFast(req.account)) return res.status(429).json({ success: false, message: "You are posting very fast. Please wait a minute." });
        const reply = await forumPostTable.create({ course: topic.course, thread: topic._id, author: req.account._id, body });
        await forumPostTable.updateOne({ _id: topic._id }, { $inc: { replyCount: 1 }, $set: { lastActivityAt: reply.createdAt } });
        // Everyone in the conversation hears about it (the topic's author and earlier repliers), except the writer
        const earlier = await forumPostTable.distinct("author", { thread: topic._id, deletedAt: null });
        const people = [topic.author, ...earlier].filter((p) => String(p) !== String(req.account._id));
        const staff = access.role === "staff";
        inform(people, {
            type: "forum",
            title: staff ? `Your teacher replied: ${topic.title}` : `New reply: ${topic.title}`,
            body: `${req.account.fullName || ""}: ${body.slice(0, 140)}`,
            link: `/online/forum/${topic.course}/${topic._id}`
        });
        await reply.populate("author", AUTHOR);
        return res.status(201).json({ success: true, message: "Reply posted", data: shapePost(reply.toObject(), req.account, access.role) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/online/forum/posts/:id  { title?, body } — authors edit their own posts
export const edit_post = async (req, res) => {
    try {
        const post = isId(req.params.id) ? await forumPostTable.findOne({ _id: req.params.id, deletedAt: null }) : null;
        if (!post || String(post.author) !== String(req.account._id)) return res.status(404).json({ success: false, message: "Post not found" });
        const access = await accessTo(req.account, post.course);
        if (!access.role) return denied(res, access);
        const body = text(req.body.body, 5000);
        if (body.length < 2) return res.status(400).json({ success: false, message: "Write your message" });
        if (!post.thread && req.body.title !== undefined) {
            const title = text(req.body.title, 140);
            if (title.length < 3) return res.status(400).json({ success: false, message: "Give your topic a short title" });
            post.title = title;
        }
        post.body = body;
        post.editedAt = new Date();
        await post.save();
        await post.populate("author", AUTHOR);
        return res.json({ success: true, message: "Saved", data: shapePost(post.toObject(), req.account, access.role) });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/online/forum/posts/:id — the author, a teacher of the course or an admin
export const remove_post = async (req, res) => {
    try {
        const post = isId(req.params.id) ? await forumPostTable.findOne({ _id: req.params.id, deletedAt: null }) : null;
        if (!post) return res.status(404).json({ success: false, message: "Post not found" });
        const access = await accessTo(req.account, post.course);
        const mine = String(post.author) === String(req.account._id);
        if (!access.role || (!mine && access.role !== "staff")) return res.status(404).json({ success: false, message: "Post not found" });
        post.deletedAt = new Date();
        await post.save();
        if (post.thread) {
            await forumPostTable.updateOne({ _id: post.thread }, { $inc: { replyCount: -1 } });
            await forumPostTable.updateOne({ _id: post.thread, answer: post._id }, { $set: { answer: null } });
        }
        if (!mine) inform(post.author, { type: "forum", title: "A moderator removed your post", body: post.title || post.body.slice(0, 140), link: `/online/forum/${post.course}${post.thread ? `/${post.thread}` : ""}` });
        return res.json({ success: true, message: post.thread ? "Reply removed" : "Topic removed" });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/online/forum/topics/:id  { pinned?, locked?, answer? }
//   pinned / locked: teachers and admins; answer (a reply id, or null): teachers, admins and the topic's author
export const moderate_topic = async (req, res) => {
    try {
        const found = await topicFor(req, res, req.params.id);
        if (!found) return;
        const { topic, access } = found;
        const staff = access.role === "staff";
        if ((req.body.pinned !== undefined || req.body.locked !== undefined) && !staff) return res.status(403).json({ success: false, message: "Only teachers and admins can do this" });
        if (req.body.pinned !== undefined) topic.pinned = !!req.body.pinned;
        if (req.body.locked !== undefined) topic.locked = !!req.body.locked;
        if (req.body.answer !== undefined) {
            if (!staff && String(topic.author) !== String(req.account._id)) return res.status(403).json({ success: false, message: "Only the topic's author or a teacher can choose the answer" });
            if (req.body.answer === null) topic.answer = null;
            else {
                const reply = isId(req.body.answer) ? await forumPostTable.findOne({ _id: req.body.answer, thread: topic._id, deletedAt: null }, "author") : null;
                if (!reply) return res.status(400).json({ success: false, message: "Reply not found" });
                topic.answer = reply._id;
                if (String(reply.author) !== String(req.account._id)) inform(reply.author, { type: "forum", title: `Your reply was marked as the answer: ${topic.title}`, link: `/online/forum/${topic.course}/${topic._id}` });
            }
        }
        await topic.save();
        return res.json({ success: true, message: "Saved", data: { pinned: topic.pinned, locked: topic.locked, answer: topic.answer } });
    } catch (error) {
        return serverError(res, error);
    }
};
