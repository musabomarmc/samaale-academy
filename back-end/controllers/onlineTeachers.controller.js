import crypto from "crypto";
import bcrypt from "bcrypt";
import onlineCourseTable from "../models/onlineCourse.model.js";
import applicationTable from "../models/application.model.js";
import attendanceTable from "../models/attendance.model.js";
import onlineLessonTable from "../models/onlineLesson.model.js";
import teacherPaymentTable, { PAYMENT_STATUSES, PAYOUT_METHODS } from "../models/teacherPayment.model.js";
import { financeAuditTable } from "../models/financeTransaction.model.js";
import userTable from "../models/auth.model.js";
import transporter from "../config/email.js";
import { revokeSessions } from "../utils/sessions.js";
import { checkEmail } from "../utils/signupValidation.js";
import { generateId, eraseAccount } from "./auth.controller.js";
import { inform } from "../utils/notify.js";
import { onlineSettings } from "../utils/onlineSettings.js";
import { enrollmentRows, attendanceCounts, rateOf, somaliDay } from "../utils/onlineEnrollments.js";
import { serverError } from "../utils/http.js";
import { readCoursePay, payFor } from "../utils/teacherPay.js";

const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: [...lines, "", "Samaale Academy"].join("\n") })
        .catch((error) => console.error("Could not send email:", error.message));
const text = (value, max = 2000) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const PHONE_RE = /^\+?[0-9\s-]{7,20}$/;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const TEACHER_FIELDS = "fullName firstName lastName email phone avatar status createdAt teacher.employeeId teacher.specialization teacher.bio teacher.salary teacher.coursePay teacher.payout teacher.program teacher.videoAccess";
const METHOD_NAMES = { evc: "EVC Plus", zaad: "Zaad", sahal: "Sahal", edahab: "eDahab", bank: "Bank transfer", cash: "Cash" };

