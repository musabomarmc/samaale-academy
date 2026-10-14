import fs from "fs";
import path from "path";
import crypto from "crypto";
import offlineCourseTable, { OFFLINE_CATEGORIES, OFFLINE_LEVELS, OFFLINE_COLORS } from "../models/offlineCourse.model.js";
import courseVideoTable from "../models/courseVideo.model.js";
import progressTable from "../models/progress.model.js";
import certificateTable from "../models/certificate.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import subscriptionTable from "../models/subscription.model.js";
import { COURSE_IDS } from "../config/academics.js";
import { COURSE_LESSONS, COURSE_NAMES } from "../config/plans.js";
import { COURSE_IMAGE_DIR, COURSE_IMAGE_RE, COURSE_VIDEO_DIR } from "../config/upload.js";
import { signedInAccount } from "../middleware/auth.middleware.js";
import { BUILT_IN_IDS, lessonCount, loadSelfPacedCourses } from "../utils/selfPacedCourses.js";
import { inform, informAdmins } from "../utils/notify.js";
import { serverError } from "../utils/http.js";

// Offline → self-paced courses: the built-in courses plus the ones admins and teachers create here.
// A teacher's course is published once an admin approves it; admins publish their own straight away.

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const PART_ID = /^[a-z0-9-]{3,60}$/;
const newPartId = (title) => `${(title || "part").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "part"}-${crypto.randomBytes(3).toString("hex")}`;
const imageUrl = (name) => (name ? `/uploads/course-images/${name}` : null);
const minutesOf = (course) => (course.sections || []).reduce((n, s) => n + s.lessons.reduce((m, l) => m + (l.durationMinutes || 0), 0), 0);
const MANAGE_LINK = "/offline/courses";
// course ids that would clash with a built-in course or a page address
const RESERVED = new Set([...BUILT_IN_IDS, "new", "online", "offline", "admin", "api", "learn"]);

const readImage = (value) => {
    const name = String(value || "").replace(/^\/uploads\/course-images\//, "");
    return COURSE_IMAGE_RE.test(name) && fs.existsSync(path.join(COURSE_IMAGE_DIR, name)) ? name : "";
};

const slugFor = async (title) => {
    const base = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "course";
    for (let n = 1; n < 200; n++) {
        const slug = n === 1 ? base : `${base}-${n}`;
        if (!RESERVED.has(slug) && slug.length >= 2 && !(await offlineCourseTable.exists({ slug }))) return slug;
    }
    return `${base}-${crypto.randomBytes(3).toString("hex")}`;
};

// Checks and cleans the course form. Returns { values } or { error }.
const readCourseForm = (body) => {
    const title = text(body.title, 100);
    if (title.length < 3) return { error: "Give the course a title (at least 3 characters)" };
    const category = OFFLINE_CATEGORIES.includes(body.category) ? body.category : null;
    if (!category) return { error: "Choose a category" };
    const level = OFFLINE_LEVELS.includes(body.level) ? body.level : null;
    if (!level) return { error: "Choose a level" };
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0 || price > 1000) return { error: "The price must be from $0 to $1,000" };

    const sections = [];
    for (const [si, s] of (Array.isArray(body.sections) ? body.sections : []).entries()) {
        const sectionTitle = text(s?.title, 120);
        if (sectionTitle.length < 2) return { error: `Section ${si + 1} needs a title` };
        const lessons = [];
        for (const [li, l] of (Array.isArray(s.lessons) ? s.lessons : []).entries()) {
            const lessonTitle = text(l?.title, 140);
            if (lessonTitle.length < 2) return { error: `Section ${si + 1}, lesson ${li + 1} needs a title` };
            const minutes = l.durationMinutes === "" || l.durationMinutes == null ? null : Number(l.durationMinutes);
            if (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 600)) return { error: `"${lessonTitle}": the duration must be 1 to 600 minutes` };
            lessons.push({ id: PART_ID.test(l.id || "") ? l.id : newPartId(lessonTitle), title: lessonTitle, durationMinutes: minutes, notes: text(l.notes, 20000) });
        }
        if (lessons.length > 60) return { error: `Section ${si + 1} can have up to 60 lessons` };
        sections.push({ id: PART_ID.test(s.id || "") ? s.id : newPartId(sectionTitle), title: sectionTitle, lessons });
    }
    if (sections.length > 30) return { error: "A course can have up to 30 sections" };
    const ids = sections.flatMap((s) => s.lessons.map((l) => l.id));
    if (new Set(ids).size !== ids.length) return { error: "Two lessons have the same id. Reload the page and try again." };

    return {
        values: {
            title, category, level, price: Math.round(price * 100) / 100, sections,
            summary: text(body.summary, 300), description: text(body.description, 3000),
            color: OFFLINE_COLORS.includes(body.color) ? body.color : "blue",
            instructor: text(body.instructor, 80), coverImage: readImage(body.coverImage)
        }
    };
};

