import { liveForLessons, removeLessonLive } from "./onlineLive.controller.js";
import fs from "fs";
import path from "path";
import onlineCourseTable from "../models/onlineCourse.model.js";
import applicationTable from "../models/application.model.js";
import onlineLessonTable from "../models/onlineLesson.model.js";
import lessonProgressTable from "../models/lessonProgress.model.js";
import transporter from "../config/email.js";
import { inform } from "../utils/notify.js";
import { onlineSettings } from "../utils/onlineSettings.js";
import { LESSON_DIR, MATERIAL_DIR, MATERIAL_RE, MATERIAL_TYPES, ONLINE_VIDEO_DIR, VIDEO_RE, mayUploadSoftware } from "../config/upload.js";
import { readResources, sendMaterial } from "../utils/lessonMaterials.js";
import { feeDue, shapeFee } from "./onlineFees.controller.js";
import { serverError } from "../utils/http.js";
import { parseVideoLink, VIDEO_LINK_HELP } from "../utils/videoLink.js";
import { videoAccessOf, linkKey, NO_UPLOAD, NO_LINK } from "../utils/videoAccess.js";

// The first time a lesson becomes visible, tell the course's students (Settings → new lesson alerts)
const announce = async (lesson) => {
    if (!lesson.visible || lesson.announcedAt) return;
    lesson.announcedAt = new Date();
    await lesson.save();
    if (!onlineSettings().notifications.newLessonAlerts) return;
    const [course, enrolled] = await Promise.all([
        onlineCourseTable.findById(lesson.course, "title").lean(),
        applicationTable.find({ course: lesson.course, status: { $in: ["approved", "completed"] } }, "student").lean()
    ]);
    inform(enrolled.map((e) => e.student), { type: "lesson", title: `New lesson: ${lesson.title}`, body: course?.title || "", link: `/online/classroom/${lesson.course}?lesson=${lesson._id}` });
};

const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: [...lines, "", "Samaale Academy"].join("\n") })
        .catch((error) => console.error("Could not send email:", error.message));
const text = (value, max = 2000) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const isWebLink = (value) => {
    try {
        return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
        return false;
    }
};
const ENROLLED = ["approved", "completed"];
const TEACHER_FIELDS = "fullName firstName lastName avatar teacher.specialization";

// ---------- uploaded lesson files ----------

const isVideoFile = (name) => /\.(mp4|webm)$/.test(name);
const FILE_RE = { test: (name) => VIDEO_RE.test(name) || MATERIAL_RE.test(name) };
const CONTENT_TYPES = { ".mp4": "video/mp4", ".webm": "video/webm", ...Object.fromEntries(Object.entries(MATERIAL_TYPES).map(([ext, t]) => [ext, t.mime])) };
// Opened in the browser; everything else downloads with its original name
const INLINE = [".pdf", ".mp4", ".webm", ".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp3"];

// The folder that holds an uploaded material: private storage, or the old folder inside the project
const materialDir = (filename) => (fs.existsSync(path.join(MATERIAL_DIR, filename)) ? MATERIAL_DIR : fs.existsSync(path.join(LESSON_DIR, filename)) ? LESSON_DIR : null);

const privateVideoFile = (file) => {
    if (!file?.filename) return file;
    const value = typeof file.toObject === "function" ? file.toObject() : file;
    return { ...value, url: `/api/online/files/${file.filename}` };
};

// The lesson video the teacher uploaded (POST /lessons/upload-video), stored in private video storage.
// Videos uploaded before that change stay in back-end/uploads/lessons and keep playing from there.
const readVideo = (value) => {
    const filename = String(value?.filename || "");
    if (!VIDEO_RE.test(filename)) return null;
    const info = { filename, originalName: text(value.originalName, 200) || filename, mimeType: CONTENT_TYPES[path.extname(filename)], size: Number(value.size) || 0 };
    if (fs.existsSync(path.join(ONLINE_VIDEO_DIR, filename))) return { ...info, url: `/api/online/files/${filename}` };
    return fs.existsSync(path.join(LESSON_DIR, filename)) ? info : null;
};

