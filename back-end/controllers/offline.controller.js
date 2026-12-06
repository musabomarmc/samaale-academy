import fs from "fs";
import path from "path";
import crypto from "crypto";
import offlineCourseTable, { STARTER_CATEGORIES, OFFLINE_LEVELS, OFFLINE_COLORS, CATEGORY_ID } from "../models/offlineCourse.model.js";
import offlineCategoryTable, { seedCategories } from "../models/offlineCategory.model.js";
import courseVideoTable from "../models/courseVideo.model.js";
import progressTable from "../models/progress.model.js";
import certificateTable from "../models/certificate.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import subscriptionTable from "../models/subscription.model.js";
import userTable from "../models/auth.model.js";
import { COURSE_IDS } from "../config/academics.js";
import { COURSE_LESSONS, COURSE_NAMES } from "../config/plans.js";
import { COURSE_IMAGE_DIR, COURSE_IMAGE_RE, COURSE_VIDEO_DIR, MATERIAL_DIR, mayUploadSoftware } from "../config/upload.js";
import { readResources, sendMaterial } from "../utils/lessonMaterials.js";
import { studentMayOpenCourse } from "./courseVideos.controller.js";
import { signedInAccount } from "../middleware/auth.middleware.js";
import { lessonCount, loadSelfPacedCourses, ownsCourse } from "../utils/selfPacedCourses.js";
import { inform, informAdmins } from "../utils/notify.js";
import { serverError } from "../utils/http.js";
import transporter from "../config/email.js";
import { GONE_MESSAGE } from "./online.controller.js";
import { parseVideoLink, VIDEO_LINK_HELP } from "../utils/videoLink.js";
import { videoAccessOf, newCourseLinks, NO_LINK } from "../utils/videoAccess.js";

// Offline → self-paced courses: the built-in courses plus the ones admins and teachers create here.
// A teacher's course is published once an admin approves it; admins publish their own straight away.

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const PART_ID = /^[a-z0-9-]{3,60}$/;
const newPartId = (title) => `${(title || "part").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "part"}-${crypto.randomBytes(3).toString("hex")}`;
const imageUrl = (name) => (name ? `/uploads/course-images/${name}` : null);
const secondsOfLesson = (l) => l.durationSeconds || (l.durationMinutes || 0) * 60;
const minutesOf = (course) => Math.round((course.sections || []).reduce((n, s) => n + s.lessons.reduce((m, l) => m + secondsOfLesson(l), 0), 0) / 60);
const MAX_LESSON_SECONDS = 10 * 3600;
const MANAGE_LINK = "/offline/courses";
// course ids that would clash with a page address
const RESERVED = new Set(["new", "online", "offline", "admin", "api", "learn"]);

