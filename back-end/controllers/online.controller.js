import crypto from "crypto";
import path from "path";
import fs from "fs";
import onlineCourseTable, { ONLINE_CATEGORIES, ONLINE_LEVELS, ONLINE_AVAILABILITY, WEEK_DAYS, TEACHING_LANGUAGES } from "../models/onlineCourse.model.js";
import { ONLINE_CATALOG, catalogById } from "../config/onlineCatalog.js";
import applicationTable from "../models/application.model.js";
import subscriptionTable from "../models/subscription.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import courseVideoTable from "../models/courseVideo.model.js";
import userTable from "../models/auth.model.js";
import transporter from "../config/email.js";
import { describeFile, removeUploadedFiles, DOCUMENT_DIR, COURSE_IMAGE_DIR, COURSE_IMAGE_RE } from "../config/upload.js";
import { planById, COURSE_NAMES } from "../config/plans.js";
import attendanceTable from "../models/attendance.model.js";
import onlineLessonTable from "../models/onlineLesson.model.js";
import lessonProgressTable from "../models/lessonProgress.model.js";
import { pendingSalaries } from "./onlineTeachers.controller.js";
import { inform, informAdmins } from "../utils/notify.js";
import { onlineSettings } from "../utils/onlineSettings.js";
import { enrollmentRows, rateOf, somaliDay, courseScope } from "../utils/onlineEnrollments.js";
import { feeFor, shapeFee, FEE_METHOD_NAMES, paidFeeRows } from "./onlineFees.controller.js";
import { removeLessonFiles } from "./onlineLessons.controller.js";
import { serverError } from "../utils/http.js";

// ---------- helpers ----------


const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: [...lines, "", "Samaale Academy"].join("\n") })
        .catch((error) => console.error("Could not send email:", error.message));

const text = (value, max = 5000) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const PHONE_RE = /^\+?[0-9\s-]{7,20}$/;
const TEACHER_FIELDS = "fullName firstName lastName avatar teacher.specialization";
// Visitors only see teachers whose accounts are active (a suspended or deleted teacher drops off the course page)
const ACTIVE_TEACHER = { status: "active", role: { $in: ["teacher", "admin"] } };
// What students may see: published, and taught by at least one teacher (a course without a teacher stays hidden)
export const VISIBLE = { published: true, "teachers.0": { $exists: true } };
const NEEDS_TEACHER = "Assign a teacher before publishing the course";
export const ONE_TEACHER = "A course has one teacher. Choose only one.";
// Courses an admin deleted while they had payments (kept only for the payment records)
export const NOT_DELETED = { "deleted.at": null };

const slugify = (title) => title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "course";
const uniqueSlug = async (title, ignoreId) => {
    const base = slugify(title);
    let slug = base;
    while (await onlineCourseTable.exists({ slug, ...(ignoreId && { _id: { $ne: ignoreId } }) })) slug = `${base}-${crypto.randomInt(100, 1000)}`;
    return slug;
};

// Approved students per course, and application counts by status
const applicationCounts = async (courseIds) => {
    const rows = await applicationTable.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: { course: "$course", status: "$status" }, count: { $sum: 1 } } }
    ]);
    const counts = {};
    for (const { _id, count } of rows) {
        counts[_id.course] ??= { pending: 0, approved: 0, rejected: 0, withdrawn: 0 };
        counts[_id.course][_id.status] = count;
    }
    return counts;
};

const shownTeacher = (t) => t?.privacy?.publicProfile !== false;
const publicCourse = (course, counts) => {
    const approved = counts?.approved || 0;
    return {
        _id: course._id, slug: course.slug, title: course.title, summary: course.summary, description: course.description,
        template: course.template, language: course.language, billing: "monthly",
        coverImage: imageUrl(course.coverImage), heroImage: imageUrl(course.heroImage),
        category: course.category, level: course.level, price: course.price, durationWeeks: course.durationWeeks, durationMonths: course.durationMonths,
        availability: course.availability, schedule: course.schedule, requirements: course.requirements,
        documentsRequired: course.documentsRequired, documentsNote: course.documentsNote, roadmap: course.roadmap,
        // teachers who hid their public profile are left out (Settings → Account → Public profile)
        teachers: (course.teachers || []).filter(shownTeacher).map(({ privacy, ...t }) => t), capacity: course.capacity,
        seatsLeft: course.capacity ? Math.max(0, course.capacity - approved) : null
    };
};