// Every uploaded file a lesson uses
const filesOf = (lesson) => [lesson?.videoFile?.filename, ...(lesson?.resources || []).map((r) => r.file?.filename)].filter(Boolean);

// Deletes uploaded files by name (materials, and videos in either folder)
const unlinkFiles = (names) => {
    for (const name of names) {
        fs.promises.unlink(path.join(LESSON_DIR, name)).catch(() => {});
        fs.promises.unlink(path.join(MATERIAL_DIR, name)).catch(() => {});
        if (isVideoFile(name)) fs.promises.unlink(path.join(ONLINE_VIDEO_DIR, name)).catch(() => {});
    }
};

// Deletes the files of lessons that are being removed
export const removeLessonFiles = (lessons) => unlinkFiles(lessons.flatMap(filesOf));

// Admins manage every course; teachers only the courses they are assigned to
const manageableCourse = async (req, id) => {
    if (!isId(id)) return null;
    const course = await onlineCourseTable.findById(id, "title slug teachers schedule").lean();
    if (!course) return null;
    return req.account.role === "admin" || course.teachers.some((t) => String(t) === String(req.account._id)) ? course : null;
};

const manageableLesson = async (req) => {
    if (!isId(req.params.id)) return null;
    const lesson = await onlineLessonTable.findById(req.params.id);
    if (!lesson || !(await manageableCourse(req, lesson.course))) return null;
    return lesson;
};

// The student's enrollment in a course (approved or completed), or null
const enrollmentIn = (studentId, courseId) =>
    isId(courseId) ? applicationTable.findOne({ course: courseId, student: studentId, status: { $in: ENROLLED } }) : null;

// Checks and cleans the lesson form. Returns { values } or { error }.
// A lesson's video: an upload, a link (YouTube, Vimeo, Google Drive, direct MP4 / WebM), or both — the upload plays first.
// Older forms send keepVideoLink to keep the saved link unchanged.
const readLessonForm = (body, existing = null, access = { upload: true, link: true }) => {
    const title = text(body.title, 120);
    if (title.length < 3) return { error: "Give the lesson a title (at least 3 characters)" };
    const videoFile = body.videoFile ? readVideo(body.videoFile) : null;
    if (body.videoFile && !videoFile) return { error: "The uploaded video was not found. Please upload it again." };
    let video = null;
    let videoUrl = "";
    if (typeof body.videoLink === "string") {
        videoUrl = text(body.videoLink, 500);
        video = parseVideoLink(videoUrl);
        if (videoUrl && !video) return { error: VIDEO_LINK_HELP };
    } else if (body.keepVideoLink === true && existing?.video?.id) {
        video = { provider: existing.video.provider, id: existing.video.id, ...(existing.video.hash && { hash: existing.video.hash }) };
        videoUrl = existing.videoUrl;
    }

    // a teacher whose upload or link was turned off keeps what the lesson already has, but cannot add a new one
    if (!access.upload && videoFile && videoFile.filename !== existing?.videoFile?.filename) return { error: NO_UPLOAD };
    if (!access.link && video && linkKey(video) !== linkKey(existing?.video)) return { error: NO_LINK };

    const read = readResources(body.resources, {
        kept: new Set((existing?.resources || []).map((r) => r.file?.filename).filter(Boolean)), software: access.software,
        videoLinks: access.link !== false, keptUrls: new Set((existing?.resources || []).map((r) => r.url).filter(Boolean))
    });
    if (read.error) return { error: read.error };
    const { resources } = read;
    const durationMinutes = body.durationMinutes === "" || body.durationMinutes == null ? null : Number(body.durationMinutes);
    if (durationMinutes !== null && (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 600)) return { error: "Lesson duration must be 1 to 600 minutes" };

    const quiz = [];
    for (const [i, q] of (Array.isArray(body.quiz) ? body.quiz : []).entries()) {
        const question = text(q?.question, 300);
        const options = (Array.isArray(q?.options) ? q.options : []).map((o) => text(o, 200)).filter(Boolean);
        if (!question && !options.length) continue;
        if (!question) return { error: `Question ${i + 1} needs a question` };
        if (options.length < 2 || options.length > 6) return { error: `Question ${i + 1} needs 2 to 6 answers` };
        const answer = Number(q.answer);
        if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) return { error: `Choose the correct answer for question ${i + 1}` };
        quiz.push({ question, options, answer });
    }
    if (quiz.length > 20) return { error: "A quiz can have up to 20 questions" };

    const dueDate = body.assignment?.dueDate ? new Date(body.assignment.dueDate) : null;
    if (dueDate && isNaN(dueDate)) return { error: "Check the assignment due date" };
    const instructions = text(body.assignment?.instructions, 3000);
    // A lesson may start with only its title: the quiz and the assignment are added afterwards, from the lesson list

    return {
        values: {
            title, description: text(body.description, 5000), videoUrl: video ? videoUrl : "", video: video || undefined, videoFile: videoFile || undefined, durationMinutes,
            resources, quiz, assignment: { instructions, dueDate: instructions ? dueDate : null }, visible: body.visible === true
        }
    };
};

