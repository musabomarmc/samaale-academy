import crypto from "crypto";
import fs from "fs";
import path from "path";
import bcrypt from "bcrypt";
import userTable from "../models/auth.model.js";
import courseTable from "../models/offlineCourse.model.js";
import videoTable from "../models/courseVideo.model.js";
import progressTable from "../models/progress.model.js";
import subscriptionTable from "../models/subscription.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import certificateTable from "../models/certificate.model.js";
import transporter from "../config/email.js";
import { AVATAR_DIR, removeUploadedFiles } from "../config/upload.js";
import { COURSE_IDS } from "../config/academics.js";
import { COURSE_LESSONS, COURSE_NAMES, planById } from "../config/plans.js";
import { checkEmail } from "../utils/signupValidation.js";
import { revokeSessions } from "../utils/sessions.js";
import { programFilter } from "../middleware/auth.middleware.js";
import { generateId } from "./auth.controller.js";
import { inform } from "../utils/notify.js";
import { serverError } from "../utils/http.js";

// Offline → people: the teachers of the self-paced courses and the learners who take them. Everything here is the offline
// side only: the online side has its own teachers and students under Online.

const text = (value, max = 200) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const PHONE_RE = /^\+?[0-9\s-]{7,20}$/;
const GENDERS = ["Male", "Female"];

const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: [...lines, "", "Samaale Academy"].join("\n") })
        .catch((error) => console.error("Could not send email:", error.message));

const tempPassword = () => `Sa-${crypto.randomBytes(6).toString("base64url")}${crypto.randomInt(10, 100)}`;

// ---------- offline teachers ----------

const TEACHER_FIELDS = "fullName firstName lastName email phone altPhone city country gender avatar status createdAt teacher.employeeId teacher.specialization teacher.bio teacher.teachingExperience teacher.languages teacher.linkedIn teacher.videoAccess teacher.program";
const offlineTeacher = (id) => (isId(id) ? userTable.findOne({ _id: id, role: "teacher", "teacher.program": programFilter("offline") }) : null);

// Reads the details an admin types for a teacher; returns { values } or { error }
const readTeacherForm = (body, { creating }) => {
    const fullName = text(body.fullName, 80);
    const phone = text(body.phone, 20);
    const experience = body.teachingExperience === "" || body.teachingExperience === undefined ? undefined : Number(body.teachingExperience);
    if (fullName.split(/\s+/).length < 2) return { error: "Enter the teacher's full name (first and last name)" };
    if (phone && !PHONE_RE.test(phone)) return { error: "Enter a valid phone number" };
    if (experience !== undefined && !(experience >= 0 && experience <= 60)) return { error: "Years of teaching must be between 0 and 60" };
    if (body.gender && !GENDERS.includes(body.gender)) return { error: "Choose Male or Female" };
    const linkedIn = text(body.linkedIn, 200);
    if (linkedIn && !/^https?:\/\/\S+\.\S+$/.test(linkedIn)) return { error: "Enter a link that starts with https://" };
    let email;
    if (creating) {
        email = text(body.email, 120).toLowerCase();
        const emailError = checkEmail(email, "teacher");
        if (emailError) return { error: emailError };
    }
    const [firstName, ...rest] = fullName.split(/\s+/);
    return {
        values: {
            fullName, firstName, lastName: rest.join(" "), phone, email,
            gender: text(body.gender, 10), city: text(body.city, 60), country: text(body.country, 60),
            specialization: text(body.specialization, 120), bio: text(body.bio, 1500), linkedIn,
            teachingExperience: experience,
            languages: (Array.isArray(body.languages) ? body.languages : []).map((l) => text(l, 30)).filter(Boolean).slice(0, 8)
        }
    };
};