const readImage = (value) => {
    const name = String(value || "").replace(/^\/uploads\/course-images\//, "");
    return COURSE_IMAGE_RE.test(name) && fs.existsSync(path.join(COURSE_IMAGE_DIR, name)) ? name : "";
};

const slugFor = async (title) => {
    const base = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "course";
    for (let n = 1; n < 200; n++) {
        const slug = n === 1 ? base : `${base}-${n}`;
        // never the address of a deleted course that learners bought or started: they would get the new course for free
        if (!RESERVED.has(slug) && slug.length >= 2 && !(await offlineCourseTable.exists({ slug })) && !(await coursePurchaseTable.exists({ course: slug })) && !(await progressTable.exists({ course: slug }))) return slug;
    }
    return `${base}-${crypto.randomBytes(3).toString("hex")}`;
};

// Checks and cleans the course form. Returns { values } or { error }.
// The uploaded material files a course uses
const courseFiles = (course) => new Set((course?.sections || []).flatMap((s) => s.lessons.flatMap((l) => (l.resources || []).map((r) => r.file?.filename).filter(Boolean))));
const fileUrl = (name) => `/api/offline/files/${name}`;
// What learners see of a lesson's materials (uploaded files open through the access-checked route)
const shapeResources = (list = []) => list.map((r) => ({
    label: r.label, kind: r.kind, url: r.url, platform: r.platform, note: r.note,
    ...(r.file && { file: { filename: r.file.filename, originalName: r.file.originalName, size: r.file.size, sha256: r.file.sha256, url: fileUrl(r.file.filename) } })
}));

// existing = the saved course (installers already in it may stay), software = may this account add new installers
// videoLinks = may this account add video links (a teacher whose links are off cannot add one as a material either)
const readCourseForm = (body, existing = null, software = false, videoLinks = true) => {
    const kept = courseFiles(existing);
    const keptUrls = new Set((existing?.sections || []).flatMap((s) => s.lessons.flatMap((l) => (l.resources || []).map((r) => r.url).filter(Boolean))));
    const title = text(body.title, 100);
    if (title.length < 3) return { error: "Give the course a title (at least 3 characters)" };
    const category = CATEGORY_ID.test(String(body.category || "")) ? body.category : null;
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
            // the exact length in seconds (37:42 → 2262); older clients send whole minutes
            const given = l.durationSeconds ?? (l.durationMinutes === "" || l.durationMinutes == null ? null : Number(l.durationMinutes) * 60);
            const seconds = given === "" || given == null ? null : Number(given);
            if (seconds !== null && (!Number.isInteger(seconds) || seconds < 1 || seconds > MAX_LESSON_SECONDS)) return { error: `"${lessonTitle}": the time must be from 0:01 to 10:00:00` };
            const minutes = seconds === null ? null : Math.ceil(seconds / 60);
            const videoUrl = text(l.videoUrl, 500);
            const video = parseVideoLink(videoUrl);
            if (videoUrl && !video) return { error: `"${lessonTitle}": ${VIDEO_LINK_HELP}` };
            const materials = readResources(l.resources, { kept, software, videoLinks, keptUrls, where: `"${lessonTitle}"` });
            if (materials.error) return { error: materials.error };
            lessons.push({ id: PART_ID.test(l.id || "") ? l.id : newPartId(lessonTitle), title: lessonTitle, durationMinutes: minutes, durationSeconds: seconds, notes: text(l.notes, 20000), videoUrl: video ? videoUrl : "", ...(video && { video }), resources: materials.resources });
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
            instructor: text(body.instructor, 80), coverImage: readImage(body.coverImage),
            instructorId: isId(body.instructorId) ? String(body.instructorId) : null
        }
    };
};

// A course's category must be a built-in one or one an admin added
const categoryExists = async (id) => {
    await seedCategories(STARTER_CATEGORIES);
    return Boolean(await offlineCategoryTable.exists({ id }));
};

// The chosen instructor must be an active teacher; their name is copied to the course. Returns { values } or { error }.
const withInstructor = async (values, req) => {
    if (!(await categoryExists(values.category))) return { error: "Choose a category" };
    // A teacher's own course: they are its instructor unless an admin changes it later
    if (req.account.role !== "admin" && !values.instructorId) values.instructorId = String(req.account._id);
    if (!values.instructorId) return { values };
    const teacher = await userTable.findOne({ _id: values.instructorId, role: { $in: ["teacher", "admin"] }, status: "active" }, "fullName").lean();
    if (!teacher) return { error: "Choose an instructor from the teachers list" };
    return { values: { ...values, instructor: teacher.fullName } };
};

// The instructor as learners see them (photo, title, short bio). Only a real account that can teach right now counts:
// an active teacher or admin. A course whose instructor was deleted, suspended or is no longer a teacher shows the
// academy itself instead, never a name typed in by hand or someone who is not a teacher.
const INSTRUCTOR_FIELDS = "fullName avatar role status privacy teacher.specialization teacher.academicTitle teacher.bio";
export const ACADEMY_INSTRUCTOR = "Samaale Academy";
const realInstructor = (u) => Boolean(u?._id && u.status === "active" && ["teacher", "admin"].includes(u.role));
// An instructor who hid their public profile is shown as the academy, without a photo or details
const shownInstructor = (u) => realInstructor(u) && u.privacy?.publicProfile !== false;
const shapeInstructor = (u) => (shownInstructor(u) ? {
    _id: u._id, name: u.fullName, avatar: u.avatar || null,
    title: u.teacher?.academicTitle || u.teacher?.specialization || "", bio: u.teacher?.bio || ""
} : null);

