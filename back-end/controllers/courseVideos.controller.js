import fs from "fs";
import path from "path";
import courseVideoTable from "../models/courseVideo.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import subscriptionTable from "../models/subscription.model.js";
import videoViewTable from "../models/videoView.model.js";
import { COURSE_IDS } from "../config/academics.js";
import offlineCourseTable from "../models/offlineCourse.model.js";
import { staffCourse, ownsCourse, ownedCourseSlugs } from "../utils/selfPacedCourses.js";
import { COURSE_NAMES, coursePrices, planById, todayKey } from "../config/plans.js";
import { COURSE_VIDEO_DIR, VIDEO_RE } from "../config/upload.js";
import { videoSeconds } from "../utils/videoDuration.js";
import { inform, informAdmins } from "../utils/notify.js";
import { serverError } from "../utils/http.js";

// Videos for the self-paced courses' lessons: teachers upload them (private storage) and an admin
// approves them before they play. The lesson list itself lives in the front-end (pages/Courses/*/courseData.js).

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const LESSON_ID_RE = /^[a-z0-9-]{1,100}$/i;
const courseName = (id) => COURSE_NAMES[id] || id;
const urlOf = (filename) => `/api/course-videos/video/${filename}`;
const removeFile = (filename) => filename && fs.promises.unlink(path.join(COURSE_VIDEO_DIR, filename)).catch(() => {});
const MANAGE_LINK = "/offline/videos";

const studentMayWatch = async (userId, course, lessonId) => {
    if (await coursePurchaseTable.exists({ user: userId, course, status: "active" })) return true;
    if (!COURSE_IDS.includes(course)) return false;
    if (coursePrices()[course] === 0) return true;

    const now = new Date();
    const subscription = await subscriptionTable.findOne({
        user: userId, status: "active", startsAt: { $lte: now }, expiresAt: { $gt: now }
    }).sort({ expiresAt: -1 });
    if (!subscription) return false;

    const plan = planById(subscription.plan);
    if (!plan) return false;
    if (plan.dailyVideoLimit === null && plan.courseLimit === null) return true;
    if (!subscription.trialCourses?.includes(course)) return false;

    const day = todayKey();
    if (await videoViewTable.exists({ user: userId, day, course, lessonId })) return true;
    if (await videoViewTable.countDocuments({ user: userId, day }) >= plan.dailyVideoLimit) return false;
    await videoViewTable.create({ user: userId, day, course, lessonId }).catch((error) => {
        if (error.code !== 11000) throw error;
    });
    return true;
};

// May the learner open this course's lesson files? Same rules as its videos (purchase, free course, plan, free-trial course),
// without counting a daily video view.
export const studentMayOpenCourse = async (userId, course) => {
    if (await coursePurchaseTable.exists({ user: userId, course, status: "active" })) return true;
    if (!COURSE_IDS.includes(course)) return false;
    if (coursePrices()[course] === 0) return true;
    const now = new Date();
    const subscription = await subscriptionTable.findOne({ user: userId, status: "active", startsAt: { $lte: now }, expiresAt: { $gt: now } }).sort({ expiresAt: -1 });
    const plan = subscription && planById(subscription.plan);
    if (!plan) return false;
    return (plan.dailyVideoLimit === null && plan.courseLimit === null) || Boolean(subscription.trialCourses?.includes(course));
};

// The approved video's address for a lesson, or null (used when a learner opens the lesson)
export const approvedVideo = async (course, lessonId) => {
    const video = await courseVideoTable.findOne({ course, lessonId, status: "approved" }, "file.filename").lean();
    return video ? urlOf(video.file.filename) : null;
};

const shape = (v) => ({
    _id: v._id, course: v.course, courseName: courseName(v.course), lessonId: v.lessonId, lessonTitle: v.lessonTitle, status: v.status, note: v.note,
    file: { originalName: v.file.originalName, size: v.file.size, mimeType: v.file.mimeType },
    // Only pending and approved videos still have their file
    url: ["pending", "approved"].includes(v.status) ? urlOf(v.file.filename) : null,
    uploadedBy: v.uploadedBy ? { _id: v.uploadedBy._id, fullName: v.uploadedBy.fullName, avatar: v.uploadedBy.avatar } : null,
    review: v.review?.reviewedAt ? { note: v.review.note || "", reviewedAt: v.review.reviewedAt, reviewedBy: v.review.reviewedBy?.fullName || "" } : null,
    createdAt: v.createdAt
});