export const currentMonth = () => somaliDay().slice(0, 7);
const monthName = (month) => new Date(`${month}-01T00:00:00Z`).toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const money = (n) => `$${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

const sendCsv = (res, filename, header, rows) => {
    const cell = (value) => {
        const s = String(value ?? "");
        return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
    };
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send(`﻿${[header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}`);
};

/**
 * Performance of every teacher in the given list, from the courses they teach:
 *   students    distinct enrolled students (approved, ongoing or completed)
 *   attendance  attendance rate across all their classes (present + late; excused not counted)
 *   sessions    classes marked
 *   completion  completed ÷ (completed + dropped) enrollments
 *   rating      average student rating of their courses (1–5)
 *   lessons     lessons published in their courses
 */
export const performanceOf = async (teacherIds) => {
    const courses = await onlineCourseTable.find({ teachers: { $in: teacherIds } }, "title slug schedule teachers availability published").lean();
    const ids = courses.map((c) => c._id);
    const [{ rows }, counts, sessions, ratings, lessons] = await Promise.all([
        enrollmentRows({ _id: { $in: ids } }),
        attendanceCounts({ course: { $in: ids } }),
        attendanceTable.aggregate([{ $match: { course: { $in: ids }, submittedAt: { $ne: null } } }, { $group: { _id: "$course", count: { $sum: 1 } } }]),
        applicationTable.aggregate([
            { $match: { course: { $in: ids }, "feedback.rating": { $gte: 1 } } },
            { $group: { _id: "$course", sum: { $sum: "$feedback.rating" }, count: { $sum: 1 } } }
        ]),
        onlineLessonTable.aggregate([{ $match: { course: { $in: ids }, visible: true } }, { $group: { _id: "$course", count: { $sum: 1 } } }])
    ]);
    const byCourse = (list) => Object.fromEntries(list.map((r) => [String(r._id), r]));
    const sessionMap = byCourse(sessions), ratingMap = byCourse(ratings), lessonMap = byCourse(lessons);

    const result = {};
    for (const id of teacherIds.map(String)) {
        const mine = courses.filter((c) => c.teachers.some((t) => String(t) === id));
        const mineIds = new Set(mine.map((c) => String(c._id)));
        const enrolled = rows.filter((r) => mineIds.has(String(r.course?._id)) && !r.groups.includes("applied") && r.status !== "pending");
        const totals = { present: 0, absent: 0, late: 0, excused: 0 };
        for (const [key, c] of Object.entries(counts)) {
            if (!mineIds.has(key.split(":")[0])) continue;
            for (const s of Object.keys(totals)) totals[s] += c[s] || 0;
        }
        const completed = enrolled.filter((r) => r.groups.includes("completed")).length;
        const dropped = enrolled.filter((r) => r.groups.includes("dropped")).length;
        const rating = mine.reduce((acc, c) => {
            const r = ratingMap[String(c._id)];
            return r ? { sum: acc.sum + r.sum, count: acc.count + r.count } : acc;
        }, { sum: 0, count: 0 });
        result[id] = {
            courses: mine.map((c) => ({ _id: c._id, title: c.title, slug: c.slug, schedule: c.schedule, availability: c.availability, published: c.published })),
            students: new Set(enrolled.filter((r) => !r.groups.includes("dropped")).map((r) => String(r.student._id))).size,
            attendance: rateOf(totals),
            sessions: mine.reduce((n, c) => n + (sessionMap[String(c._id)]?.count || 0), 0),
            completion: completed + dropped ? Math.round((completed / (completed + dropped)) * 100) : null,
            rating: rating.count ? { average: Math.round((rating.sum / rating.count) * 10) / 10, count: rating.count } : null,
            lessons: mine.reduce((n, c) => n + (lessonMap[String(c._id)]?.count || 0), 0)
        };
    }
    return result;
};

// The courses in a request: plain ids (paid by the monthly salary unless already set) or { course, type, amount }
const courseTerms = (list) => (Array.isArray(list) ? list : []).map((c) => (typeof c === "string" ? { course: c, type: "salary" } : c));

// One teacher per course: the courses in `ids` that another teacher already teaches (or that were deleted) → the
// message to show, or null when all are free. Courses this teacher already teaches are kept as they are.
const takenCourses = async (ids, teacherId) => {
    if (!ids.length) return null;
    const busy = await onlineCourseTable.find({ _id: { $in: ids }, teachers: { $ne: teacherId }, $or: [{ "deleted.at": { $ne: null } }, { "teachers.0": { $exists: true } }] }, "title teachers deleted")
        .populate("teachers", "fullName").lean();
    if (!busy.length) return null;
    const gone = busy.filter((c) => c.deleted?.at);
    if (gone.length) return `${gone.map((c) => c.title).join(", ")} was deleted`;
    const lines = busy.map((c) => `${c.title} (taught by ${c.teachers.filter((t) => String(t._id) !== String(teacherId)).map((t) => t.fullName).join(", ") || "another teacher"})`);
    return `A course has one teacher. Already taken: ${lines.join("; ")}. To change a course's teacher, open it in Online → Courses and choose the new teacher.`;
};

// Online teachers only: offline teachers are managed in Offline → Offline teachers
const loadTeacher = (id) => (isId(id) ? userTable.findOne({ _id: id, role: "teacher", "teacher.program": { $ne: "offline" } }) : null);

// ---------- teachers (admins) ----------