// GET /api/offline/teachers (admins) — the offline block: teachers of the self-paced courses, with what they made and uploaded
export const list_offline_teachers = async (req, res) => {
    try {
        const teachers = await userTable.find({ role: "teacher", status: { $in: ["active", "suspended"] }, "teacher.program": programFilter("offline") }, TEACHER_FIELDS).sort({ fullName: 1 }).lean();
        const ids = teachers.map((t) => t._id);
        const [courses, videos, lastVideo] = await Promise.all([
            courseTable.aggregate([{ $match: { createdBy: { $in: ids } } }, { $group: { _id: { by: "$createdBy", status: "$status" }, n: { $sum: 1 } } }]),
            videoTable.aggregate([{ $match: { uploadedBy: { $in: ids } } }, { $group: { _id: { by: "$uploadedBy", status: "$status" }, n: { $sum: 1 } } }]),
            videoTable.aggregate([{ $match: { uploadedBy: { $in: ids } } }, { $group: { _id: "$uploadedBy", at: { $max: "$createdAt" } } }])
        ]);
        const count = (list, id, status) => list.find((x) => String(x._id.by) === String(id) && x._id.status === status)?.n || 0;
        return res.json({
            success: true,
            data: teachers.map((t) => ({
                ...t,
                courses: { published: count(courses, t._id, "published"), pending: count(courses, t._id, "pending"), draft: count(courses, t._id, "draft") },
                videos: { approved: count(videos, t._id, "approved"), pending: count(videos, t._id, "pending"), rejected: count(videos, t._id, "rejected") },
                lastUpload: lastVideo.find((v) => String(v._id) === String(t._id))?.at || null
            }))
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/offline/teachers (admins) — creates an active offline teacher and emails a temporary password
export const create_offline_teacher = async (req, res) => {
    const { values, error } = readTeacherForm(req.body, { creating: true });
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        if (await userTable.exists({ email: values.email })) return res.status(409).json({ success: false, message: "An account with this email already exists" });
        const password = tempPassword();
        const teacher = await userTable.create({
            fullName: values.fullName, firstName: values.firstName, lastName: values.lastName, email: values.email, phone: values.phone,
            gender: values.gender, city: values.city, country: values.country,
            password: await bcrypt.hash(password, 10),
            role: "teacher", status: "active", emailVerified: true,
            teacher: {
                employeeId: await generateId("EMP", "teacher.employeeId"), program: "offline",
                specialization: values.specialization, bio: values.bio, linkedIn: values.linkedIn,
                teachingExperience: values.teachingExperience, languages: values.languages.length ? values.languages : undefined
            },
            review: { reviewedBy: req.account._id, reviewedAt: new Date(), note: "Added by an administrator (offline)" }
        });
        notify(values.email, "Your Samaale Academy teacher account", [
            `Hello ${values.fullName},`, "",
            "An administrator has created a teacher account for you at Samaale Academy. You will create self-paced courses and upload their videos.", "",
            `Email: ${values.email}`, `Temporary password: ${password}`, "",
            "Please sign in and change your password under Settings → Security."
        ]);
        inform(teacher._id, { type: "account", title: "Welcome to Samaale Academy", body: "You teach the self-paced (Offline) courses.", link: "/offline/dashboard" });
        return res.status(201).json({ success: true, message: `Teacher account created; sign-in details were emailed to ${values.email}`, data: { _id: teacher._id } });
    } catch (e) {
        return serverError(res, e);
    }
};

// POST /api/offline/teachers/:id/photo (admins, multipart "profilePhoto") — the teacher's profile photo
export const offline_teacher_photo = async (req, res) => {
    const photo = req.files?.profilePhoto?.[0];
    if (!photo) {
        removeUploadedFiles(req.files);
        return res.status(400).json({ success: false, message: "Choose a JPG, PNG or WEBP image (max 3MB)" });
    }
    try {
        const teacher = await userTable.findOne({ _id: req.params.id, role: "teacher" });
        if (!teacher) {
            removeUploadedFiles(req.files);
            return res.status(404).json({ success: false, message: "Teacher not found" });
        }
        const previous = teacher.avatar;
        teacher.avatar = `/uploads/avatars/${photo.filename}`;
        await teacher.save();
        if (previous?.startsWith("/uploads/avatars/")) fs.promises.unlink(path.join(AVATAR_DIR, path.basename(previous))).catch(() => {});
        return res.json({ success: true, message: "Photo saved", data: { _id: teacher._id, avatar: teacher.avatar } });
    } catch (error) {
        removeUploadedFiles(req.files);
        return serverError(res, error);
    }
};

// PATCH /api/offline/teachers/:id (admins) — edit an offline teacher's details
export const update_offline_teacher = async (req, res) => {
    const { values, error } = readTeacherForm(req.body, { creating: false });
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        const teacher = await offlineTeacher(req.params.id);
        if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found" });
        Object.assign(teacher, { fullName: values.fullName, firstName: values.firstName, lastName: values.lastName, phone: values.phone, gender: values.gender, city: values.city, country: values.country });
        teacher.teacher.specialization = values.specialization;
        teacher.teacher.bio = values.bio;
        teacher.teacher.linkedIn = values.linkedIn;
        teacher.teacher.teachingExperience = values.teachingExperience;
        teacher.teacher.languages = values.languages.length ? values.languages : undefined;
        await teacher.save();
        return res.json({ success: true, message: "Teacher details saved" });
    } catch (e) {
        return serverError(res, e);
    }
};

// PATCH /api/offline/teachers/:id/status (admins)  { status: "active" | "suspended" }
export const set_offline_teacher_status = async (req, res) => {
    const { status } = req.body;
    if (!["active", "suspended"].includes(status)) return res.status(400).json({ success: false, message: "Status must be active or suspended" });
    try {
        const teacher = await offlineTeacher(req.params.id);
        if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found" });
        teacher.status = status;
        await teacher.save();
        if (status === "suspended") await revokeSessions({ user: teacher._id }, "suspended");
        notify(teacher.email, status === "suspended" ? "Your teacher account has been suspended" : "Your teacher account is active again", [
            `Hello ${teacher.fullName},`, "",
            status === "suspended" ? "Your Samaale Academy teacher account has been suspended. You cannot sign in until an administrator reactivates it." : "Your Samaale Academy teacher account has been reactivated. You can sign in again."
        ]);
        return res.json({ success: true, message: status === "suspended" ? "Teacher suspended and signed out" : "Teacher reactivated" });
    } catch (e) {
        return serverError(res, e);
    }
};

// ---------- offline students (learners of the self-paced courses) ----------

const STUDENT_FIELDS = "fullName email phone city country gender avatar status createdAt updatedAt student.interest student.studentId student.side";

// Who counts as an offline student: someone an admin created here, or anyone who studies, holds a plan or bought a self-paced course
const offlineStudentIds = async () => {
    const [made, learning, planned, bought] = await Promise.all([
        userTable.distinct("_id", { role: "student", "student.side": "offline" }),
        progressTable.distinct("user"),
        subscriptionTable.distinct("user", { status: "active" }),
        coursePurchaseTable.distinct("user", { status: "active" })
    ]);
    return [...new Set([...made, ...learning, ...planned, ...bought].map(String))];
};

const percentOf = (record) => Math.min(100, Math.round((record.completedLessons.length / Math.max(1, COURSE_LESSONS[record.course] || 1)) * 100));

// GET /api/offline/students?q&status — admins and offline teachers
export const list_offline_students = async (req, res) => {
    try {
        const filter = { role: "student", _id: { $in: await offlineStudentIds() } };
        if (["active", "suspended"].includes(req.query.status)) filter.status = req.query.status;
        const q = text(req.query.q, 60);
        if (q) {
            const re = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
            filter.$or = [{ fullName: re }, { email: re }, { phone: re }, { "student.studentId": re }];
        }
        const students = await userTable.find(filter, STUDENT_FIELDS).sort({ createdAt: -1 }).limit(300).lean();
        const ids = students.map((s) => s._id);
        const now = new Date();
        const [records, plans, purchases, certificates] = await Promise.all([
            progressTable.find({ user: { $in: ids } }).lean(),
            subscriptionTable.find({ user: { $in: ids }, status: "active", startsAt: { $lte: now }, expiresAt: { $gt: now } }, "user plan expiresAt").lean(),
            coursePurchaseTable.aggregate([{ $match: { user: { $in: ids }, status: "active" } }, { $group: { _id: "$user", n: { $sum: 1 } } }]),
            certificateTable.aggregate([{ $match: { user: { $in: ids }, course: { $not: /^online-/ } } }, { $group: { _id: "$user", n: { $sum: 1 } } }])
        ]);
        const by = (list, key = "user") => list.reduce((map, item) => ((map[String(item[key])] ??= []).push(item), map), {});
        const recordsBy = by(records), planBy = Object.fromEntries(plans.map((p) => [String(p.user), p]));
        const owned = Object.fromEntries(purchases.map((p) => [String(p._id), p.n])), done = Object.fromEntries(certificates.map((c) => [String(c._id), c.n]));
        const data = students.map((s) => {
            const mine = recordsBy[String(s._id)] || [];
            const plan = planBy[String(s._id)];
            const lastActive = mine.reduce((latest, r) => (!latest || r.updatedAt > latest ? r.updatedAt : latest), null);
            return {
                ...s,
                courses: { started: mine.length, finished: mine.filter((r) => percentOf(r) >= 100).length },
                plan: plan ? { id: plan.plan, name: planById(plan.plan)?.name || plan.plan, expiresAt: plan.expiresAt } : null,
                purchases: owned[String(s._id)] || 0, certificates: done[String(s._id)] || 0, lastActive
            };
        });
        return res.json({ success: true, data, courses: COURSE_IDS.map((id) => ({ id, name: COURSE_NAMES[id] })) });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/offline/students/:id — everything about one learner's self-paced studies
export const offline_student_profile = async (req, res) => {
    try {
        const student = isId(req.params.id) ? await userTable.findOne({ _id: req.params.id, role: "student" }, `${STUDENT_FIELDS} dateOfBirth address nationality`).lean() : null;
        if (!student || !(await offlineStudentIds()).includes(String(student._id))) return res.status(404).json({ success: false, message: "Student not found" });
        const [records, plans, purchases, certificates] = await Promise.all([
            progressTable.find({ user: student._id }).sort({ updatedAt: -1 }).lean(),
            subscriptionTable.find({ user: student._id, status: { $in: ["active", "pending", "rejected"] } }).sort({ createdAt: -1 }).limit(10).lean(),
            coursePurchaseTable.find({ user: student._id, status: { $in: ["active", "pending", "rejected"] } }).sort({ createdAt: -1 }).limit(20).lean(),
            certificateTable.find({ user: student._id, course: { $not: /^online-/ } }).sort({ issuedAt: -1 }).lean()
        ]);
        return res.json({
            success: true,
            data: {
                student,
                progress: records.map((r) => ({ course: r.course, name: COURSE_NAMES[r.course] || r.course, completed: r.completedLessons.length, total: COURSE_LESSONS[r.course] || 0, percent: percentOf(r), updatedAt: r.updatedAt })),
                plans: plans.map((p) => ({ _id: p._id, name: planById(p.plan)?.name || p.plan, status: p.status, amount: p.amount, startsAt: p.startsAt, expiresAt: p.expiresAt })),
                purchases: purchases.map((p) => ({ _id: p._id, course: p.course, name: COURSE_NAMES[p.course] || p.course, price: p.price, status: p.status, createdAt: p.createdAt })),
                certificates: certificates.map((c) => ({ _id: c._id, course: c.course, name: COURSE_NAMES[c.course] || c.course, code: c.code, issuedAt: c.issuedAt }))
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/offline/students (admins)  { fullName, email, phone?, gender?, country?, city?, interest? } — an account for a self-paced learner
export const create_offline_student = async (req, res) => {
    const fullName = text(req.body.fullName, 80);
    const email = text(req.body.email, 120).toLowerCase();
    const phone = text(req.body.phone, 20);
    const interest = text(req.body.interest, 40);
    if (fullName.split(/\s+/).length < 2) return res.status(400).json({ success: false, message: "Enter the student's full name (first and last name)" });
    const emailError = checkEmail(email, "student");
    if (emailError) return res.status(400).json({ success: false, message: emailError });
    if (phone && !PHONE_RE.test(phone)) return res.status(400).json({ success: false, message: "Enter a valid phone number" });
    if (req.body.gender && !GENDERS.includes(req.body.gender)) return res.status(400).json({ success: false, message: "Choose Male or Female" });
    if (interest && !COURSE_IDS.includes(interest)) return res.status(400).json({ success: false, message: "Choose one of the self-paced courses" });
    try {
        if (await userTable.exists({ email })) return res.status(409).json({ success: false, message: "An account with this email already exists" });
        const [firstName, ...rest] = fullName.split(/\s+/);
        const password = tempPassword();
        const student = await userTable.create({
            fullName, firstName, lastName: rest.join(" "), email, phone, gender: text(req.body.gender, 10), country: text(req.body.country, 60), city: text(req.body.city, 60),
            password: await bcrypt.hash(password, 10), role: "student", status: "active", emailVerified: true,
            student: { side: "offline", interest, studentId: await generateId("STU", "student.studentId") }
        });
        notify(email, "Your Samaale Academy account", [
            `Hello ${fullName},`, "", "An account has been created for you at Samaale Academy. You can learn our self-paced courses with it.", "",
            `Email: ${email}`, `Temporary password: ${password}`, "", "Please sign in and change your password under Settings → Security."
        ]);
        inform(student._id, { type: "account", title: "Welcome to Samaale Academy", body: "Your account is ready. Start with any self-paced course.", link: "/courses" });
        return res.status(201).json({ success: true, message: `Student account created; sign-in details were emailed to ${email}`, data: { _id: student._id } });
    } catch (error) {
        return serverError(res, error);
    }
};