// Makes `video` the lesson's approved video; the one it replaces is marked and its file deleted
const approve = async (video, adminId, note = "") => {
    const previous = await courseVideoTable.find({ course: video.course, lessonId: video.lessonId, status: "approved", _id: { $ne: video._id } });
    for (const old of previous) {
        old.status = "replaced";
        await old.save();
        removeFile(old.file.filename);
    }
    video.status = "approved";
    video.review = { reviewedBy: adminId, reviewedAt: new Date(), note };
    await video.save();
};

// GET /api/course-videos/lessons/:course — the lessons that have an approved uploaded video (for the lesson list icons)
export const lessons_with_video = async (req, res) => {
    if (!COURSE_IDS.includes(req.params.course)) return res.status(404).json({ success: false, message: "Unknown course" });
    try {
        const videos = await courseVideoTable.find({ course: req.params.course, status: "approved" }, "lessonId file").lean();
        // How long each lesson's video plays (seconds), read from the file once and then kept with the video
        const durations = {};
        for (const v of videos) {
            let seconds = v.file?.durationSeconds;
            if (!seconds && v.file?.filename) {
                seconds = await videoSeconds(path.join(COURSE_VIDEO_DIR, path.basename(v.file.filename)));
                if (seconds) await courseVideoTable.updateOne({ _id: v._id }, { $set: { "file.durationSeconds": seconds } });
            }
            if (seconds) durations[v.lessonId] = seconds;
        }
        // data: the lessons that have a video (as before); durations: { lessonId: seconds }
        return res.json({ success: true, data: videos.map((v) => v.lessonId), durations });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/course-videos/video/:filename — admins; a teacher for their own uploads and their own courses' videos;
// everyone else (other teachers too) only an approved video, with the same course access as opening a lesson.
export const stream_course_video = async (req, res) => {
    const filename = String(req.params.filename || "");
    if (!VIDEO_RE.test(filename)) return res.status(404).json({ success: false, message: "Video not found" });
    try {
        const video = await courseVideoTable.findOne({ "file.filename": filename }, "course lessonId status uploadedBy").lean();
        if (!video || !fs.existsSync(path.join(COURSE_VIDEO_DIR, filename))) {
            return res.status(404).json({ success: false, message: "Video not found" });
        }

        const admin = req.account.role === "admin";
        const teacher = req.account.role === "teacher" && (
            String(video.uploadedBy) === String(req.account._id)
            || ownsCourse(req.account, await offlineCourseTable.findOne({ slug: video.course }, "createdBy instructorId").lean())
        );
        if (!admin && !teacher) {
            if (video.status !== "approved" || !(await studentMayWatch(req.account._id, video.course, video.lessonId))) {
                return res.status(404).json({ success: false, message: "Video not found" });
            }
        }

        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("Content-Type", filename.endsWith(".webm") ? "video/webm" : "video/mp4");
        return res.sendFile(filename, { root: COURSE_VIDEO_DIR });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/course-videos/manage?course=&status= — admins see every upload; teachers see their own courses' videos
// and their own uploads, never another teacher's course
export const list_course_videos = async (req, res) => {
    try {
    const filter = {};
    const admin = req.account.role === "admin";
    if (req.query.course) {
        const target = await staffCourse(req.query.course);
        if (!target || !ownsCourse(req.account, target.course)) return res.status(404).json({ success: false, message: "Unknown course" });
        filter.course = req.query.course;
    }
    if (["pending", "approved", "rejected"].includes(req.query.status)) filter.status = req.query.status;
    else filter.status = { $ne: "replaced" };
    if (!admin) filter.$or = [{ course: { $in: await ownedCourseSlugs(req.account) } }, { uploadedBy: req.account._id }];
        const [videos, pending] = await Promise.all([
            courseVideoTable.find(filter).sort({ createdAt: -1 }).limit(500).populate("uploadedBy", "fullName avatar").populate("review.reviewedBy", "fullName").lean(),
            courseVideoTable.countDocuments({ status: "pending", ...(req.account.role !== "admin" && { uploadedBy: req.account._id }) })
        ]);
        return res.json({ success: true, data: videos.map(shape), pending });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/course-videos/upload  (multipart: course, lessonId, lessonTitle, note, then "video")
// A teacher's video waits for an admin; an admin's own upload is approved straight away.
export const upload_course_video = async (req, res) => {
    const { filename } = req.videoFile;
    const course = String(req.body.course || "");
    const lessonId = String(req.body.lessonId || "");
    if (!LESSON_ID_RE.test(lessonId)) {
        removeFile(filename);
        return res.status(400).json({ success: false, message: "Choose the course and the lesson for this video" });
    }
    try {
        const admin = req.account.role === "admin";
        // a course whose lesson exists; teachers only their own courses (created by them or they are its instructor)
        const target = await staffCourse(course);
        if (target && !ownsCourse(req.account, target.course)) {
            removeFile(filename);
            return res.status(403).json({ success: false, message: "You can only upload videos to your own courses" });
        }
        const lessonExists = target && target.course.sections.some((sec) => sec.lessons.some((l) => l.id === lessonId));
        if (!target || !lessonExists) {
            removeFile(filename);
            return res.status(400).json({ success: false, message: "Choose the course and the lesson for this video" });
        }
        const lessonTitle = text(req.body.lessonTitle, 160) || lessonId;
        // Uploading again before the review replaces the teacher's earlier video for that lesson
        const earlier = await courseVideoTable.find({ course, lessonId, status: "pending", uploadedBy: req.account._id });
        for (const old of earlier) {
            old.status = "replaced";
            await old.save();
            removeFile(old.file.filename);
        }
        const video = await courseVideoTable.create({
            course, lessonId, lessonTitle, note: text(req.body.note, 1000), uploadedBy: req.account._id,
            file: { filename, originalName: req.videoFile.originalName, mimeType: req.videoFile.mimeType, size: req.videoFile.size }
        });
        if (admin) {
            await approve(video, req.account._id);
        } else {
            informAdmins({ type: "lesson", title: `New video to approve: ${lessonTitle}`, body: `${req.account.fullName} · ${target.title}`, link: `${MANAGE_LINK}?status=pending` });
        }
        await video.populate("uploadedBy", "fullName avatar");
        return res.status(201).json({
            success: true,
            message: admin ? "Video uploaded and published in the lesson" : "Video uploaded. It will appear in the lesson once an admin approves it.",
            data: shape(video.toObject())
        });
    } catch (error) {
        removeFile(filename);
        return serverError(res, error);
    }
};

// PATCH /api/course-videos/:id/review  { decision: "approve" | "reject", note } — admins
export const review_course_video = async (req, res) => {
    const decision = req.body.decision;
    const note = text(req.body.note, 1000);
    if (!["approve", "reject"].includes(decision)) return res.status(400).json({ success: false, message: "Choose approve or reject" });
    if (decision === "reject" && note.length < 3) return res.status(400).json({ success: false, message: "Tell the teacher why the video was not approved" });
    try {
        const video = isId(req.params.id) ? await courseVideoTable.findById(req.params.id) : null;
        if (!video) return res.status(404).json({ success: false, message: "Video not found" });
        if (video.status !== "pending") return res.status(409).json({ success: false, message: "This video has already been reviewed" });
        if (decision === "approve") {
            await approve(video, req.account._id, note);
        } else {
            video.status = "rejected";
            video.review = { reviewedBy: req.account._id, reviewedAt: new Date(), note };
            await video.save();
            removeFile(video.file.filename);
        }
        if (String(video.uploadedBy) !== String(req.account._id)) {
            inform(video.uploadedBy, {
                type: "lesson",
                title: decision === "approve" ? `Video approved: ${video.lessonTitle}` : `Video not approved: ${video.lessonTitle}`,
                body: note || courseName(video.course),
                link: MANAGE_LINK
            });
        }
        return res.json({ success: true, message: decision === "approve" ? "Video approved; it now plays in the lesson" : "Video rejected; the teacher has been told why" });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/course-videos/:id — a teacher can withdraw their own video while it waits (or clear a rejected one);
// an admin can remove any, including the approved one (the lesson then plays its built-in video, if it has one)
export const delete_course_video = async (req, res) => {
    try {
        const video = isId(req.params.id) ? await courseVideoTable.findById(req.params.id) : null;
        const admin = req.account.role === "admin";
        const own = video && String(video.uploadedBy) === String(req.account._id) && ["pending", "rejected"].includes(video.status);
        if (!video || (!admin && !own)) return res.status(404).json({ success: false, message: "Video not found" });
        await video.deleteOne();
        removeFile(video.file.filename);
        return res.json({ success: true, message: video.status === "approved" ? "Video removed from the lesson" : "Video deleted" });
    } catch (error) {
        return serverError(res, error);
    }
};