// GET /api/online/teachers?q&status
export const list_teachers = async (req, res) => {
    try {
        // Online teachers only: offline teachers have their own block (Offline → Teachers)
        const filter = { role: "teacher", status: { $in: ["active", "suspended"] }, "teacher.program": { $ne: "offline" } };
        if (["active", "suspended"].includes(req.query.status)) filter.status = req.query.status;
        const q = text(req.query.q, 60);
        if (q) {
            const re = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
            filter.$or = [{ fullName: re }, { email: re }, { "teacher.specialization": re }, { "teacher.employeeId": re }];
        }
        const teachers = await userTable.find(filter, TEACHER_FIELDS).sort({ fullName: 1 }).lean();
        const ids = teachers.map((t) => t._id);
        const [performance, payments, pendingApplicants, pay] = await Promise.all([
            performanceOf(ids),
            teacherPaymentTable.find({ teacher: { $in: ids }, month: currentMonth() }).lean(),
            userTable.countDocuments({ role: "teacher", status: "pending" }),
            payFor(teachers, currentMonth())
        ]);
        const paid = Object.fromEntries(payments.map((p) => [String(p.teacher), p]));
        return res.json({
            success: true,
            data: teachers.map((t) => ({ ...t, performance: performance[String(t._id)], payment: paid[String(t._id)] || null, pay: pay[String(t._id)] })),
            month: currentMonth(),
            pendingApplicants
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/teachers  { fullName, email, phone, specialization, salary, courses: [{ course, type, amount }] } — creates an active teacher account
// (courses may also be plain ids: those courses are covered by the monthly salary)
export const create_teacher = async (req, res) => {
    const fullName = text(req.body.fullName, 80);
    const email = text(req.body.email, 120).toLowerCase();
    const phone = text(req.body.phone, 20);
    const salary = Number(req.body.salary || 0);
    if (fullName.split(/\s+/).length < 2) return res.status(400).json({ success: false, message: "Enter the teacher's full name (first and last name)" });
    const emailError = checkEmail(email, "teacher");
    if (emailError) return res.status(400).json({ success: false, message: emailError });
    if (phone && !PHONE_RE.test(phone)) return res.status(400).json({ success: false, message: "Enter a valid phone number" });
    if (!(salary >= 0) || salary > 100000) return res.status(400).json({ success: false, message: "Enter a monthly salary between $0 and $100,000" });
    const { terms, error } = readCoursePay(courseTerms(req.body.courses));
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        if (await userTable.exists({ email })) return res.status(409).json({ success: false, message: "An account with this email already exists" });
        const taken = await takenCourses(terms.map((p) => p.course), null);
        if (taken) return res.status(409).json({ success: false, message: taken });
        const [firstName, ...rest] = fullName.split(/\s+/);
        // A readable temporary password the teacher changes after signing in
        const password = `Sa-${crypto.randomBytes(6).toString("base64url")}${crypto.randomInt(10, 100)}`;
        const teacher = await userTable.create({
            fullName, firstName, lastName: rest.join(" "), email, phone,
            password: await bcrypt.hash(password, 10),
            role: "teacher", status: "active", emailVerified: true,
            teacher: {
                employeeId: await generateId("EMP", "teacher.employeeId"),
                specialization: text(req.body.specialization, 120),
                program: "online",
                salary,
                coursePay: terms
            },
            review: { reviewedBy: req.account._id, reviewedAt: new Date(), note: "Added by an administrator" }
        });
        const courseIds = terms.map((p) => p.course);
        if (courseIds.length) await onlineCourseTable.updateMany({ _id: { $in: courseIds } }, { $addToSet: { teachers: teacher._id } });
        const courses = await onlineCourseTable.find({ _id: { $in: courseIds } }, "title").lean();
        notify(email, "Your Samaale Academy teacher account", [
            `Hello ${fullName},`,
            "",
            "An administrator has created a teacher account for you at Samaale Academy.",
            "",
            `Email: ${email}`,
            `Temporary password: ${password}`,
            "",
            "Please sign in and change your password under Settings → Security.",
            ...(courses.length ? ["", "You have been assigned to:", ...courses.map((c) => `  • ${c.title}`)] : [])
        ]);
        inform(teacher._id, { type: "account", title: "Welcome to Samaale Academy", body: courses.length ? `You teach: ${courses.map((c) => c.title).join(", ")}.` : "Your teacher account is ready.", link: "/online/dashboard" });
        return res.status(201).json({ success: true, message: `Teacher account created; sign-in details were emailed to ${email}`, data: { _id: teacher._id } });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/teachers/:id — profile, courses, weekly schedule, performance, feedback and payments
export const teacher_profile = async (req, res) => {
    try {
        const teacher = await (isId(req.params.id) ? userTable.findOne({ _id: req.params.id, role: "teacher", "teacher.program": { $ne: "offline" } }, TEACHER_FIELDS).lean() : null);
        if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found" });
        const [performance, pay] = await Promise.all([
            performanceOf([teacher._id]).then((r) => r[String(teacher._id)]),
            payFor([teacher], currentMonth()).then((r) => r[String(teacher._id)])
        ]);
        const courseIds = performance.courses.map((c) => c._id);
        const [feedback, payments, allCourses] = await Promise.all([
            applicationTable.find({ course: { $in: courseIds }, "feedback.rating": { $gte: 1 } }, "feedback course student")
                .sort({ "feedback.at": -1 }).limit(20).populate("course", "title").populate("student", "fullName avatar").lean(),
            teacherPaymentTable.find({ teacher: teacher._id }).sort({ month: -1 }).limit(24).populate("recordedBy", "fullName").lean(),
            onlineCourseTable.find({ "deleted.at": null }, "title availability published price").sort({ title: 1 }).lean()
        ]);
        return res.json({
            success: true,
            data: {
                teacher, performance, allCourses, pay, month: currentMonth(),
                feedback: feedback.map((f) => ({ _id: f._id, rating: f.feedback.rating, comment: f.feedback.comment, at: f.feedback.at, course: f.course?.title, student: f.student })),
                payments
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/online/teachers/:id  { fullName, phone, specialization, bio, salary, payout: { method, number } }
export const update_teacher = async (req, res) => {
    const fullName = text(req.body.fullName, 80);
    const phone = text(req.body.phone, 20);
    const salary = Number(req.body.salary || 0);
    const method = text(req.body.payout?.method, 20);
    if (fullName.split(/\s+/).length < 2) return res.status(400).json({ success: false, message: "Enter the teacher's full name (first and last name)" });
    if (phone && !PHONE_RE.test(phone)) return res.status(400).json({ success: false, message: "Enter a valid phone number" });
    if (!(salary >= 0) || salary > 100000) return res.status(400).json({ success: false, message: "Enter a monthly salary between $0 and $100,000" });
    if (method && !PAYOUT_METHODS.includes(method)) return res.status(400).json({ success: false, message: "Choose how the teacher is paid" });
    try {
        const teacher = await loadTeacher(req.params.id);
        if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found" });
        const [firstName, ...rest] = fullName.split(/\s+/);
        Object.assign(teacher, { fullName, firstName, lastName: rest.join(" "), phone });
        teacher.teacher ??= {};
        teacher.teacher.specialization = text(req.body.specialization, 120);
        teacher.teacher.bio = text(req.body.bio, 1500);
        teacher.teacher.salary = salary;
        teacher.teacher.payout = { method, number: text(req.body.payout?.number, 40) };
        await teacher.save();
        return res.json({ success: true, message: "Teacher details saved" });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/online/teachers/:id/courses  { courses: [{ course, type, amount }] } — the online courses this teacher teaches and
// how each one pays (utils/teacherPay.js). A plain id keeps that course's current pay (or the monthly salary for a new one).
export const assign_courses = async (req, res) => {
    const { terms, error } = readCoursePay(courseTerms(req.body.courses));
    if (error) return res.status(400).json({ success: false, message: error });
    const ids = terms.map((p) => p.course);
    try {
        const teacher = await loadTeacher(req.params.id);
        if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found" });
        const current = teacher.teacher?.coursePay || [];
        const plain = new Set((Array.isArray(req.body.courses) ? req.body.courses : []).filter((c) => typeof c === "string").map(String));
        teacher.teacher ??= {};
        teacher.teacher.coursePay = terms.map((p) => {
            const kept = plain.has(p.course) && current.find((c) => String(c.course) === p.course);
            return kept ? { course: kept.course, type: kept.type, amount: kept.amount } : p;
        });
        if (teacher.status !== "active" && ids.length) return res.status(400).json({ success: false, message: "Reactivate the teacher before assigning courses" });
        const taken = await takenCourses(ids, teacher._id);
        if (taken) return res.status(409).json({ success: false, message: taken });
        const before = await onlineCourseTable.find({ teachers: teacher._id }, "_id").lean();
        await onlineCourseTable.updateMany({ teachers: teacher._id, _id: { $nin: ids } }, { $pull: { teachers: teacher._id } });
        await onlineCourseTable.updateMany({ _id: { $in: ids } }, { $addToSet: { teachers: teacher._id } });
        await teacher.save();

        const added = await onlineCourseTable.find({ _id: { $in: ids.filter((id) => !before.some((b) => String(b._id) === id)) } }, "title").lean();
        if (added.length) {
            inform(teacher._id, { type: "course", title: `Assigned to ${added.map((c) => c.title).join(", ")}`, body: "You can now mark attendance and add lessons.", link: "/online/lessons" });
            if (onlineSettings().notifications.emailTeachers) notify(teacher.email, "You have been assigned to a course", [
                `Hello ${teacher.fullName},`, "", "You have been assigned to teach:", ...added.map((c) => `  • ${c.title}`), "",
                "You can now mark attendance, add lessons and see your students under Online."
            ]);
        }
        return res.json({ success: true, message: `${teacher.fullName} now teaches ${ids.length} course${ids.length === 1 ? "" : "s"}` });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/online/teachers/:id/status  { status: "active" | "suspended", note }
export const set_teacher_status = async (req, res) => {
    const { status } = req.body;
    if (!["active", "suspended"].includes(status)) return res.status(400).json({ success: false, message: "Status must be active or suspended" });
    try {
        const teacher = await loadTeacher(req.params.id);
        if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found" });
        teacher.status = status;
        await teacher.save();
        if (status === "suspended") await revokeSessions({ user: teacher._id }, "suspended");
        const note = text(req.body.note, 500);
        if (status === "active") inform(teacher._id, { type: "account", title: "Your teacher account is active again", body: note });
        notify(teacher.email, status === "suspended" ? "Your teacher account has been suspended" : "Your teacher account is active again", [
            `Hello ${teacher.fullName},`, "",
            status === "suspended" ? "Your Samaale Academy teacher account has been suspended. You cannot sign in until an administrator reactivates it." : "Your Samaale Academy teacher account has been reactivated. You can sign in again.",
            ...(note ? ["", `Note: ${note}`] : [])
        ]);
        return res.json({ success: true, message: status === "suspended" ? "Teacher suspended and signed out" : "Teacher reactivated" });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/teachers/:id/remove  { note } — takes the teacher off every online course (the account stays)
export const remove_teacher = async (req, res) => {
    try {
        const teacher = await loadTeacher(req.params.id);
        if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found" });
        const result = await onlineCourseTable.updateMany({ teachers: teacher._id }, { $pull: { teachers: teacher._id } });
        teacher.teacher ??= {};
        teacher.teacher.salary = 0;
        teacher.teacher.coursePay = [];
        await teacher.save();
        const note = text(req.body.note, 500);
        inform(teacher._id, { type: "course", title: "Removed from the Online program", body: note });
        notify(teacher.email, "You have been removed from the Online program", [
            `Hello ${teacher.fullName},`, "", "You are no longer assigned to any online course at Samaale Academy.", ...(note ? ["", `Note: ${note}`] : [])
        ]);
        return res.json({ success: true, message: `Removed from ${result.modifiedCount} course${result.modifiedCount === 1 ? "" : "s"}; monthly salary set to $0` });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/online/teachers/:id — deletes the teacher's account (auth.controller.js → eraseAccount): they leave every
// course and can no longer sign in. Paid salaries stay in the books (shown as "Deleted user"); unpaid salary records go.
export const delete_teacher = async (req, res) => {
    try {
        const teacher = await loadTeacher(req.params.id);
        if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found" });
        const unpaid = await teacherPaymentTable.find({ teacher: teacher._id, status: { $ne: "paid" } }).lean();
        if (unpaid.length) {
            await financeAuditTable.insertMany(unpaid.map((record) => ({ transaction: record._id, action: "deleted", actor: req.account._id, before: record })));
            await teacherPaymentTable.deleteMany({ _id: { $in: unpaid.map((r) => r._id) } });
        }
        const name = teacher.fullName;
        await eraseAccount(teacher);
        return res.json({ success: true, message: `${name} has been deleted` });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/teachers/:id/message  { subject, message }
export const message_teacher = async (req, res) => {
    const subject = text(req.body.subject, 120);
    const message = text(req.body.message, 3000);
    if (!subject || message.length < 2) return res.status(400).json({ success: false, message: "Write a subject and a message" });
    try {
        const teacher = await loadTeacher(req.params.id);
        if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found" });
        notify(teacher.email, subject, [`Hello ${teacher.fullName},`, "", message, "", `— ${req.account.fullName}, Samaale Academy`]);
        inform(teacher._id, { type: "message", title: subject, body: `${message.slice(0, 400)} — ${req.account.fullName}` });
        return res.json({ success: true, message: `Message sent to ${teacher.email}` });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- teacher salaries ----------

// Teachers on the payroll for a month: everyone with pay due or an online course, plus anyone already recorded.
// expected = what they earn that month (salary + fixed courses + share of course fees); amount = the recorded amount, else expected
const payroll = async (month) => {
    const [teachers, assigned, records] = await Promise.all([
        userTable.find({ role: "teacher", status: { $in: ["active", "suspended"] }, "teacher.program": { $ne: "offline" } }, TEACHER_FIELDS).sort({ fullName: 1 }).lean(),
        onlineCourseTable.distinct("teachers"),
        teacherPaymentTable.find({ month }).populate("recordedBy", "fullName").lean()
    ]);
    const recordOf = Object.fromEntries(records.map((r) => [String(r.teacher), r]));
    const onCourse = new Set(assigned.map(String));
    const pay = await payFor(teachers, month);
    return teachers
        .filter((t) => (pay[String(t._id)].total > 0 && t.status === "active") || onCourse.has(String(t._id)) || recordOf[String(t._id)])
        .map((t) => {
            const payment = recordOf[String(t._id)] || null;
            const breakdown = pay[String(t._id)];
            return { teacher: t, salary: t.teacher?.salary || 0, expected: breakdown.total, breakdown, payment, status: payment?.status || "unpaid", amount: payment?.amount ?? breakdown.total };
        });
};

const summarise = (rows) => {
    const sum = (filter) => rows.filter(filter).reduce((n, r) => n + Number(r.amount || 0), 0);
    return {
        teachers: rows.length,
        total: sum(() => true),
        paid: sum((r) => r.status === "paid"),
        outstanding: sum((r) => r.status !== "paid"),
        delayed: rows.filter((r) => r.status === "delayed").length,
        waiting: rows.filter((r) => r.status !== "paid" && r.amount > 0).length
    };
};

// Outstanding salaries this month (for the dashboard)
export const pendingSalaries = async () => {
    const rows = await payroll(currentMonth());
    const s = summarise(rows);
    return { count: s.waiting, amount: s.outstanding, month: currentMonth() };
};

// GET /api/online/teacher-payments?month=YYYY-MM
export const list_teacher_payments = async (req, res) => {
    const month = MONTH_RE.test(req.query.month || "") ? req.query.month : currentMonth();
    try {
        const rows = await payroll(month);
        // Paid totals for the six months up to the chosen one
        const [y, m] = month.split("-").map(Number);
        const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(y, m - 1 - (5 - i), 1)).toISOString().slice(0, 7));
        const history = await teacherPaymentTable.aggregate([
            { $match: { month: { $in: months } } },
            { $group: { _id: { month: "$month", status: "$status" }, total: { $sum: "$amount" } } }
        ]);
        const trend = months.map((mm) => ({
            month: mm,
            paid: history.filter((h) => h._id.month === mm && h._id.status === "paid").reduce((n, h) => n + h.total, 0),
            outstanding: history.filter((h) => h._id.month === mm && h._id.status !== "paid").reduce((n, h) => n + h.total, 0)
        }));
        return res.json({ success: true, data: rows, summary: summarise(rows), trend, month, currentMonth: currentMonth(), methods: PAYOUT_METHODS });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/online/teacher-payments  { teacher, month, amount, status, method, reference, paidAt, note }
export const save_teacher_payment = async (req, res) => {
    const { teacher: teacherId, month, status } = req.body;
    const amount = Number(req.body.amount);
    const method = text(req.body.method, 20);
    const reference = text(req.body.reference, 80);
    if (!isId(teacherId) || !MONTH_RE.test(month || "")) return res.status(400).json({ success: false, message: "Choose a teacher and a month" });
    if (!PAYMENT_STATUSES.includes(status)) return res.status(400).json({ success: false, message: "Choose Paid, Pending or Delayed" });
    if (!(amount >= 0) || amount > 100000) return res.status(400).json({ success: false, message: "Enter an amount between $0 and $100,000" });
    if (method && !PAYOUT_METHODS.includes(method)) return res.status(400).json({ success: false, message: "Choose a payment method" });
    if (status === "paid" && !method) return res.status(400).json({ success: false, message: "Choose how the salary was paid" });
    const paidAt = status === "paid" ? (req.body.paidAt ? new Date(req.body.paidAt) : new Date()) : null;
    if (paidAt && (isNaN(paidAt) || paidAt > new Date(Date.now() + 86400000))) return res.status(400).json({ success: false, message: "Check the payment date" });
    try {
        const teacher = await loadTeacher(teacherId);
        if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found" });
        const before = await teacherPaymentTable.findOne({ teacher: teacher._id, month }).lean();
        // A salary already paid is in the books: changing its amount or taking back "paid" needs a reason (kept in the audit trail)
        const reason = text(req.body.reason, 300);
        const roundedAmount = Math.round(amount * 100) / 100;
        if (before?.status === "paid" && (status !== "paid" || Math.round(before.amount * 100) !== Math.round(roundedAmount * 100)) && reason.length < 3) {
            return res.status(400).json({ success: false, needsReason: true, message: "This salary is already paid. Write why its amount or status is being changed." });
        }
        // the month's breakdown is kept as it was when the salary was paid
        const breakdown = before?.status === "paid" && before.breakdown ? before.breakdown : (await payFor([teacher.toObject()], month))[String(teacher._id)];
        const record = await teacherPaymentTable.findOneAndUpdate(
            { teacher: teacher._id, month },
            { amount: roundedAmount, breakdown, status, method: status === "paid" ? method : method || "", reference, paidAt, note: text(req.body.note, 500), recordedBy: req.account._id },
            { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
        );
        await financeAuditTable.create({ transaction: record._id, action: before ? "updated" : "created", actor: req.account._id, before, after: record.toObject(), reason: reason || undefined });
        const label = monthName(month);
        const emailTeachers = onlineSettings().notifications.emailTeachers;
        if (status === "paid" && before?.status !== "paid") {
            inform(teacher._id, { type: "salary", title: `Salary paid: ${label}`, body: `${money(amount)} via ${METHOD_NAMES[method]}${reference ? ` · ${reference}` : ""}`, link: "/online/my-payments" });
            if (emailTeachers) notify(teacher.email, `Salary paid: ${label}`, [
                `Hello ${teacher.fullName},`, "",
                `Your salary for ${label} has been paid.`, "",
                `Amount: ${money(amount)}`,
                `Method: ${METHOD_NAMES[method]}`,
                ...(reference ? [`Reference: ${reference}`] : []),
                `Date: ${paidAt.toISOString().slice(0, 10)}`, "",
                "You can see all your payments under Online → My payments."
            ]);
        } else if (status === "delayed" && before?.status !== "delayed") {
            inform(teacher._id, { type: "salary", title: `Salary delayed: ${label}`, body: record.note || "", link: "/online/my-payments" });
            if (emailTeachers) notify(teacher.email, `Salary update: ${label}`, [
                `Hello ${teacher.fullName},`, "",
                `Your salary for ${label} (${money(amount)}) is delayed. We apologise for the inconvenience.`,
                ...(record.note ? ["", `Note: ${record.note}`] : [])
            ]);
        }
        return res.json({ success: true, message: status === "paid" ? `Payment recorded; ${teacher.fullName} has been emailed a confirmation` : `Marked as ${status}`, data: record });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/teacher-payments/generate  { month } — a pending record for every teacher on the payroll who has none
export const generate_payroll = async (req, res) => {
    const month = MONTH_RE.test(req.body.month || "") ? req.body.month : currentMonth();
    try {
        const rows = (await payroll(month)).filter((r) => !r.payment && r.expected > 0 && r.teacher.status === "active");
        if (rows.length) {
            const inserted = await teacherPaymentTable.insertMany(rows.map((r) => ({ teacher: r.teacher._id, month, amount: r.expected, breakdown: r.breakdown, status: "pending", recordedBy: req.account._id })), { ordered: false })
                .catch((error) => { if (error.code !== 11000) throw error; });
            if (inserted?.length) await financeAuditTable.insertMany(inserted.map((record) => ({ transaction: record._id, action: "created", actor: req.account._id, after: record.toObject() })));
        }
        return res.json({ success: true, message: rows.length ? `${rows.length} pending salar${rows.length === 1 ? "y" : "ies"} added for ${monthName(month)}` : `Every teacher already has a record for ${monthName(month)}` });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/online/teacher-payments/:id  { reason } — a reason is needed for a salary already paid (it is in the books)
export const delete_teacher_payment = async (req, res) => {
    try {
        const record = isId(req.params.id) ? await teacherPaymentTable.findById(req.params.id) : null;
        if (!record) return res.status(404).json({ success: false, message: "Payment record not found" });
        const reason = text(req.body?.reason, 300);
        if (record.status === "paid" && reason.length < 3) return res.status(400).json({ success: false, needsReason: true, message: "This salary is already paid. Write why the record is being deleted." });
        await financeAuditTable.create({ transaction: record._id, action: "deleted", actor: req.account._id, before: record.toObject(), reason: reason || undefined });
        await record.deleteOne();
        return res.json({ success: true, message: "Payment record deleted" });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/teacher-payments/export.csv?month
export const export_teacher_payments = async (req, res) => {
    const month = MONTH_RE.test(req.query.month || "") ? req.query.month : currentMonth();
    try {
        const rows = await payroll(month);
        return sendCsv(res, `teacher-payments-${month}.csv`,
            ["Teacher", "Employee ID", "Email", "Month", "Monthly salary (USD)", "Earned from courses (USD)", "Expected (USD)", "Amount (USD)", "Status", "Method", "Reference", "Paid on", "Note"],
            rows.map((r) => [r.teacher.fullName, r.teacher.teacher?.employeeId, r.teacher.email, month, r.salary, Math.round((r.expected - r.salary) * 100) / 100, r.expected, r.amount, r.status,
                METHOD_NAMES[r.payment?.method] || "", r.payment?.reference, r.payment?.paidAt ? new Date(r.payment.paidAt).toISOString().slice(0, 10) : "", r.payment?.note]));
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/my-payments (teachers)
export const my_payments = async (req, res) => {
    try {
        const me = await userTable.findById(req.account._id, "fullName teacher.salary teacher.coursePay teacher.payout teacher.employeeId").lean();
        const pay = (await payFor([me], currentMonth()))[String(me._id)];
        const records = await teacherPaymentTable.find({ teacher: req.account._id }).sort({ month: -1 }).limit(36).lean();
        const year = currentMonth().slice(0, 4);
        return res.json({
            success: true,
            data: {
                salary: me.teacher?.salary || 0,
                pay, month: currentMonth(),
                payout: me.teacher?.payout || null,
                employeeId: me.teacher?.employeeId,
                records,
                totals: {
                    paidThisYear: records.filter((r) => r.status === "paid" && r.month.startsWith(year)).reduce((n, r) => n + r.amount, 0),
                    outstanding: records.filter((r) => r.status !== "paid").reduce((n, r) => n + r.amount, 0),
                    paidAllTime: records.filter((r) => r.status === "paid").reduce((n, r) => n + r.amount, 0)
                }
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};