// Course pictures: a file uploaded through POST /manage/course-image, or nothing
export const imageUrl = (name) => (name ? `/uploads/course-images/${name}` : "");
const readImage = (value) => {
    const name = String(value || "").replace(/^\/uploads\/course-images\//, "");
    return COURSE_IMAGE_RE.test(name) && fs.existsSync(path.join(COURSE_IMAGE_DIR, name)) ? name : "";
};

// Somalia time: the start of a "2026-11-01" day
const dayStart = (value) => (value ? new Date(`${String(value).slice(0, 10)}T00:00:00+03:00`) : null);

// A teacher's course run: the catalog gives the content; the teacher gives the schedule, places and monthly fee.
// Returns { values } or { error }. `submit` = checks everything an admin needs before it can be sent for approval.
const readTeacherForm = (body, { submit }) => {
    const template = catalogById(body.template);
    if (!template) return { error: "Choose one of the academy's courses" };
    const price = Number(body.price);
    if (!(price >= 0) || price > 10000) return { error: "Enter a monthly fee between $0 and $10,000" };
    const durationWeeks = Number(body.durationWeeks || template.durationWeeks);
    if (!Number.isInteger(durationWeeks) || durationWeeks < 1 || durationWeeks > 104) return { error: "Duration must be 1–104 weeks" };
    const capacity = Number(body.capacity || 0);
    if (!Number.isInteger(capacity) || capacity < 0) return { error: "Capacity must be a whole number (0 = no limit)" };
    const startDate = dayStart(body.schedule?.startDate);
    if (startDate && isNaN(startDate)) return { error: "Check the start date" };
    // The end follows from the length of the course
    const endDate = startDate ? new Date(startDate.getTime() + durationWeeks * 7 * 24 * 60 * 60 * 1000) : null;
    const days = Array.isArray(body.schedule?.days) ? WEEK_DAYS.filter((d) => body.schedule.days.includes(d)) : [];
    const time = text(body.schedule?.time, 40);
    const contactPhone = text(body.contactPhone, 30);
    const language = TEACHING_LANGUAGES.includes(body.language) ? body.language : "so";
    if (submit) {
        if (!startDate) return { error: "Choose the date the course starts" };
        if (startDate < dayStart(new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString())) return { error: "The start date must be today or later" };
        if (!days.length) return { error: "Choose the class days" };
        if (!time) return { error: "Enter the class time (Somalia time), for example 18:00 – 20:00" };
        if (!PHONE_RE.test(contactPhone)) return { error: "Enter a phone number the admins can reach you on" };
    }
    return {
        values: {
            template: template.id, title: template.title, category: template.category, level: template.level,
            coverImage: readImage(body.coverImage), heroImage: readImage(body.heroImage),
            summary: template.summary, description: template.description, requirements: template.requirements, roadmap: template.roadmap,
            price, durationWeeks, capacity, language, contactPhone,
            schedule: { startDate, endDate, days, time }
        },
        note: text(body.note, 1000)
    };
};

// Checks and cleans the course form. Returns { values } or { error }.
const readCourseForm = (body) => {
    const title = text(body.title, 120);
    if (title.length < 3) return { error: "Give the course a title (at least 3 characters)" };
    if (!ONLINE_CATEGORIES.includes(body.category)) return { error: "Choose a category" };
    if (!ONLINE_LEVELS.includes(body.level)) return { error: "Choose a level" };
    if (!ONLINE_AVAILABILITY.includes(body.availability)) return { error: "Choose whether the course is open, upcoming or closed" };
    const price = Number(body.price);
    if (!(price >= 0) || price > 10000) return { error: "Enter a price between $0 and $10,000" };
    // Length in months (the admin form); older callers may still send weeks
    const durationMonths = body.durationMonths === undefined || body.durationMonths === "" ? null : Number(body.durationMonths);
    if (durationMonths !== null && (!Number.isInteger(durationMonths) || durationMonths < 1 || durationMonths > 24)) return { error: "Duration must be 1–24 months" };
    const durationWeeks = durationMonths ? Math.round(durationMonths * 52 / 12) : Number(body.durationWeeks);
    if (!Number.isInteger(durationWeeks) || durationWeeks < 1 || durationWeeks > 104) return { error: "Duration must be 1–104 weeks" };
    const capacity = Number(body.capacity || 0);
    if (!Number.isInteger(capacity) || capacity < 0) return { error: "Capacity must be a whole number (0 = no limit)" };

    const startDate = body.schedule?.startDate ? new Date(body.schedule.startDate) : null;
    // With months, the course ends that many calendar months after it starts
    const endDate = startDate && durationMonths && !isNaN(startDate)
        ? new Date(new Date(startDate).setMonth(startDate.getMonth() + durationMonths))
        : body.schedule?.endDate ? new Date(body.schedule.endDate) : null;
    if ((startDate && isNaN(startDate)) || (endDate && isNaN(endDate))) return { error: "Check the start and end dates" };
    if (startDate && endDate && endDate < startDate) return { error: "The end date must be after the start date" };
    const days = Array.isArray(body.schedule?.days) ? body.schedule.days.filter((d) => WEEK_DAYS.includes(d)) : [];

    const roadmap = (Array.isArray(body.roadmap) ? body.roadmap : [])
        .map((step) => ({ title: text(step?.title, 80), description: text(step?.description, 400) }))
        .filter((step) => step.title);
    if (roadmap.length > 12) return { error: "A roadmap can have up to 12 steps" };

    const template = catalogById(body.template);
    return {
        values: {
            template: template?.id || "",
            coverImage: readImage(body.coverImage), heroImage: readImage(body.heroImage),
            language: TEACHING_LANGUAGES.includes(body.language) ? body.language : "so", contactPhone: text(body.contactPhone, 30),
            title, category: body.category, level: body.level, availability: body.availability, price, durationWeeks, ...(durationMonths && { durationMonths }), capacity,
            summary: text(body.summary, 200), description: text(body.description), requirements: text(body.requirements, 2000),
            documentsRequired: body.documentsRequired === true, documentsNote: text(body.documentsNote, 300),
            published: body.published === true,
            schedule: { startDate, endDate, days, time: text(body.schedule?.time, 40) },
            roadmap
        }
    };
};

// Teachers may only manage courses they are assigned to
const manageableCourse = async (req, id) => {
    const course = await onlineCourseTable.findById(id);
    if (!course || course.deleted?.at) return null;
    if (req.account.role === "admin" || course.teachers.some((t) => String(t) === String(req.account._id))) return course;
    return null;
};

const validTeacherIds = async (ids) => {
    const list = Array.isArray(ids) ? ids.filter((id) => /^[a-f0-9]{24}$/i.test(String(id))) : [];
    const found = await userTable.find({ _id: { $in: list }, role: "teacher", status: "active", "teacher.program": { $ne: "offline" } }, "_id");
    return found.map((t) => t._id);
};

// ---------- public: available courses ----------

// GET /api/online/courses?category&level&teacher&maxPrice&maxWeeks&q
export const list_courses = async (req, res) => {
    const filter = { ...VISIBLE, availability: { $in: ["open", "upcoming"] } };
    if (ONLINE_CATEGORIES.includes(req.query.category)) filter.category = req.query.category;
    if (ONLINE_LEVELS.includes(req.query.level)) filter.level = req.query.level;
    if (/^[a-f0-9]{24}$/i.test(req.query.teacher || "")) filter.teachers = req.query.teacher;
    if (req.query.maxPrice !== undefined && req.query.maxPrice !== "") filter.price = { $lte: Number(req.query.maxPrice) || 0 };
    // Course length in months; courses saved before months existed are compared by their weeks
    const maxMonths = Number(req.query.maxMonths);
    if (maxMonths > 0) filter.$or = [
        { durationMonths: { $lte: maxMonths } },
        { durationMonths: { $exists: false }, durationWeeks: { $lte: Math.round(maxMonths * 52 / 12) } }
    ];
    if (req.query.q) filter.title = { $regex: req.query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").slice(0, 60), $options: "i" };
    try {
        const courses = await onlineCourseTable.find(filter).sort({ availability: 1, "schedule.startDate": 1 }).populate({ path: "teachers", select: `${TEACHER_FIELDS} privacy`, match: ACTIVE_TEACHER }).lean();
        const counts = await applicationCounts(courses.map((c) => c._id));
        const teachers = await userTable.find({ _id: { $in: [...new Set(courses.flatMap((c) => c.teachers.filter(shownTeacher).map((t) => String(t._id))))] } }, "fullName").lean();
        return res.json({ success: true, data: courses.map((c) => publicCourse(c, counts[c._id])), teachers, categories: ONLINE_CATEGORIES, levels: ONLINE_LEVELS });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/catalog — every course the academy offers online, with its open classes (anyone)
export const public_catalog = async (req, res) => {
    try {
        const runs = await onlineCourseTable.find({ template: { $ne: "" }, ...VISIBLE, availability: { $in: ["open", "upcoming"] } }, "template slug availability price schedule.startDate").sort({ "schedule.startDate": 1 }).lean();
        return res.json({
            success: true,
            // Only courses with a class students can join: a cancelled, unpublished or teacherless run never shows
            data: ONLINE_CATALOG.map((c) => {
                const mine = runs.filter((r) => r.template === c.id);
                return {
                    id: c.id, title: c.title, summary: c.summary, level: c.level, durationWeeks: c.durationWeeks, roadmap: c.roadmap,
                    classes: mine.map((r) => ({ slug: r.slug, availability: r.availability, price: r.price, startDate: r.schedule?.startDate }))
                };
            }).filter((c) => c.classes.length > 0)
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/courses/:slug
export const get_course = async (req, res) => {
    try {
        const course = await onlineCourseTable.findOneAndUpdate({ slug: req.params.slug, ...VISIBLE }, { $inc: { views: 1 } }, { returnDocument: "after" })
            .populate({ path: "teachers", select: `${TEACHER_FIELDS} teacher.bio privacy`, match: ACTIVE_TEACHER }).lean();
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const counts = await applicationCounts([course._id]);
        return res.json({ success: true, data: publicCourse(course, counts[course._id]) });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- students: applications ----------

const nextCode = async () => {
    for (;;) {
        const code = `APP-${crypto.randomInt(10000, 100000)}`;
        if (!await applicationTable.exists({ code })) return code;
    }
};

// POST /api/online/courses/:id/apply  (multipart: phone, previousEducation, motivation, applicationDocs[])
export const apply = async (req, res) => {
    const files = req.files?.applicationDocs || [];
    const fail = (status, message) => {
        removeUploadedFiles(req.files);
        return res.status(status).json({ success: false, message });
    };
    const phone = text(req.body.phone, 30);
    const previousEducation = text(req.body.previousEducation, 300);
    const motivation = text(req.body.motivation, 1000);
    if (!PHONE_RE.test(phone)) return fail(400, "Enter a phone number we can reach you on");
    if (previousEducation.length < 2) return fail(400, "Tell us your previous education (for example: Secondary school, Diploma, Degree)");

    try {
        const course = await onlineCourseTable.findOne({ _id: req.params.id, ...VISIBLE });
        if (!course) return fail(404, "Course not found");
        if (course.availability !== "open") return fail(400, course.availability === "upcoming" ? "Applications for this course have not opened yet" : "Applications for this course are closed");
        if (course.documentsRequired && !files.length) return fail(400, `Please upload the required documents${course.documentsNote ? `: ${course.documentsNote}` : ""}`);
        if (course.capacity && await applicationTable.countDocuments({ course: course._id, status: "approved" }) >= course.capacity) return fail(400, "This course is full");
        if (await applicationTable.exists({ course: course._id, student: req.account._id, status: { $in: ["pending", "approved"] } })) {
            return fail(409, "You have already applied for this course");
        }

        // The system accepts the student straight away (no admin review): the course's enrolled students study together
        const application = await applicationTable.create({
            code: await nextCode(), course: course._id, student: req.account._id, phone, previousEducation, motivation,
            documents: files.map(describeFile),
            status: "approved", fee: feeFor(course),
            review: { reviewedAt: new Date(), note: "Accepted automatically" }
        });
        welcomeStudent(application, course, req.account);
        informAdmins({ type: "application", title: `New student: ${course.title}`, body: `${req.account.fullName} joined (${application.code}).`, link: "/online/applications?status=approved" });
        const due = application.fee?.status === "unpaid";
        return res.status(201).json({
            success: true, accepted: true,
            message: `You're accepted! Application ${application.code}.${due ? " Pay the first month's fee to open your classroom." : ""}`,
            data: application
        });
    } catch (error) {
        removeUploadedFiles(req.files);
        if (error.code === 11000) return res.status(409).json({ success: false, message: "You have already applied for this course" });
        return serverError(res, error);
    }
};

// GET /api/online/my-applications
export const my_applications = async (req, res) => {
    try {
        const list = await applicationTable.find({ student: req.account._id }).sort({ createdAt: -1 })
            .populate("course", "title slug schedule category level availability coverImage roadmap durationMonths durationWeeks").select("-documents").lean();
        return res.json({ success: true, data: list.map((application) => ({ ...application, fee: shapeFee(application.fee) })) });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/online/my-applications/:id — withdraw a pending application
export const withdraw_application = async (req, res) => {
    try {
        const updated = await applicationTable.findOneAndUpdate({ _id: req.params.id, student: req.account._id, status: "pending" }, { status: "withdrawn" });
        if (!updated) return res.status(404).json({ success: false, message: "No pending application found" });
        return res.json({ success: true, message: "Application withdrawn" });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- staff: course management ----------

// GET /api/online/manage/courses (admins: every course; teachers: theirs)
export const manage_list = async (req, res) => {
    try {
        const filter = req.account.role === "admin" ? { ...NOT_DELETED } : { teachers: req.account._id, ...NOT_DELETED };
        const courses = await onlineCourseTable.find(filter).sort({ updatedAt: -1 }).populate("teachers", TEACHER_FIELDS).lean();
        const counts = await applicationCounts(courses.map((c) => c._id));
        return res.json({
            success: true,
            data: courses.map((c) => {
                const n = { pending: 0, approved: 0, rejected: 0, withdrawn: 0, dropped: 0, completed: 0, ...counts[c._id] };
                return { ...c, stats: { views: c.views, ...n, completions: n.completed } };
            })
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/manage/courses/:id
export const manage_get = async (req, res) => {
    try {
        const course = await manageableCourse(req, req.params.id);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        await course.populate("teachers", TEACHER_FIELDS);
        return res.json({ success: true, data: course });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/manage/teachers — active teachers to assign (admins)
export const manage_teachers = async (req, res) => {
    try {
        const teachers = await userTable.find({ role: "teacher", status: "active", "teacher.program": { $ne: "offline" } }, `${TEACHER_FIELDS} email`).sort({ fullName: 1 }).lean();
        return res.json({ success: true, data: teachers });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/manage/course-image (multipart "image") → { name, url }: a cover or hero picture for a course form
export const upload_course_image = (req, res) =>
    res.status(201).json({ success: true, message: "Picture uploaded", data: { name: req.courseImage, url: imageUrl(req.courseImage) } });

// GET /api/online/manage/catalog — the academy's courses a teacher can start
export const manage_catalog = async (req, res) => {
    try {
        const runs = await onlineCourseTable.aggregate([{ $match: { template: { $ne: "" }, published: true } }, { $group: { _id: "$template", count: { $sum: 1 } } }]);
        const running = Object.fromEntries(runs.map((r) => [r._id, r.count]));
        return res.json({ success: true, data: ONLINE_CATALOG.map((c) => ({ ...c, published: running[c.id] || 0 })) });
    } catch (error) {
        return serverError(res, error);
    }
};

// Tells the admins a teacher sent a course for approval
const askForApproval = (course, account, note) => {
    informAdmins({ type: "course", title: `Course to approve: ${course.title}`, body: `${account.fullName} · ${course.schedule?.days?.join(", ") || ""} ${course.schedule?.time || ""}`.trim(), link: `/online/manage/${course._id}` });
    notify(process.env.CONTACT_EMAIL || process.env.EMAIL, `[Course to approve] ${course.title} — ${account.fullName}`, [
        `${account.fullName} (${account.email}) wants to teach ${course.title}.`,
        `Starts: ${course.schedule?.startDate ? new Date(course.schedule.startDate).toDateString() : "-"} · ${course.schedule?.days?.join(", ") || "-"} · ${course.schedule?.time || "-"}`,
        `Monthly fee: $${course.price} · Places: ${course.capacity || "no limit"} · Phone: ${course.contactPhone || "-"}`,
        ...(note ? ["", `Note: ${note}`] : []),
        "", "Approve or reject it in Online → Courses."
    ]);
};

// POST /api/online/manage/courses
//   teachers: { template, price, capacity, schedule, language, contactPhone, note?, submit? } → a draft, or sent for approval
//   admins: the full course form (from the catalog or custom), published straight away when they choose
export const manage_create = async (req, res) => {
    const teacher = req.account.role !== "admin";
    const submit = teacher && req.body.submit === true;
    const { values, note, error } = teacher ? readTeacherForm(req.body, { submit }) : readCourseForm(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        // Admins choose the teacher (one per course); a teacher who starts a course teaches it
        if (!teacher && Array.isArray(req.body.teachers) && req.body.teachers.length > 1) return res.status(400).json({ success: false, message: ONE_TEACHER });
        const teachers = teacher ? [req.account._id] : await validTeacherIds(req.body.teachers);
        if (!teacher && values.published && !teachers.length) return res.status(400).json({ success: false, message: NEEDS_TEACHER });
        const approval = teacher
            ? { status: submit ? "pending" : "draft", note: note || "", ...(submit && { submittedAt: new Date() }) }
            : { status: "approved", reviewedBy: req.account._id, reviewedAt: new Date() };
        const course = await onlineCourseTable.create({
            ...values, ...(teacher && { published: false, availability: "upcoming" }),
            slug: await uniqueSlug(values.title), teachers, approval, createdBy: req.account._id
        });
        if (submit) askForApproval(course, req.account, note);
        return res.status(201).json({ success: true, message: submit ? "Sent for approval. You will be told when an admin has reviewed it." : teacher ? "Draft saved" : "Course created", data: course });
    } catch (err) {
        return serverError(res, err);
    }
};

// PUT /api/online/manage/courses/:id
export const manage_update = async (req, res) => {
    const teacher = req.account.role !== "admin";
    try {
        const course = await manageableCourse(req, req.params.id);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        if (teacher) {
            // Teachers change their own run until it is approved; after that, the schedule and fee are the admins' to change
            if (course.approval?.status === "approved") return res.status(403).json({ success: false, message: "This course is approved. Ask an admin to change its schedule or fee." });
            const submit = req.body.submit === true;
            const { values, note, error } = readTeacherForm(req.body, { submit: submit || course.approval?.status === "pending" });
            if (error) return res.status(400).json({ success: false, message: error });
            if (req.body.coverImage === undefined) delete values.coverImage;
            if (req.body.heroImage === undefined) delete values.heroImage;
            Object.assign(course, values);
            course.approval.note = note || "";
            if (submit && course.approval.status !== "pending") Object.assign(course.approval, { status: "pending", submittedAt: new Date(), reviewNote: "" });
            await course.save();
            if (submit) askForApproval(course, req.account, note);
            return res.json({ success: true, message: submit ? "Sent for approval. You will be told when an admin has reviewed it." : "Saved", data: course });
        }
        const { values, error } = readCourseForm(req.body);
        if (error) return res.status(400).json({ success: false, message: error });
        // A teacher's run is published by approving it (Approve / Reject), not by the Published box
        if (course.approval?.status && course.approval.status !== "approved") values.published = false;
        // A cancelled course stays hidden until it is restored
        if (course.cancelled?.at) values.published = false;
        if (req.body.coverImage === undefined) delete values.coverImage;
        if (req.body.heroImage === undefined) delete values.heroImage;
        if (Array.isArray(req.body.teachers) && req.body.teachers.length > 1) return res.status(400).json({ success: false, message: ONE_TEACHER });
        if (values.title !== course.title) course.slug = await uniqueSlug(values.title, course._id);
        Object.assign(course, values);
        const before = course.teachers.map(String);
        if (Array.isArray(req.body.teachers)) course.teachers = await validTeacherIds(req.body.teachers);
        if (course.published && !course.teachers.length) return res.status(400).json({ success: false, message: NEEDS_TEACHER });
        await course.save();
        // The teacher was changed: the old one stops teaching it (and its pay terms go), the new one is told
        const after = course.teachers.map(String);
        const removed = before.filter((id) => !after.includes(id));
        const added = after.filter((id) => !before.includes(id));
        if (removed.length) {
            await userTable.updateMany({ _id: { $in: removed } }, { $pull: { "teacher.coursePay": { course: course._id } } });
            inform(removed, { type: "course", title: `You no longer teach ${course.title}`, body: "An admin gave this course to another teacher. Ask the academy if you have questions.", link: "/online/manage" });
        }
        if (added.length) {
            inform(added, { type: "course", title: `Assigned to ${course.title}`, body: "You can now mark attendance and add lessons.", link: "/online/lessons" });
            if (onlineSettings().notifications.emailTeachers) {
                const people = await userTable.find({ _id: { $in: added } }, "email fullName").lean();
                for (const p of people) notify(p.email, `You have been assigned to ${course.title}`, [`Hello ${p.fullName},`, "", `You now teach ${course.title}.`, "You can mark attendance, add lessons and see your students under Online."]);
            }
        }
        return res.json({ success: true, message: removed.length && added.length ? "Course saved. The teacher was changed and both teachers were told." : "Course saved", data: course });
    } catch (err) {
        return serverError(res, err);
    }
};

// PATCH /api/online/manage/courses/:id/review  { decision: "approve" | "reject", note?, price? } (admins)
// Approving publishes the course and opens applications; rejecting sends it back to the teacher with the reason.
export const manage_review = async (req, res) => {
    const { decision } = req.body;
    const note = text(req.body.note, 1000);
    if (!["approve", "reject"].includes(decision)) return res.status(400).json({ success: false, message: "Decision must be approve or reject" });
    if (decision === "reject" && !note) return res.status(400).json({ success: false, message: "Please give a reason, so the teacher can fix it" });
    try {
        const course = await onlineCourseTable.findById(req.params.id).populate("teachers", "email fullName firstName");
        if (!course || course.deleted?.at) return res.status(404).json({ success: false, message: "Course not found" });
        if (course.approval?.status !== "pending") return res.status(400).json({ success: false, message: "This course is not waiting for approval" });
        if (req.body.price !== undefined && req.body.price !== "") {
            const price = Number(req.body.price);
            if (!(price >= 0) || price > 10000) return res.status(400).json({ success: false, message: "Enter a monthly fee between $0 and $10,000" });
            course.price = price;
        }
        Object.assign(course.approval, { status: decision === "approve" ? "approved" : "rejected", reviewedBy: req.account._id, reviewedAt: new Date(), reviewNote: note });
        if (decision === "approve") Object.assign(course, { published: true, availability: "open" });
        await course.save();
        for (const t of course.teachers) {
            inform(t._id, decision === "approve"
                ? { type: "course", title: `Course approved: ${course.title}`, body: "It is published and students can apply now.", link: `/online/courses/${course.slug}` }
                : { type: "course", title: `Course not approved: ${course.title}`, body: note, link: "/online/manage" });
            notify(t.email, decision === "approve" ? `Your course is approved: ${course.title}` : `About your course: ${course.title}`, [
                `Hello ${t.fullName || t.firstName},`, "",
                decision === "approve"
                    ? `${course.title} has been approved and published. Students can apply now (monthly fee: $${course.price}).`
                    : `${course.title} was not approved yet. Please update it and send it again.`,
                ...(note ? ["", `Note from the academy: ${note}`] : [])
            ]);
        }
        await course.populate("teachers", TEACHER_FIELDS);
        return res.json({ success: true, message: decision === "approve" ? "Course approved and published" : "Sent back to the teacher", data: course });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/online/manage/courses/:id/publish  { published } (admins)
export const manage_publish = async (req, res) => {
    try {
        const course = await manageableCourse(req, req.params.id);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        if (req.body.published === true && !course.teachers?.length) return res.status(400).json({ success: false, message: NEEDS_TEACHER });
        if (req.body.published === true && course.cancelled?.at) return res.status(400).json({ success: false, message: "Restore the course before publishing it" });
        if (req.body.published === true && course.approval?.status && course.approval.status !== "approved") {
            return res.status(400).json({ success: false, message: "Approve the course before publishing it" });
        }
        course.published = req.body.published === true;
        await course.save();
        return res.json({ success: true, message: course.published ? "Course published" : "Course unpublished", data: course });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/online/manage/courses/:id/cancel (admins)  { cancelled: true, reason? } | { cancelled: false }
// Cancelling hides the course and closes applications; its students and teachers are told. Restoring makes it a draft again.
export const manage_cancel = async (req, res) => {
    try {
        const course = await onlineCourseTable.findById(req.params.id);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        if (req.body.cancelled === true) {
            if (course.cancelled?.at) return res.status(400).json({ success: false, message: "This course is already cancelled" });
            const reason = String(req.body.reason || "").trim().slice(0, 300);
            course.cancelled = { at: new Date(), by: req.account._id, reason };
            Object.assign(course, { published: false, availability: "closed" });
            await course.save();
            // Students who applied or are enrolled get a message from the system; the teachers are told too
            const students = await applicationTable.distinct("student", { course: course._id, status: { $in: ["pending", "approved"] } });
            const teachers = await userTable.find({ _id: { $in: course.teachers } }, "fullName firstName lastName").lean();
            const names = teachers.map((x) => x.fullName || `${x.firstName} ${x.lastName || ""}`.trim()).join(", ");
            const why = reason ? `Reason: ${reason}. ` : "";
            inform(students, {
                type: "course", title: `The course "${course.title}" was cancelled`,
                body: `${why}If you need more information, ask your teacher directly${names ? ` (${names})` : ""}.`, link: "/online/my-applications"
            });
            inform(course.teachers, {
                type: "course", title: `The course "${course.title}" was cancelled`,
                body: `${why}Its students have been told. They may contact you for more information.`, link: "/online/manage"
            });
            return res.json({ success: true, message: `"${course.title}" was cancelled`, data: course });
        }
        if (!course.cancelled?.at) return res.status(400).json({ success: false, message: "This course is not cancelled" });
        course.cancelled = { at: null, by: null, reason: "" };
        await course.save();
        return res.json({ success: true, message: `"${course.title}" was restored as a draft`, data: course });
    } catch (error) {
        return serverError(res, error);
    }
};

// Applications that carry money: a payment, a refund, a settled month, or a payment waiting to be confirmed
const WITH_MONEY = { $or: [{ "fee.paidAmount": { $gt: 0 } }, { "fee.payments.0": { $exists: true } }, { "fee.refunds.0": { $exists: true } }, { "feeHistory.0": { $exists: true } }, { "fee.status": "pending" }] };
export const LEARNER_STATUSES = ["pending", "approved", "completed"];
export const GONE_MESSAGE = "This course is not available from now on. Please contact the manager for more information.";

// DELETE /api/online/manage/courses/:id  { confirmLearners?, confirmTitle? } (admins)
// Removes the course, its lessons, attendance, progress and applications. A course with learners needs the admin to
// confirm twice (confirmLearners, and the course title typed in); its learners are then told it is no longer available.
// Payment records are never deleted: if any application carries money, the course is kept hidden (without lessons
// or students) so Finance, statements and receipts still show it.
export const manage_delete = async (req, res) => {
    try {
        const course = await onlineCourseTable.findById(req.params.id);
        if (!course || course.deleted?.at) return res.status(404).json({ success: false, message: "Course not found" });
        const [learners, paid] = await Promise.all([
            applicationTable.distinct("student", { course: course._id, status: { $in: LEARNER_STATUSES } }),
            applicationTable.countDocuments({ course: course._id, ...WITH_MONEY })
        ]);
        if (learners.length) {
            const sameTitle = typeof req.body?.confirmTitle === "string" && req.body.confirmTitle.trim().toLowerCase() === course.title.trim().toLowerCase();
            if (req.body?.confirmLearners !== true || !sameTitle) {
                return res.status(409).json({
                    success: false, code: "HAS_LEARNERS", data: { learners: learners.length, paid, title: course.title },
                    message: `${learners.length} learner(s) are in "${course.title}". Confirm, and type the course name, to delete it anyway.`
                });
            }
        }

        // the learners first, while their details are still linked to the course
        if (learners.length) {
            inform(learners, { type: "course", title: `"${course.title}" is no longer available`, body: GONE_MESSAGE, link: "/contact" });
            if (onlineSettings().notifications.emailStudents) {
                const people = await userTable.find({ _id: { $in: learners } }, "email fullName").lean();
                for (const p of people) notify(p.email, `"${course.title}" is no longer available`, [`Hello ${p.fullName},`, "", `The course "${course.title}" has been removed. ${GONE_MESSAGE}`]);
            }
        }
        if (course.teachers.length) inform(course.teachers, { type: "course", title: `"${course.title}" was deleted`, body: learners.length ? "An admin deleted this course. Its learners have been told." : "An admin deleted this course.", link: "/online/manage" });

        // applications without money go (with their documents); those with money stay, closed
        const free = await applicationTable.find({ course: course._id, $nor: [WITH_MONEY] }, "documents").lean();
        removeUploadedFiles({ docs: free.flatMap((a) => (a.documents || []).map((d) => ({ path: path.join(DOCUMENT_DIR, d.filename) }))) });
        await applicationTable.deleteMany({ _id: { $in: free.map((a) => a._id) } });
        await attendanceTable.deleteMany({ course: course._id });
        removeLessonFiles(await onlineLessonTable.find({ course: course._id }, "videoFile resources").lean());
        await onlineLessonTable.deleteMany({ course: course._id });
        await lessonProgressTable.deleteMany({ course: course._id });
        await userTable.updateMany({ "teacher.coursePay.course": course._id }, { $pull: { "teacher.coursePay": { course: course._id } } });
        for (const name of [course.coverImage, course.heroImage].filter(Boolean)) fs.promises.unlink(path.join(COURSE_IMAGE_DIR, name)).catch(() => {});

        if (paid) {
            const now = new Date();
            await applicationTable.updateMany({ course: course._id, status: { $in: ["pending", "approved"] } }, { $set: { status: "dropped", change: { by: req.account._id, at: now, note: "The course was deleted" } } });
            // nothing more is owed for a course that no longer exists
            await applicationTable.updateMany({ course: course._id, "fee.status": "unpaid" }, { $unset: { fee: 1 } });
            Object.assign(course, {
                deleted: { at: now, by: req.account._id }, published: false, availability: "closed", teachers: [], coverImage: "", heroImage: "",
                cancelled: course.cancelled?.at ? course.cancelled : { at: now, by: req.account._id, reason: "Deleted" }
            });
            await course.save();
        } else {
            await course.deleteOne();
        }
        const told = learners.length ? ` Its ${learners.length} learner(s) were told it is no longer available.` : "";
        const kept = paid ? ` ${paid} payment record(s) were kept for Finance.` : "";
        return res.json({ success: true, message: `Deleted "${course.title}".${told}${kept}` });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- admins: applications ----------

const applicationFilter = async (query) => {
    const filter = {};
    if (/^[a-f0-9]{24}$/i.test(query.course || "")) filter.course = query.course;
    if (["pending", "approved", "rejected", "withdrawn"].includes(query.status)) filter.status = query.status;
    const from = query.from ? new Date(query.from) : null;
    const to = query.to ? new Date(`${query.to}T23:59:59.999Z`) : null;
    if ((from && !isNaN(from)) || (to && !isNaN(to))) filter.createdAt = { ...(from && !isNaN(from) && { $gte: from }), ...(to && !isNaN(to) && { $lte: to }) };
    const q = text(query.q, 60);
    if (q) {
        const pattern = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
        const students = await userTable.find({ role: "student", $or: [{ fullName: pattern }, { email: pattern }] }, "_id").limit(200);
        filter.$or = [{ code: pattern }, { student: { $in: students.map((s) => s._id) } }];
    }
    return filter;
};

const loadApplications = async (query, limit = 300) =>
    applicationTable.find(await applicationFilter(query)).sort({ createdAt: -1 }).limit(limit)
        .populate("student", "fullName email phone avatar country")
        .populate("course", "title slug")
        .populate("review.reviewedBy", "fullName")
        .lean();

// GET /api/online/applications?course&status&from&to&q
export const list_applications = async (req, res) => {
    try {
        const [data, counts] = await Promise.all([
            loadApplications(req.query),
            applicationTable.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
        ]);
        return res.json({ success: true, data, counts: Object.fromEntries(counts.map((c) => [c._id, c.count])) });
    } catch (error) {
        return serverError(res, error);
    }
};

// Tell a student they are accepted (email + notification); used by automatic and manual approval
const welcomeStudent = (application, course, student, note = "") => {
    const start = course.schedule?.startDate ? ` Classes start on ${new Date(course.schedule.startDate).toDateString()}.` : "";
    const due = application.fee?.status === "unpaid" ? ` Pay the first month's fee of ${application.fee.amount} to open your classroom (the fee is monthly).` : "";
    if (onlineSettings().notifications.emailStudents) notify(student.email, `You're accepted: ${course.title}`, [
        `Hello ${student.fullName || student.firstName},`,
        "",
        `Your application ${application.code} for ${course.title} has been approved.${start}${due}`,
        ...(note ? ["", `Note: ${note}`] : []),
        "",
        due ? "Pay under Online → My applications (EVC Plus, Zaad, Sahal, eDahab or card)." : "You can follow your applications under Online → My applications."
    ]);
    inform(student._id, { type: "application", title: `You're accepted: ${course.title}`, body: `Application ${application.code} was approved.${start}${due}`, link: due ? `/online/pay/${application._id}` : "/online/classroom" });
};

// PATCH /api/online/applications/:id  { decision: "approve" | "reject", note? }
export const review_application = async (req, res) => {
    const { decision } = req.body;
    const note = text(req.body.note, 500);
    if (!["approve", "reject"].includes(decision)) return res.status(400).json({ success: false, message: "Decision must be approve or reject" });
    if (decision === "reject" && !note) return res.status(400).json({ success: false, message: "Please give a reason for the rejection" });
    try {
        const application = await applicationTable.findOne({ _id: req.params.id, status: "pending" }).populate("student", "email fullName firstName").populate("course", "title capacity schedule price");
        if (!application) return res.status(404).json({ success: false, message: "No pending application with this ID" });
        if (decision === "approve" && application.course.capacity &&
            await applicationTable.countDocuments({ course: application.course._id, status: "approved" }) >= application.course.capacity) {
            return res.status(400).json({ success: false, message: "The course is full. Increase its capacity first." });
        }
        application.status = decision === "approve" ? "approved" : "rejected";
        application.review = { reviewedBy: req.account._id, reviewedAt: new Date(), note: note || undefined };
        // Paid courses: the classroom opens once the fee is paid
        if (decision === "approve") application.fee = feeFor(application.course);
        await application.save();

        const { course, student } = application;
        if (decision === "approve") welcomeStudent(application, course, student, note);
        else {
            if (onlineSettings().notifications.emailStudents) notify(student.email, `About your application for ${course.title}`, [
                `Hello ${student.fullName || student.firstName},`,
                "",
                `Your application ${application.code} for ${course.title} was not approved.`,
                ...(note ? ["", `Reason: ${note}`] : []),
                "",
                "You can follow your applications under Online → My applications."
            ]);
            inform(student._id, { type: "application", title: `Application not approved: ${course.title}`, body: note ? `Reason: ${note}` : "", link: "/online/my-applications" });
        }
        return res.json({ success: true, message: decision === "approve" ? "Application approved; the student has been emailed" : "Application rejected; the student has been emailed", data: application });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/applications/export.csv — opens in Excel
export const export_applications = async (req, res) => {
    try {
        const rows = await loadApplications(req.query, 5000);
        const cell = (value) => {
            const s = String(value ?? "");
            // Quote every cell; neutralise spreadsheet formulas
            return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
        };
        const lines = [
            ["Application ID", "Student", "Email", "Phone", "Previous education", "Course", "Status", "Applied on", "Reviewed by", "Note"],
            ...rows.map((a) => [a.code, a.student?.fullName, a.student?.email, a.phone, a.previousEducation, a.course?.title, a.status,
                new Date(a.createdAt).toISOString().slice(0, 10), a.review?.reviewedBy?.fullName, a.review?.note])
        ].map((row) => row.map(cell).join(","));
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="online-applications-${new Date().toISOString().slice(0, 10)}.csv"`);
        return res.send(`﻿${lines.join("\r\n")}`); // BOM so Excel reads Somali names correctly
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/applications/:id/documents/:filename
export const application_document = async (req, res) => {
    const filename = path.basename(req.params.filename);
    try {
        const ok = await applicationTable.exists({ _id: req.params.id, "documents.filename": filename });
        if (!ok) return res.status(404).json({ success: false, message: "Document not found" });
        res.setHeader("X-Content-Type-Options", "nosniff");
        return res.sendFile(filename, { root: DOCUMENT_DIR });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- dashboard ----------

// GET /api/online/dashboard (admins: everything; teachers: their courses)
export const dashboard = async (req, res) => {
    try {
        const isAdmin = req.account.role === "admin";
        const courseFilter = courseScope(req.account);
        const courses = await onlineCourseTable.find(courseFilter, "title published availability schedule").lean();
        const ids = courses.map((c) => c._id);
        const now = new Date();
        // Same groups as the Students page: ongoing = in a running course; active = ongoing and attended in the last 14 days
        const { rows } = await enrollmentRows(courseFilter);
        const distinct = (group) => new Set(rows.filter((r) => r.groups.includes(group)).map((r) => String(r.student._id))).size;
        const todaySessions = await attendanceTable.find({ course: { $in: ids }, date: somaliDay() }, "records submittedAt").lean();
        const today = { present: 0, absent: 0, late: 0, excused: 0 };
        for (const s of todaySessions) for (const r of s.records) today[r.status]++;
        const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

        const [applications, pending, recentEnrollments, recentPayments, revenue, salaries, recentFees, feeRevenue, feesToConfirm, feesDue, coursesToApprove, recentPurchases, purchaseRevenue, videosToApprove] = await Promise.all([
            applicationTable.countDocuments({ course: { $in: ids } }),
            applicationTable.countDocuments({ course: { $in: ids }, status: "pending" }),
            applicationTable.find({ course: { $in: ids }, status: "approved" }).sort({ "review.reviewedAt": -1 }).limit(6)
                .populate("student", "fullName avatar").populate("course", "title").lean(),
            isAdmin ? subscriptionTable.find({ status: "active", plan: { $ne: "trial" } }).sort({ updatedAt: -1 }).limit(6).populate("user", "fullName avatar").lean() : [],
            isAdmin ? subscriptionTable.aggregate([
                { $match: { status: "active", plan: { $ne: "trial" }, "review.reviewedAt": { $gte: monthStart } } },
                { $group: { _id: null, total: { $sum: { $ifNull: ["$payment.amountPaid", "$amount"] } }, count: { $sum: 1 } } }
            ]) : [],
            isAdmin ? pendingSalaries() : null,
            // Course fees
            isAdmin ? applicationTable.aggregate([
                ...paidFeeRows(), { $sort: { paidAt: -1 } }, { $limit: 6 },
                { $lookup: { from: "users", localField: "student", foreignField: "_id", as: "student", pipeline: [{ $project: { fullName: 1, avatar: 1 } }] } },
                { $lookup: { from: "online_courses", localField: "course", foreignField: "_id", as: "course", pipeline: [{ $project: { title: 1 } }] } },
                { $set: { student: { $first: "$student" }, course: { $first: "$course" } } }
            ]) : [],
            isAdmin ? applicationTable.aggregate([
                ...paidFeeRows(), { $match: { paidAt: { $gte: monthStart } } },
                { $group: { _id: null, total: { $sum: { $ifNull: ["$paidAmount", "$amount"] } }, count: { $sum: 1 } } }
            ]) : [],
            isAdmin ? applicationTable.countDocuments({ "fee.status": "pending" }) : 0,
            isAdmin ? applicationTable.countDocuments({ "fee.status": "unpaid", status: "approved" }) : 0,
            isAdmin ? onlineCourseTable.countDocuments({ "approval.status": "pending" }) : 0,
            // Single self-paced courses bought
            isAdmin ? coursePurchaseTable.find({ status: "active" }).sort({ "review.reviewedAt": -1 }).limit(6).populate("user", "fullName avatar").lean() : [],
            isAdmin ? coursePurchaseTable.aggregate([
                { $match: { status: "active", "review.reviewedAt": { $gte: monthStart } } },
                { $group: { _id: null, total: { $sum: { $ifNull: ["$payment.amountPaid", "$price"] } }, count: { $sum: 1 } } }
            ]) : [],
            // Self-paced course videos teachers uploaded
            isAdmin ? courseVideoTable.countDocuments({ status: "pending" }) : 0
        ]);
        const payments = [
            ...recentPayments.map((s) => ({ _id: s._id, kind: "plan", user: s.user, plan: planById(s.plan)?.name || s.plan, amount: s.amount, method: s.payment?.method, at: s.review?.reviewedAt || s.updatedAt })),
            ...recentFees.map((f) => ({ _id: `${f.application}-${f.period || 1}`, kind: "fee", user: f.student, plan: f.course?.title, amount: f.amount, method: f.method, methodName: FEE_METHOD_NAMES[f.method], at: f.paidAt })),
            ...recentPurchases.map((p) => ({ _id: p._id, kind: "course", user: p.user, plan: COURSE_NAMES[p.course] || p.course, amount: p.price, method: p.payment?.method, at: p.review?.reviewedAt || p.updatedAt }))
        ].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 6);

        return res.json({
            success: true,
            data: {
                scope: isAdmin ? "all" : "mine",
                availableCourses: courses.filter((c) => c.published && c.availability === "open").length,
                totalCourses: courses.length,
                applications, pendingApplications: pending,
                activeStudents: distinct("active"),
                ongoingStudents: distinct("ongoing"),
                attendanceToday: { sessions: todaySessions.length, ...today, rate: rateOf(today) },
                pendingTeacherPayments: salaries,
                recentEnrollments: recentEnrollments.map((a) => ({ _id: a._id, student: a.student, course: a.course, at: a.review?.reviewedAt })),
                recentPayments: payments,
                monthlyRevenue: isAdmin ? {
                    total: (revenue[0]?.total || 0) + (feeRevenue[0]?.total || 0) + (purchaseRevenue[0]?.total || 0),
                    plans: revenue[0]?.total || 0, payments: revenue[0]?.count || 0,
                    fees: feeRevenue[0]?.total || 0, feePayments: feeRevenue[0]?.count || 0,
                    courses: purchaseRevenue[0]?.total || 0, coursePurchases: purchaseRevenue[0]?.count || 0, month: monthStart
                } : null,
                courseFees: isAdmin ? { toConfirm: feesToConfirm, due: feesDue } : null,
                coursesToApprove,
                videosToApprove
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};