// What learners see of a published course (content: with the lessons and their notes)
const shapePublic = (c, { content = false } = {}) => ({
    id: c.slug, title: c.title, summary: c.summary, description: c.description, category: c.category, level: c.level, color: c.color,
    instructor: shownInstructor(c.instructorId) ? c.instructorId.fullName : ACADEMY_INSTRUCTOR, instructorProfile: shapeInstructor(c.instructorId), coverImage: imageUrl(c.coverImage), price: c.price, lessons: lessonCount(c), minutes: minutesOf(c),
    ...(content && { sections: c.sections.map((s) => ({ id: s.id, title: s.title, lessons: s.lessons.map((l) => ({ id: l.id, title: l.title, durationMinutes: l.durationMinutes, durationSeconds: l.durationSeconds ?? null, notes: l.notes, video: l.video?.id ? l.video : null, resources: shapeResources(l.resources) })) })) })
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
        const courses = await offlineCourseTable.find({ status: "published" }).sort({ publishedAt: 1 }).populate("instructorId", INSTRUCTOR_FIELDS).lean();
        return res.json({ success: true, data: courses.map((c) => shapePublic(c)) });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/offline/courses/:slug — a course with its lessons (teachers and admins can also open drafts to preview them)
export const public_course = async (req, res) => {
    try {
        const course = await offlineCourseTable.findOne({ slug: String(req.params.slug || "") }).populate("instructorId", INSTRUCTOR_FIELDS).lean();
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
        const [custom, videos, buyers, starters] = await Promise.all([
            offlineCourseTable.find(admin ? {} : { $or: [{ status: "published" }, { createdBy: req.account._id }, { instructorId: req.account._id }] }).sort({ updatedAt: -1 }).populate("createdBy", "fullName").lean(),
            courseVideoTable.aggregate([{ $match: { status: { $in: ["approved", "pending"] } } }, { $group: { _id: { course: "$course", status: "$status" }, n: { $sum: 1 } } }]),
            coursePurchaseTable.aggregate([{ $match: { status: "active" } }, { $group: { _id: "$course", n: { $sum: 1 } } }]),
            progressTable.aggregate([{ $group: { _id: "$course", n: { $sum: 1 } } }])
        ]);
        const videoCount = (course, status) => videos.find((v) => v._id.course === course && v._id.status === status)?.n || 0;
        const countOf = (list, course) => list.find((x) => x._id === course)?.n || 0;
        return res.json({
            success: true,
            data: custom.map((c) => ({
                ...shapeManage(c), sections: undefined, videos: videoCount(c.slug, "approved"), pendingVideos: videoCount(c.slug, "pending"),
                learners: countOf(starters, c.slug), buyers: countOf(buyers, c.slug),
                // the teacher's own course (created by them or they are its instructor): only these take their videos
                mine: ownsCourse(req.account, c)
            })),
            pending: admin ? custom.filter((c) => c.status === "pending").length : 0
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- categories ----------

// GET /api/offline/categories — the categories admins added (with how many courses use each, for admins)
export const list_categories = async (req, res) => {
    try {
        await seedCategories(STARTER_CATEGORIES);
        const [custom, used] = await Promise.all([
            offlineCategoryTable.find({}, "id label").sort({ createdAt: 1 }).lean(),
            offlineCourseTable.aggregate([{ $group: { _id: "$category", n: { $sum: 1 } } }])
        ]);
        const count = (id) => used.find((u) => u._id === id)?.n || 0;
        return res.json({
            success: true,
            data: custom.map((c) => ({ id: c.id, label: c.label, courses: count(c.id) }))
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/offline/manage/categories (admins)  { label } — a new category, e.g. "Data science" → data-science
export const create_category = async (req, res) => {
    const label = text(req.body.label, 40);
    if (label.length < 2) return res.status(400).json({ success: false, message: "Give the category a name (at least 2 characters)" });
    const id = label.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    if (!CATEGORY_ID.test(id)) return res.status(400).json({ success: false, message: "Use letters and numbers in the category name" });
    try {
        await seedCategories(STARTER_CATEGORIES);
        if (await offlineCategoryTable.exists({ id })) return res.status(409).json({ success: false, message: "This category already exists" });
        const category = await offlineCategoryTable.create({ id, label, createdBy: req.account._id });
        return res.status(201).json({ success: true, message: `Category "${label}" added`, data: { id: category.id, label: category.label, courses: 0 } });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ success: false, message: "This category already exists" });
        return serverError(res, error);
    }
};

// PUT /api/offline/manage/categories/:id (admins)  { label } — rename (the id in links stays the same)
export const update_category = async (req, res) => {
    const label = text(req.body.label, 40);
    if (label.length < 2) return res.status(400).json({ success: false, message: "Give the category a name (at least 2 characters)" });
    try {
        const category = await offlineCategoryTable.findOne({ id: String(req.params.id || "") });
        if (!category) return res.status(404).json({ success: false, message: "Category not found" });
        const others = await offlineCategoryTable.find({ _id: { $ne: category._id } }, "label").lean();
        if (others.some((o) => o.label.toLowerCase() === label.toLowerCase())) return res.status(409).json({ success: false, message: "Another category already has this name" });
        category.label = label;
        await category.save();
        return res.json({ success: true, message: `Category renamed to "${label}"`, data: { id: category.id, label: category.label } });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/offline/manage/categories/:id (admins)  { moveTo? } — courses in it move to another category first
export const delete_category = async (req, res) => {
    try {
        const category = await offlineCategoryTable.findOne({ id: String(req.params.id || "") });
        if (!category) return res.status(404).json({ success: false, message: "Category not found" });
        const used = await offlineCourseTable.countDocuments({ category: category.id });
        const moveTo = String(req.body?.moveTo || "");
        if (used) {
            if (!moveTo || moveTo === category.id || !(await categoryExists(moveTo))) {
                return res.status(409).json({ success: false, code: "IN_USE", courses: used, message: `${used} course(s) use this category. Choose a category to move them to.` });
            }
            await offlineCourseTable.updateMany({ category: category.id }, { category: moveTo });
            await loadSelfPacedCourses();
        }
        await category.deleteOne();
        return res.json({ success: true, message: used ? `Category "${category.label}" deleted; its ${used} course(s) moved` : `Category "${category.label}" deleted` });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/offline/manage/courses/:id/learners (admins) — everyone who bought or started the course, with their progress
export const course_learners = async (req, res) => {
    try {
        const course = await offlineCourseTable.findById(isId(req.params.id) ? req.params.id : null, "title slug sections price").lean();
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const [purchases, progress, certificates] = await Promise.all([
            coursePurchaseTable.find({ course: course.slug, status: { $in: ["active", "pending", "refunded"] } }, "user price status payment.paidAt payment.method createdAt").sort({ createdAt: -1 }).lean(),
            progressTable.find({ course: course.slug }, "user completedLessons updatedAt createdAt").lean(),
            certificateTable.find({ course: course.slug }, "user createdAt").lean()
        ]);
        const ids = [...new Set([...purchases.map((p) => String(p.user)), ...progress.map((p) => String(p.user))])];
        const users = await userTable.find({ _id: { $in: ids } }, "fullName firstName lastName email phone avatar").lean();
        const total = lessonCount(course);
        const rows = users.map((u) => {
            const id = String(u._id);
            const purchase = purchases.find((p) => String(p.user) === id);
            const prog = progress.find((p) => String(p.user) === id);
            const done = prog?.completedLessons?.length || 0;
            return {
                _id: u._id, fullName: u.fullName || `${u.firstName} ${u.lastName || ""}`.trim(), email: u.email, phone: u.phone, avatar: u.avatar,
                // bought = paid for this course on its own · pending = payment waiting · refunded · plan = learning through a plan
                access: purchase ? (purchase.status === "active" ? "bought" : purchase.status) : "plan",
                paid: purchase?.status === "active" ? purchase.price : 0, boughtAt: purchase?.payment?.paidAt || purchase?.createdAt || null,
                completed: done, total, percent: total ? Math.min(100, Math.round((done / total) * 100)) : 0,
                startedAt: prog?.createdAt || null, lastActive: prog?.updatedAt || null,
                certificate: certificates.some((c) => String(c.user) === id)
            };
        }).sort((a, b) => new Date(b.lastActive || b.boughtAt || 0) - new Date(a.lastActive || a.boughtAt || 0));
        const sum = (fn) => rows.filter(fn).length;
        return res.json({
            success: true,
            course: { _id: course._id, title: course.title, slug: course.slug, lessons: total, price: course.price },
            summary: {
                learners: rows.length, bought: sum((r) => r.access === "bought"), plan: sum((r) => r.access === "plan"),
                finished: sum((r) => r.percent === 100), revenue: rows.reduce((n, r) => n + (r.paid || 0), 0)
            },
            data: rows
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/offline/manage/courses/:id
export const manage_course = async (req, res) => {
    try {
        const course = await offlineCourseTable.findById(isId(req.params.id) ? req.params.id : null).populate("createdBy", "fullName").populate("instructorId", INSTRUCTOR_FIELDS).lean();
        const mine = course && String(course.createdBy?._id) === String(req.account._id);
        if (!course || (req.account.role !== "admin" && !mine && course.status !== "published")) return res.status(404).json({ success: false, message: "Course not found" });
        return res.json({ success: true, data: { ...shapeManage(course), canEdit: editable(req, course) } });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/offline/manage/courses — a new course, saved as a draft
export const create_course = async (req, res) => {
    const form = readCourseForm(req.body, null, mayUploadSoftware(req.account), videoAccessOf(req.account).link);
    if (form.error) return res.status(400).json({ success: false, message: form.error });
    // a teacher whose video links were turned off cannot add one (Admin → Teacher videos)
    if (!videoAccessOf(req.account).link && newCourseLinks(form.values.sections).length) return res.status(403).json({ success: false, code: "VIDEO_LINK_OFF", message: NO_LINK });
    try {
        const { values, error } = await withInstructor(form.values, req);
        if (error) return res.status(400).json({ success: false, message: error });
        const course = await offlineCourseTable.create({ ...values, instructor: values.instructor || req.account.fullName, slug: await slugFor(values.title), createdBy: req.account._id });
        return res.status(201).json({ success: true, message: "Course created as a draft. Add its lessons, then publish it.", data: shapeManage(course.toObject()) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/offline/manage/courses/:id
export const update_course = async (req, res) => {
    try {
        const course = await courseById(req.params.id);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const form = readCourseForm(req.body, course, mayUploadSoftware(req.account), videoAccessOf(req.account).link);
        if (form.error) return res.status(400).json({ success: false, message: form.error });
        const { values, error } = await withInstructor(form.values, req);
        if (error) return res.status(400).json({ success: false, message: error });
        if (!editable(req, course)) return res.status(403).json({ success: false, message: "Only an admin can change a published course" });
        // links already in the course stay; a teacher whose video links were turned off cannot add new ones
        if (!videoAccessOf(req.account).link && newCourseLinks(values.sections, course.sections).length) return res.status(403).json({ success: false, code: "VIDEO_LINK_OFF", message: NO_LINK });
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
        // learners: those who bought it (or are waiting for their payment to be confirmed) and those who started it
        const [buyers, starters] = await Promise.all([
            coursePurchaseTable.distinct("user", { course: course.slug, status: { $in: ["active", "pending"] } }),
            progressTable.distinct("user", { course: course.slug })
        ]);
        const learners = [...new Set([...buyers, ...starters].map(String))];
        if (learners.length) {
            if (req.account.role !== "admin") return res.status(403).json({ success: false, message: "Only an admin can delete a course that has learners" });
            const sameTitle = typeof req.body?.confirmTitle === "string" && req.body.confirmTitle.trim().toLowerCase() === course.title.trim().toLowerCase();
            if (req.body?.confirmLearners !== true || !sameTitle) {
                return res.status(409).json({
                    success: false, code: "HAS_LEARNERS", data: { learners: learners.length, paid: buyers.length, title: course.title },
                    message: `${learners.length} learner(s) are in "${course.title}". Confirm, and type the course name, to delete it anyway.`
                });
            }
            inform(learners, { type: "course", title: `"${course.title}" is no longer available`, body: GONE_MESSAGE, link: "/contact" });
            const people = await userTable.find({ _id: { $in: learners } }, "email fullName").lean();
            for (const p of people) {
                transporter.sendMail({ from: process.env.EMAIL, to: p.email, subject: `"${course.title}" is no longer available`, text: [`Hello ${p.fullName},`, "", `The course "${course.title}" has been removed. ${GONE_MESSAGE}`, "", "Samaale Academy"].join("\n") })
                    .catch((error) => console.error("Could not send email:", error.message));
            }
        }
        const videos = await courseVideoTable.find({ course: course.slug }, "file.filename").lean();
        for (const v of videos) fs.promises.unlink(path.join(COURSE_VIDEO_DIR, v.file.filename)).catch(() => {});
        // purchases stay (they are payment records for Finance); learning progress goes with the course
        await Promise.all([course.deleteOne(), courseVideoTable.deleteMany({ course: course.slug }), progressTable.deleteMany({ course: course.slug })]);
        await loadSelfPacedCourses();
        return res.json({ success: true, message: learners.length ? `Deleted "${course.title}". Its ${learners.length} learner(s) were told it is no longer available.` : "Course deleted" });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- lesson materials ----------

// POST /api/offline/manage/materials?course=ID  (multipart "file") — a file for a lesson, kept once the course is saved
export const upload_course_material = async (req, res) => {
    try {
        if (req.query.course) {
            const course = await courseById(req.query.course);
            if (!course || !editable(req, course)) {
                fs.promises.unlink(path.join(MATERIAL_DIR, req.lessonFile.filename)).catch(() => {});
                return res.status(404).json({ success: false, message: "Course not found" });
            }
        }
        return res.status(201).json({ success: true, message: "File uploaded", data: { ...req.lessonFile, url: fileUrl(req.lessonFile.filename) } });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/offline/files/:filename — a lesson file: staff, and learners with access to the published course (as for its videos)
export const course_material = async (req, res) => {
    const filename = path.basename(String(req.params.filename || ""));
    try {
        const course = await offlineCourseTable.findOne({ "sections.lessons.resources.file.filename": filename }, "slug status sections").lean();
        const staff = ["admin", "teacher"].includes(req.account.role);
        // staff can open a file they just uploaded, before the course is saved
        if (!course) return staff ? sendMaterial(req, res, filename) : res.status(404).json({ success: false, message: "File not found" });
        if (!staff && (course.status !== "published" || !(await studentMayOpenCourse(req.account._id, course.slug)))) {
            return res.status(404).json({ success: false, message: "File not found" });
        }
        const original = course.sections.flatMap((s) => s.lessons.flatMap((l) => l.resources || [])).find((r) => r.file?.filename === filename)?.file.originalName;
        return sendMaterial(req, res, filename, original);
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
                id, title: COURSE_NAMES[id], lessons: total,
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