// What learners see of a published course (content: with the lessons and their notes)
const shapePublic = (c, { content = false } = {}) => ({
    id: c.slug, title: c.title, summary: c.summary, description: c.description, category: c.category, level: c.level, color: c.color,
    instructor: c.instructor, coverImage: imageUrl(c.coverImage), price: c.price, lessons: lessonCount(c), minutes: minutesOf(c),
    ...(content && { sections: c.sections.map((s) => ({ id: s.id, title: s.title, lessons: s.lessons.map((l) => ({ id: l.id, title: l.title, durationMinutes: l.durationMinutes, notes: l.notes })) })) })
});

const shapeManage = (c) => ({
    ...c, coverImageUrl: imageUrl(c.coverImage), lessons: lessonCount(c), minutes: minutesOf(c),
    createdBy: c.createdBy?._id ? { _id: c.createdBy._id, fullName: c.createdBy.fullName } : c.createdBy
});

// Admins change every course; teachers change their own while it is not published
const editable = (req, course) =>
    req.account.role === "admin" || (String(course.createdBy?._id || course.createdBy) === String(req.account._id) && course.status !== "published");

const courseById = (id) => (isId(id) ? offlineCourseTable.findById(id) : null);

// ---------- learners ----------

// GET /api/offline/courses — the published courses for the catalog
export const public_courses = async (req, res) => {
    try {
        const courses = await offlineCourseTable.find({ status: "published" }).sort({ publishedAt: 1 }).lean();
        return res.json({ success: true, data: courses.map((c) => shapePublic(c)) });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/offline/courses/:slug — a course with its lessons (teachers and admins can also open drafts to preview them)
export const public_course = async (req, res) => {
    try {
        const course = await offlineCourseTable.findOne({ slug: String(req.params.slug || "") }).lean();
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        if (course.status !== "published") {
            const account = await signedInAccount(req);
            if (!["admin", "teacher"].includes(account?.role)) return res.status(404).json({ success: false, message: "Course not found" });
        }
        return res.json({ success: true, data: { ...shapePublic(course, { content: true }), status: course.status } });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- staff ----------

// GET /api/offline/manage/courses — built-in courses and created ones (teachers: published ones and their own)
export const manage_courses = async (req, res) => {
    try {
        const admin = req.account.role === "admin";
        const [custom, videos] = await Promise.all([
            offlineCourseTable.find(admin ? {} : { $or: [{ status: "published" }, { createdBy: req.account._id }] }).sort({ updatedAt: -1 }).populate("createdBy", "fullName").lean(),
            courseVideoTable.aggregate([{ $match: { status: { $in: ["approved", "pending"] } } }, { $group: { _id: { course: "$course", status: "$status" }, n: { $sum: 1 } } }])
        ]);
        const videoCount = (course, status) => videos.find((v) => v._id.course === course && v._id.status === status)?.n || 0;
        return res.json({
            success: true,
            builtIn: BUILT_IN_IDS.map((id) => ({ id, title: COURSE_NAMES[id], lessons: COURSE_LESSONS[id], videos: videoCount(id, "approved"), pendingVideos: videoCount(id, "pending") })),
            data: custom.map((c) => ({ ...shapeManage(c), sections: undefined, videos: videoCount(c.slug, "approved"), pendingVideos: videoCount(c.slug, "pending") })),
            pending: admin ? custom.filter((c) => c.status === "pending").length : 0
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/offline/manage/courses/:id
export const manage_course = async (req, res) => {
    try {
        const course = await offlineCourseTable.findById(isId(req.params.id) ? req.params.id : null).populate("createdBy", "fullName").lean();
        const mine = course && String(course.createdBy?._id) === String(req.account._id);
        if (!course || (req.account.role !== "admin" && !mine && course.status !== "published")) return res.status(404).json({ success: false, message: "Course not found" });
        return res.json({ success: true, data: { ...shapeManage(course), canEdit: editable(req, course) } });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/offline/manage/courses — a new course, saved as a draft
export const create_course = async (req, res) => {
    const { values, error } = readCourseForm(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        const course = await offlineCourseTable.create({ ...values, instructor: values.instructor || req.account.fullName, slug: await slugFor(values.title), createdBy: req.account._id });
        return res.status(201).json({ success: true, message: "Course created as a draft. Add its lessons, then publish it.", data: shapeManage(course.toObject()) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/offline/manage/courses/:id
export const update_course = async (req, res) => {
    const { values, error } = readCourseForm(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        const course = await courseById(req.params.id);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        if (!editable(req, course)) return res.status(403).json({ success: false, message: "Only an admin can change a published course" });
        if (course.status === "published" && !values.sections.some((s) => s.lessons.length)) return res.status(400).json({ success: false, message: "A published course needs at least one lesson" });
        course.set(values);
        await course.save();
        if (course.status === "published") await loadSelfPacedCourses();
        return res.json({ success: true, message: "Course saved", data: shapeManage(course.toObject()) });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/offline/manage/courses/:id/submit — a teacher sends their course for approval
export const submit_course = async (req, res) => {
    try {
        const course = await courseById(req.params.id);
        if (!course || !editable(req, course)) return res.status(404).json({ success: false, message: "Course not found" });
        if (course.status !== "draft") return res.status(409).json({ success: false, message: "This course is already waiting for approval or published" });
        if (!lessonCount(course)) return res.status(400).json({ success: false, message: "Add at least one lesson before sending the course for approval" });
        course.status = "pending";
        course.submittedAt = new Date();
        await course.save();
        informAdmins({ type: "course", title: `Course to approve: ${course.title}`, body: `${req.account.fullName} · ${lessonCount(course)} lessons`, link: `${MANAGE_LINK}/${course._id}` });
        return res.json({ success: true, message: "Sent for approval. An admin will review your course." });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/offline/manage/courses/:id/review  { decision: "publish" | "changes", note } — admins
export const review_course = async (req, res) => {
    const decision = req.body.decision;
    const note = text(req.body.note, 1000);
    if (!["publish", "changes"].includes(decision)) return res.status(400).json({ success: false, message: "Choose publish or ask for changes" });
    if (decision === "changes" && note.length < 3) return res.status(400).json({ success: false, message: "Tell the teacher what to change" });
    try {
        const course = await courseById(req.params.id);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        if (course.status !== "pending") return res.status(409).json({ success: false, message: "This course is not waiting for approval" });
        course.review = { note, reviewedBy: req.account._id, reviewedAt: new Date() };
        course.status = decision === "publish" ? "published" : "draft";
        if (decision === "publish") course.publishedAt = new Date();
        await course.save();
        if (decision === "publish") await loadSelfPacedCourses();
        inform(course.createdBy, {
            type: "course",
            title: decision === "publish" ? `Course published: ${course.title}` : `Changes requested: ${course.title}`,
            body: note || "", link: `${MANAGE_LINK}/${course._id}`
        });
        return res.json({ success: true, message: decision === "publish" ? "Course approved and published" : "The teacher has been asked for changes" });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/offline/manage/courses/:id/publish  { published } — admins publish or hide a course
export const publish_course = async (req, res) => {
    try {
        const course = await courseById(req.params.id);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const publish = req.body.published === true;
        if (publish && !lessonCount(course)) return res.status(400).json({ success: false, message: "Add at least one lesson before publishing" });
        course.status = publish ? "published" : "draft";
        if (publish) course.publishedAt = new Date();
        await course.save();
        await loadSelfPacedCourses();
        return res.json({ success: true, message: publish ? "Course published: learners can find it in the catalog" : "Course hidden from the catalog" });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/offline/manage/courses/:id — admins, or the teacher who made a course that was never published.
// A course learners have bought or started is hidden instead, so nobody loses what they paid for.
export const delete_course = async (req, res) => {
    try {
        const course = await courseById(req.params.id);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const own = String(course.createdBy) === String(req.account._id) && course.status !== "published" && !course.publishedAt;
        if (req.account.role !== "admin" && !own) return res.status(403).json({ success: false, message: "Only an admin can delete this course" });
        const [bought, started] = await Promise.all([
            coursePurchaseTable.exists({ course: course.slug, status: { $in: ["active", "pending"] } }),
            progressTable.exists({ course: course.slug })
        ]);
        if (bought || started) return res.status(409).json({ success: false, message: "Learners have started or bought this course. Hide it from the catalog instead of deleting it." });
        const videos = await courseVideoTable.find({ course: course.slug }, "file.filename").lean();
        for (const v of videos) fs.promises.unlink(path.join(COURSE_VIDEO_DIR, v.file.filename)).catch(() => {});
        await Promise.all([course.deleteOne(), courseVideoTable.deleteMany({ course: course.slug })]);
        await loadSelfPacedCourses();
        return res.json({ success: true, message: "Course deleted" });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/offline/manage/report — learners, progress, completions, videos and (admins) sales for the self-paced courses
export const offline_report = async (req, res) => {
    try {
        const admin = req.account.role === "admin";
        const now = new Date();
        const weekAgo = new Date(now - 7 * 86400000);
        const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        const selfPaced = { $not: /^online-/ };
        const [progress, certificates, purchases, videos, learners, activeLearners, newLearners, certificatesTotal, recentCertificates, recentPurchases, plans, trials, monthSales, courses] = await Promise.all([
            progressTable.aggregate([{ $group: { _id: "$course", learners: { $sum: 1 }, done: { $sum: { $size: "$completedLessons" } }, active: { $sum: { $cond: [{ $gte: ["$updatedAt", weekAgo] }, 1, 0] } } } }]),
            certificateTable.aggregate([{ $match: { course: selfPaced } }, { $group: { _id: "$course", n: { $sum: 1 } } }]),
            admin ? coursePurchaseTable.aggregate([{ $match: { status: "active" } }, { $group: { _id: "$course", n: { $sum: 1 }, revenue: { $sum: "$price" } } }]) : [],
            courseVideoTable.aggregate([{ $match: { status: { $in: ["approved", "pending"] } } }, { $group: { _id: { course: "$course", status: "$status" }, n: { $sum: 1 } } }]),
            progressTable.distinct("user"),
            progressTable.distinct("user", { updatedAt: { $gte: weekAgo } }),
            progressTable.distinct("user", { createdAt: { $gte: monthStart } }),
            certificateTable.countDocuments({ course: selfPaced }),
            certificateTable.find({ course: selfPaced }).sort({ issuedAt: -1 }).limit(6).populate("user", "fullName avatar").lean(),
            admin ? coursePurchaseTable.find({ status: "active" }).sort({ updatedAt: -1 }).limit(6).populate("user", "fullName avatar").lean() : [],
            admin ? subscriptionTable.countDocuments({ status: "active", plan: { $ne: "trial" }, expiresAt: { $gt: now } }) : null,
            admin ? subscriptionTable.countDocuments({ status: "active", plan: "trial", expiresAt: { $gt: now } }) : null,
            admin ? coursePurchaseTable.aggregate([{ $match: { status: "active", "review.reviewedAt": { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: "$price" }, n: { $sum: 1 } } }]) : [],
            offlineCourseTable.find({}, "slug title status").lean()
        ]);
        const pick = (list, id) => list.find((x) => x._id === id);
        const videoCount = (id, status) => videos.find((v) => v._id.course === id && v._id.status === status)?.n || 0;
        const drafts = courses.filter((c) => c.status !== "published");
        const rows = COURSE_IDS.map((id) => {
            const p = pick(progress, id) || {};
            const total = COURSE_LESSONS[id] || 0;
            return {
                id, title: COURSE_NAMES[id], builtIn: BUILT_IN_IDS.includes(id), lessons: total,
                learners: p.learners || 0, activeThisWeek: p.active || 0,
                averageProgress: p.learners && total ? Math.min(100, Math.round((p.done / (p.learners * total)) * 100)) : 0,
                completed: pick(certificates, id)?.n || 0,
                videos: videoCount(id, "approved"), pendingVideos: videoCount(id, "pending"),
                ...(admin && { purchases: pick(purchases, id)?.n || 0, revenue: pick(purchases, id)?.revenue || 0 })
            };
        });
        return res.json({
            success: true,
            data: {
                scope: admin ? "all" : "teacher",
                totals: {
                    courses: COURSE_IDS.length, drafts: drafts.length, learners: learners.length, activeThisWeek: activeLearners.length, newThisMonth: newLearners.length,
                    certificates: certificatesTotal,
                    videosToApprove: videos.filter((v) => v._id.status === "pending").reduce((n, v) => n + v.n, 0),
                    coursesToApprove: courses.filter((c) => c.status === "pending").length,
                    ...(admin && {
                        activePlans: plans, activeTrials: trials,
                        coursesSold: purchases.reduce((n, p) => n + p.n, 0), salesTotal: purchases.reduce((n, p) => n + p.revenue, 0),
                        salesThisMonth: monthSales[0]?.total || 0, month: monthStart
                    })
                },
                courses: rows,
                recentCertificates: recentCertificates.filter((c) => c.user).map((c) => ({ _id: c._id, user: c.user, course: COURSE_NAMES[c.course] || c.course, at: c.issuedAt })),
                recentPurchases: recentPurchases.filter((p) => p.user).map((p) => ({ _id: p._id, user: p.user, course: COURSE_NAMES[p.course] || p.course, amount: p.price, at: p.review?.reviewedAt || p.updatedAt }))
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