// ---------- lessons (admins and the course's teachers) ----------

// GET /api/online/lessons?course=ID — the course's lessons with how many students opened, finished and submitted
export const list_lessons = async (req, res) => {
    try {
        const course = await manageableCourse(req, req.query.course);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const [lessons, enrolled, stats] = await Promise.all([
            onlineLessonTable.find({ course: course._id }).sort({ order: 1, createdAt: 1 }).lean(),
            applicationTable.countDocuments({ course: course._id, status: { $in: ENROLLED } }),
            lessonProgressTable.aggregate([
                { $match: { course: course._id } },
                {
                    $group: {
                        _id: "$lesson",
                        opened: { $sum: { $cond: [{ $gt: ["$opens", 0] }, 1, 0] } },
                        completed: { $sum: { $cond: [{ $ifNull: ["$completedAt", false] }, 1, 0] } },
                        quizTaken: { $sum: { $cond: [{ $ifNull: ["$quiz.at", false] }, 1, 0] } },
                        quizScore: { $sum: { $ifNull: ["$quiz.score", 0] } },
                        quizTotal: { $sum: { $cond: [{ $ifNull: ["$quiz.at", false] }, "$quiz.total", 0] } },
                        submissions: { $sum: { $cond: [{ $ifNull: ["$submission.at", false] }, 1, 0] } },
                        ungraded: { $sum: { $cond: [{ $and: [{ $ifNull: ["$submission.at", false] }, { $eq: [{ $ifNull: ["$submission.gradedAt", null] }, null] }] }, 1, 0] } }
                    }
                }
            ])
        ]);
        const statOf = Object.fromEntries(stats.map((s) => [String(s._id), s]));
        const live = await liveForLessons(lessons.map((l) => l._id));
        return res.json({
            success: true,
            course, enrolled, serverNow: Date.now(),
            data: lessons.map((l) => {
                const s = statOf[String(l._id)] || {};
                return {
                    ...l,
                    live: live[String(l._id)] || null,
                    videoFile: privateVideoFile(l.videoFile),
                    stats: {
                        opened: s.opened || 0, completed: s.completed || 0, submissions: s.submissions || 0, ungraded: s.ungraded || 0,
                        quizTaken: s.quizTaken || 0, quizAverage: s.quizTotal ? Math.round((s.quizScore / s.quizTotal) * 100) : null
                    }
                };
            })
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/lessons  { course, ...lesson }
export const create_lesson = async (req, res) => {
    const { values, error } = readLessonForm(req.body, null, { ...videoAccessOf(req.account), software: mayUploadSoftware(req.account) });
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        const course = await manageableCourse(req, req.body.course);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const last = await onlineLessonTable.findOne({ course: course._id }, "order").sort({ order: -1 }).lean();
        const lesson = await onlineLessonTable.create({ ...values, course: course._id, order: (last?.order ?? -1) + 1, createdBy: req.account._id });
        await announce(lesson);
        return res.status(201).json({ success: true, message: values.visible ? "Lesson added and visible to students" : "Lesson saved as hidden", data: { ...lesson.toObject(), videoFile: privateVideoFile(lesson.videoFile) } });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/online/lessons/:id
export const update_lesson = async (req, res) => {
    try {
        const lesson = await manageableLesson(req);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found" });
        const { values, error } = readLessonForm(req.body, lesson, { ...videoAccessOf(req.account), software: mayUploadSoftware(req.account) });
        if (error) return res.status(400).json({ success: false, message: error });
        const before = filesOf(lesson);
        lesson.set({ ...values, video: values.video || { provider: undefined, id: undefined, hash: undefined } });
        await lesson.save();
        // Files the teacher removed from the lesson
        const kept = new Set(filesOf(lesson));
        unlinkFiles(before.filter((name) => !kept.has(name)));
        await announce(lesson);
        return res.json({ success: true, message: "Lesson saved", data: { ...lesson.toObject(), videoFile: privateVideoFile(lesson.videoFile) } });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/online/lessons/:id/visibility  { visible }
export const set_lesson_visibility = async (req, res) => {
    try {
        const lesson = await manageableLesson(req);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found" });
        lesson.visible = req.body.visible === true;
        await lesson.save();
        await announce(lesson);
        return res.json({ success: true, message: lesson.visible ? "Lesson is now visible to students" : "Lesson hidden from students" });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/lessons/reorder  { course, order: [lessonIds] }
export const reorder_lessons = async (req, res) => {
    try {
        const course = await manageableCourse(req, req.body.course);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const order = (Array.isArray(req.body.order) ? req.body.order : []).filter(isId);
        await onlineLessonTable.bulkWrite(order.map((id, index) => ({ updateOne: { filter: { _id: id, course: course._id }, update: { $set: { order: index } } } })));
        return res.json({ success: true, message: "Lesson order saved" });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/online/lessons/:id — also removes students' progress in it
export const delete_lesson = async (req, res) => {
    try {
        const lesson = await manageableLesson(req);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found" });
        await Promise.all([lesson.deleteOne(), lessonProgressTable.deleteMany({ lesson: lesson._id }), removeLessonLive(lesson._id, req.account)]);
        removeLessonFiles([lesson]);
        return res.json({ success: true, message: "Lesson deleted" });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/lessons/upload?course=ID  (multipart "file") — a document for a lesson, before the lesson is saved
export const upload_lesson_file = async (req, res) => {
    try {
        const course = await manageableCourse(req, req.query.course);
        if (!course) {
            fs.promises.unlink(path.join(MATERIAL_DIR, req.lessonFile.filename)).catch(() => {});
            return res.status(404).json({ success: false, message: "Course not found" });
        }
        return res.status(201).json({ success: true, message: "File uploaded", data: req.lessonFile });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/lessons/upload-video?course=ID  (multipart "video") — the lesson video, saved in private storage.
// Online course videos need no approval: the video is used as soon as the lesson is saved.
export const upload_lesson_video = async (req, res) => {
    if (!videoAccessOf(req.account).upload) {
        fs.promises.unlink(path.join(ONLINE_VIDEO_DIR, req.videoFile.filename)).catch(() => {});
        return res.status(403).json({ success: false, code: "VIDEO_UPLOAD_OFF", message: NO_UPLOAD });
    }
    try {
        const course = await manageableCourse(req, req.query.course);
        if (!course) {
            fs.promises.unlink(path.join(ONLINE_VIDEO_DIR, req.videoFile.filename)).catch(() => {});
            return res.status(404).json({ success: false, message: "Course not found" });
        }
        return res.status(201).json({ success: true, message: "Video uploaded", data: req.videoFile });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/files/:filename — an uploaded lesson file, for the course's staff and its students (fee settled, lesson visible).
// Videos stream with range requests, so students can skip ahead without downloading the whole file.
export const lesson_file = async (req, res) => {
    const filename = path.basename(String(req.params.filename || ""));
    if (!FILE_RE.test(filename)) return res.status(404).json({ success: false, message: "File not found" });
    try {
        const lesson = await onlineLessonTable.findOne({ $or: [{ "videoFile.filename": filename }, { "resources.file.filename": filename }] }, "course visible videoFile resources").lean();
        let allowed = false;
        if (lesson) {
            if (["admin", "teacher"].includes(req.account.role)) allowed = Boolean(await manageableCourse(req, lesson.course));
            else if (lesson.visible) {
                const enrollment = await enrollmentIn(req.account._id, lesson.course);
                allowed = Boolean(enrollment) && !feeDue(enrollment);
            }
        }
        const videoPath = isVideoFile(filename) && fs.existsSync(path.join(ONLINE_VIDEO_DIR, filename))
            ? ONLINE_VIDEO_DIR
            : materialDir(filename) || LESSON_DIR;
        const fileExists = fs.existsSync(path.join(videoPath, filename));
        // Teachers can open a file they just uploaded, before the lesson is saved
        if (!lesson && ["admin", "teacher"].includes(req.account.role)) allowed = fileExists;
        if (!allowed) return res.status(404).json({ success: false, message: "File not found" });

        if (!isVideoFile(filename)) return sendMaterial(req, res, filename, lesson?.resources.find((r) => r.file?.filename === filename)?.file.originalName);
        const ext = path.extname(filename);
        const original = lesson?.videoFile?.filename === filename ? lesson.videoFile.originalName : lesson?.resources.find((r) => r.file?.filename === filename)?.file.originalName;
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "private, no-store");
        // PDFs, pictures, audio and videos open in the browser; everything else downloads with its original name
        if (!INLINE.includes(ext) || req.query.download === "1") {
            const name = (original || filename).replace(/[\r\n"]/g, "");
            res.setHeader("Content-Disposition", `attachment; filename="${name.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`);
        }
        return res.sendFile(filename, { root: videoPath, headers: { "Content-Type": CONTENT_TYPES[ext] } });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/lessons/:id/progress — every enrolled student: opened, finished, quiz score, assignment
export const lesson_progress = async (req, res) => {
    try {
        const lesson = await manageableLesson(req);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found" });
        const [enrolled, progress] = await Promise.all([
            applicationTable.find({ course: lesson.course, status: { $in: ENROLLED } }, "student status").populate("student", "fullName email avatar").lean(),
            lessonProgressTable.find({ lesson: lesson._id }).lean()
        ]);
        const byStudent = Object.fromEntries(progress.map((p) => [String(p.student), p]));
        const rows = enrolled.filter((e) => e.student).map((e) => {
            const p = byStudent[String(e.student._id)];
            return { student: e.student, opens: p?.opens || 0, lastOpenedAt: p?.lastOpenedAt, completedAt: p?.completedAt, quiz: p?.quiz?.at ? p.quiz : null, submission: p?.submission?.at ? p.submission : null };
        }).sort((a, b) => (b.submission && !b.submission.gradedAt) - (a.submission && !a.submission.gradedAt) || a.student.fullName.localeCompare(b.student.fullName));
        return res.json({ success: true, data: { lesson: { _id: lesson._id, title: lesson.title, quiz: lesson.quiz.length, assignment: lesson.assignment }, rows } });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/online/lessons/:id/submissions/:student  { grade, feedback }
export const grade_submission = async (req, res) => {
    const grade = Number(req.body.grade);
    if (!Number.isInteger(grade) || grade < 0 || grade > 100) return res.status(400).json({ success: false, message: "Enter a grade from 0 to 100" });
    try {
        const lesson = await manageableLesson(req);
        if (!lesson || !isId(req.params.student)) return res.status(404).json({ success: false, message: "Lesson not found" });
        const progress = await lessonProgressTable.findOne({ lesson: lesson._id, student: req.params.student, "submission.at": { $ne: null } }).populate("student", "fullName email");
        if (!progress) return res.status(404).json({ success: false, message: "This student has not submitted the assignment" });
        Object.assign(progress.submission, { grade, feedback: text(req.body.feedback, 2000), gradedBy: req.account._id, gradedAt: new Date() });
        await progress.save();
        const course = await onlineCourseTable.findById(lesson.course, "title").lean();
        inform(progress.student._id, { type: "grade", title: `Graded ${grade}/100: ${lesson.title}`, body: progress.submission.feedback || course?.title || "", link: `/online/classroom/${lesson.course}?lesson=${lesson._id}` });
        if (onlineSettings().notifications.emailStudents) notify(progress.student.email, `Assignment graded: ${lesson.title}`, [
            `Hello ${progress.student.fullName},`, "",
            `Your assignment for "${lesson.title}" (${course?.title}) has been graded.`, "",
            `Grade: ${grade}/100`,
            ...(progress.submission.feedback ? ["", `Feedback from your teacher:`, progress.submission.feedback] : []), "",
            "Open your classroom under Online → My classroom to see it."
        ]);
        return res.json({ success: true, message: `Grade saved; ${progress.student.fullName} has been emailed` });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- classroom (students) ----------

// GET /api/online/classroom — the courses this student is enrolled in, with lesson progress
export const my_classroom = async (req, res) => {
    try {
        const enrollments = await applicationTable.find({ student: req.account._id, status: { $in: ENROLLED } }, "course status feedback code fee")
            .populate({ path: "course", select: "title slug schedule category level teachers durationWeeks", match: { "cancelled.at": null }, populate: { path: "teachers", select: TEACHER_FIELDS } }).lean();
        const ids = enrollments.filter((e) => e.course).map((e) => e.course._id);
        const [lessons, done] = await Promise.all([
            onlineLessonTable.find({ course: { $in: ids }, visible: true }, "course title order").sort({ order: 1, createdAt: 1 }).lean(),
            lessonProgressTable.find({ student: req.account._id, course: { $in: ids }, completedAt: { $ne: null } }, "lesson").lean()
        ]);
        const finished = new Set(done.map((d) => String(d.lesson)));
        return res.json({
            success: true,
            data: enrollments.filter((e) => e.course).map((e) => {
                const mine = lessons.filter((l) => String(l.course) === String(e.course._id));
                const completed = mine.filter((l) => finished.has(String(l._id))).length;
                return {
                    _id: e._id, status: e.status, code: e.code, course: e.course, rated: Boolean(e.feedback?.rating),
                    fee: shapeFee(e.fee), locked: feeDue(e),
                    lessons: mine.length, completed, progress: mine.length ? Math.round((completed / mine.length) * 100) : 0,
                    next: mine.find((l) => !finished.has(String(l._id)))?.title || null
                };
            })
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// What a student may see of a lesson: quiz answers only after they have taken the quiz
const lessonForStudent = (lesson, progress) => {
    const quizTaken = Boolean(progress?.quiz?.at);
    return {
        _id: lesson._id, title: lesson.title, description: lesson.description, order: lesson.order, durationMinutes: lesson.durationMinutes ?? null,
        video: lesson.video?.id ? lesson.video : null, videoFile: lesson.videoFile?.filename ? privateVideoFile(lesson.videoFile) : null, resources: lesson.resources,
        quiz: lesson.quiz.map((q) => ({ question: q.question, options: q.options, ...(quizTaken && { answer: q.answer }) })),
        assignment: lesson.assignment?.instructions ? lesson.assignment : null,
        progress: progress ? { opens: progress.opens, completedAt: progress.completedAt, quiz: progress.quiz?.at ? progress.quiz : null, submission: progress.submission?.at ? progress.submission : null } : null
    };
};

// GET /api/online/classroom/:courseId — the course's visible lessons with this student's progress
export const classroom_course = async (req, res) => {
    try {
        const enrollment = await enrollmentIn(req.account._id, req.params.courseId);
        if (!enrollment) return res.status(404).json({ success: false, message: "You are not enrolled in this course" });
        // A cancelled course is closed to its students
        if (await onlineCourseTable.exists({ _id: enrollment.course, "cancelled.at": { $ne: null } })) return res.status(404).json({ success: false, message: "This course was cancelled" });
        // Paid courses: the classroom opens once the fee is paid (or waived)
        if (feeDue(enrollment)) {
            const course = await onlineCourseTable.findById(enrollment.course, "title slug").lean();
            return res.status(402).json({
                success: false, code: "FEE_DUE",
                message: enrollment.fee.status === "pending" ? "Your payment is waiting for confirmation. The classroom opens as soon as it is confirmed." : "Pay the course fee to open your classroom.",
                data: { applicationId: enrollment._id, course, fee: shapeFee(enrollment.fee) }
            });
        }
        const [course, lessons, progress] = await Promise.all([
            onlineCourseTable.findById(enrollment.course, "title slug schedule category level teachers roadmap").populate("teachers", TEACHER_FIELDS).lean(),
            onlineLessonTable.find({ course: enrollment.course, visible: true }).sort({ order: 1, createdAt: 1 }).lean(),
            lessonProgressTable.find({ course: enrollment.course, student: req.account._id }).lean()
        ]);
        const byLesson = Object.fromEntries(progress.map((p) => [String(p.lesson), p]));
        return res.json({
            success: true,
            data: {
                course, status: enrollment.status, applicationId: enrollment._id,
                // Students who completed the course can open their certificate
                certificate: enrollment.status === "completed" ? `online-${enrollment.course}` : null,
                feedback: enrollment.feedback?.rating ? enrollment.feedback : null,
                // each lesson carries its live class (if it has one); serverNow keeps the countdowns on server time
                lessons: await (async () => {
                    const live = await liveForLessons(lessons.map((l) => l._id), req.account._id);
                    return lessons.map((l) => ({ ...lessonForStudent(l, byLesson[String(l._id)]), live: live[String(l._id)] || null }));
                })(),
                serverNow: Date.now()
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// The visible lesson and the student's enrollment in its course, or null
const studentLesson = async (req) => {
    if (!isId(req.params.id)) return null;
    const lesson = await onlineLessonTable.findOne({ _id: req.params.id, visible: true });
    if (!lesson) return null;
    const enrollment = await enrollmentIn(req.account._id, lesson.course);
    return enrollment && !feeDue(enrollment) ? lesson : null;
};

const progressFilter = (lesson, req) => ({ lesson: lesson._id, student: req.account._id });

// POST /api/online/classroom/lessons/:id/open — counts a view
export const open_lesson = async (req, res) => {
    try {
        const lesson = await studentLesson(req);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found" });
        const now = new Date();
        await lessonProgressTable.updateOne(progressFilter(lesson, req), { $inc: { opens: 1 }, $set: { lastOpenedAt: now }, $setOnInsert: { course: lesson.course, firstOpenedAt: now } }, { upsert: true });
        return res.json({ success: true });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/classroom/lessons/:id/complete  { done } — the student finished (or un-finished) the lesson
export const complete_lesson = async (req, res) => {
    try {
        const lesson = await studentLesson(req);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found" });
        const done = req.body.done !== false;
        // only a lesson the student actually opened (open_lesson) can be marked watched
        if (done && !await lessonProgressTable.exists({ ...progressFilter(lesson, req), firstOpenedAt: { $ne: null } })) {
            return res.status(403).json({ success: false, code: "LESSON_NOT_OPENED", message: "Open the lesson first" });
        }
        await lessonProgressTable.updateOne(progressFilter(lesson, req), { $set: { completedAt: done ? new Date() : null }, $setOnInsert: { course: lesson.course } }, { upsert: true });
        return res.json({ success: true, message: done ? "Lesson marked as completed" : "Lesson marked as not completed" });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/classroom/lessons/:id/quiz  { answers: [index per question] } — graded straight away
export const submit_quiz = async (req, res) => {
    try {
        const lesson = await studentLesson(req);
        if (!lesson || !lesson.quiz.length) return res.status(404).json({ success: false, message: "Quiz not found" });
        const answers = Array.isArray(req.body.answers) ? req.body.answers.map(Number) : [];
        if (answers.length !== lesson.quiz.length || answers.some((a, i) => !Number.isInteger(a) || a < 0 || a >= lesson.quiz[i].options.length)) {
            return res.status(400).json({ success: false, message: "Answer every question before submitting" });
        }
        const score = answers.filter((a, i) => a === lesson.quiz[i].answer).length;
        const progress = await lessonProgressTable.findOneAndUpdate(
            progressFilter(lesson, req),
            { $set: { "quiz.answers": answers, "quiz.score": score, "quiz.total": answers.length, "quiz.at": new Date() }, $inc: { "quiz.attempts": 1 }, $setOnInsert: { course: lesson.course } },
            { upsert: true, returnDocument: "after" }
        ).lean();
        return res.json({ success: true, message: `You scored ${score} out of ${answers.length}`, data: lessonForStudent(lesson, progress) });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/classroom/lessons/:id/submit  { text, link } — the assignment (can be resubmitted until graded)
export const submit_assignment = async (req, res) => {
    const body = text(req.body.text, 5000);
    const link = text(req.body.link, 500);
    if (!body && !link) return res.status(400).json({ success: false, message: "Write your answer or paste a link to your work" });
    if (link && !isWebLink(link)) return res.status(400).json({ success: false, message: "The link must start with https://" });
    try {
        const lesson = await studentLesson(req);
        if (!lesson?.assignment?.instructions) return res.status(404).json({ success: false, message: "Assignment not found" });
        const existing = await lessonProgressTable.findOne(progressFilter(lesson, req), "submission").lean();
        if (existing?.submission?.gradedAt) return res.status(409).json({ success: false, message: "This assignment has already been graded" });
        const progress = await lessonProgressTable.findOneAndUpdate(
            progressFilter(lesson, req),
            { $set: { submission: { text: body, link, at: new Date() } }, $setOnInsert: { course: lesson.course } },
            { upsert: true, returnDocument: "after" }
        ).lean();
        const course = await onlineCourseTable.findById(lesson.course, "title teachers").lean();
        inform(course?.teachers, { type: "assignment", title: `New submission: ${lesson.title}`, body: `${req.account.fullName} · ${course?.title}`, link: `/online/lessons?course=${lesson.course}` });
        return res.json({ success: true, message: existing?.submission?.at ? "Your new answer replaced the previous one" : "Assignment submitted; your teacher will grade it", data: lessonForStudent(lesson, progress) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/online/classroom/:courseId/feedback  { rating 1–5, comment }
export const rate_course = async (req, res) => {
    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ success: false, message: "Choose a rating from 1 to 5 stars" });
    try {
        const enrollment = await enrollmentIn(req.account._id, req.params.courseId);
        if (!enrollment) return res.status(404).json({ success: false, message: "You are not enrolled in this course" });
        enrollment.feedback = { rating, comment: text(req.body.comment, 1000), at: new Date() };
        await enrollment.save();
        const course = await onlineCourseTable.findById(enrollment.course, "title teachers").lean();
        inform(course?.teachers, { type: "rating", title: `New ${rating}-star rating: ${course?.title}`, body: enrollment.feedback.comment || "" });
        return res.json({ success: true, message: "Thank you for your feedback", data: enrollment.feedback });
    } catch (error) {
        return serverError(res, error);
    }
};
