import crypto from "crypto";
import onlineCourseTable from "../models/onlineCourse.model.js";
import applicationTable from "../models/application.model.js";
import attendanceTable, { ATTENDANCE_STATUSES } from "../models/attendance.model.js";
import subscriptionTable from "../models/subscription.model.js";
import progressTable from "../models/progress.model.js";
import userTable from "../models/auth.model.js";
import transporter from "../config/email.js";
import { revokeSessions } from "../utils/sessions.js";
import { planById, COURSE_LESSONS, COURSE_NAMES } from "../config/plans.js";
import { inform, informAdmins } from "../utils/notify.js";
import { onlineSettings } from "../utils/onlineSettings.js";
import { courseScope, enrollmentRows, attendanceCounts, rateOf, somaliDay, DAY } from "../utils/onlineEnrollments.js";
import { feeFor, shapeFee } from "./onlineFees.controller.js";
import { serverError } from "../utils/http.js";

const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: [...lines, "", "Samaale Academy"].join("\n") })
        .catch((error) => console.error("Could not send email:", error.message));
const text = (value, max = 2000) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const PHONE_RE = /^\+?[0-9\s-]{7,20}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const GROUPS = ["applied", "approved", "ongoing", "active", "completed", "dropped"];
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// CSV that opens cleanly in Excel (BOM for Somali names; formulas neutralised)
const sendCsv = (res, filename, header, rows) => {
    const cell = (value) => {
        const s = String(value ?? "");
        return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
    };
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send(`﻿${[header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}`);
};

// Enrollments the signed-in staff member may see, filtered by group, course and search
const filteredRows = async (req) => {
    const { rows } = await enrollmentRows(courseScope(req.account), isId(req.query.course) ? { course: req.query.course } : {});
    const q = text(req.query.q, 60).toLowerCase();
    const searched = q ? rows.filter((r) => [r.student.fullName, r.student.email, r.code].some((v) => String(v || "").toLowerCase().includes(q))) : rows;
    const counts = Object.fromEntries(GROUPS.map((g) => [g, searched.filter((r) => r.groups.includes(g)).length]));
    const group = GROUPS.includes(req.query.group) ? req.query.group : null;
    return { rows: group ? searched.filter((r) => r.groups.includes(group)) : searched, counts, total: searched.length };
};

// The enrollment rows of one student that this staff member may see (empty = not their student)
const visibleEnrollments = async (req, studentId) => (await enrollmentRows(courseScope(req.account), { student: studentId })).rows;

// ---------- students ----------

// GET /api/online/students?group&course&q
export const list_students = async (req, res) => {
    try {
        const { rows, counts, total } = await filteredRows(req);
        return res.json({ success: true, data: rows, counts, total });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/students/export.csv
export const export_students = async (req, res) => {
    try {
        const { rows } = await filteredRows(req);
        return sendCsv(res, `online-students-${somaliDay()}.csv`,
            ["Student", "Email", "Phone", "Course", "Groups", "Attendance %", "Present", "Late", "Absent", "Excused", "Application ID", "Account"],
            rows.map((r) => [r.student.fullName, r.student.email, r.phone || r.student.phone, r.course?.title, r.groups.join(" + "),
                r.attendance.rate ?? "", r.attendance.present, r.attendance.late, r.attendance.absent, r.attendance.excused, r.code, r.student.status]));
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/students/:id — profile: details, courses, attendance, payments, progress
export const student_profile = async (req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: "Student not found" });
    try {
        const student = await userTable.findOne({ _id: req.params.id, role: "student" }, "fullName firstName lastName email phone country avatar status createdAt student.interest").lean();
        if (!student) return res.status(404).json({ success: false, message: "Student not found" });
        const enrollments = await visibleEnrollments(req, student._id);
        const isAdmin = req.account.role === "admin";
        if (!isAdmin && !enrollments.length) return res.status(404).json({ success: false, message: "Student not found" });

        const courseIds = enrollments.map((e) => e.course._id);
        const [sessions, payments, progress] = await Promise.all([
            attendanceTable.find({ course: { $in: courseIds }, "records.student": student._id }).sort({ date: -1 }).limit(120).populate("course", "title").lean(),
            isAdmin ? subscriptionTable.find({ user: student._id, plan: { $ne: "trial" }, status: { $in: ["active", "pending", "rejected"] } }).sort({ createdAt: -1 }).limit(20).lean() : [],
            progressTable.find({ user: student._id }).lean()
        ]);
        return res.json({
            success: true,
            data: {
                student,
                enrollments: enrollments.map((e) => ({ _id: e._id, code: e.code, status: e.status, groups: e.groups, attendance: e.attendance, course: { _id: e.course._id, title: e.course.title, slug: e.course.slug, schedule: e.course.schedule }, createdAt: e.createdAt, change: e.change, fee: shapeFee(e.fee) })),
                attendance: sessions.map((s) => {
                    const record = s.records.find((r) => String(r.student) === String(student._id));
                    return { _id: s._id, date: s.date, course: s.course?.title, topic: s.topic, status: record.status, note: record.note };
                }),
                payments: payments.map((p) => ({ _id: p._id, plan: planById(p.plan)?.name || p.plan, amount: p.amount, status: p.status, method: p.payment?.method, at: p.review?.reviewedAt || p.createdAt })),
                progress: progress.map((p) => ({ course: COURSE_NAMES[p.course] || p.course, completed: p.completedLessons.length, total: COURSE_LESSONS[p.course] || null, updatedAt: p.updatedAt })),
                canManage: isAdmin
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/online/students/:id  { fullName, phone, country } (admins)
export const update_student = async (req, res) => {
    const fullName = text(req.body.fullName, 100);
    const phone = text(req.body.phone, 30);
    const country = text(req.body.country, 60);
    if (fullName.length < 3) return res.status(400).json({ success: false, message: "Full name is required" });
    if (phone && !PHONE_RE.test(phone)) return res.status(400).json({ success: false, message: "Phone number is not valid" });
    try {
        const [firstName, ...rest] = fullName.split(/\s+/);
        const student = await userTable.findOneAndUpdate({ _id: req.params.id, role: "student" }, { fullName, firstName, lastName: rest.join(" "), phone: phone || undefined, country: country || undefined }, { returnDocument: "after" });
        if (!student) return res.status(404).json({ success: false, message: "Student not found" });
        return res.json({ success: true, message: "Student details saved" });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/online/students/:id/status  { status: "active" | "suspended" } (admins)
export const set_student_status = async (req, res) => {
    const { status } = req.body;
    if (!["active", "suspended"].includes(status)) return res.status(400).json({ success: false, message: "Status must be active or suspended" });
    try {
        const student = await userTable.findOneAndUpdate({ _id: req.params.id, role: "student" }, { status }, { returnDocument: "after" });
        if (!student) return res.status(404).json({ success: false, message: "Student not found" });
        if (status === "suspended") await revokeSessions({ user: student._id }, "suspended");
        return res.json({ success: true, message: status === "suspended" ? "Student suspended and signed out" : "Student reactivated" });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/students/:id/message  { subject, message } — emails the student
export const message_student = async (req, res) => {
    const subject = text(req.body.subject, 120);
    const message = text(req.body.message, 3000);
    if (!subject || message.length < 2) return res.status(400).json({ success: false, message: "Write a subject and a message" });
    try {
        const student = await userTable.findOne({ _id: req.params.id, role: "student" }, "email fullName");
        if (!student) return res.status(404).json({ success: false, message: "Student not found" });
        if (req.account.role !== "admin" && !(await visibleEnrollments(req, student._id)).length) return res.status(404).json({ success: false, message: "Student not found" });
        notify(student.email, subject, [`Hello ${student.fullName},`, "", message, "", `— ${req.account.fullName}, Samaale Academy`]);
        inform(student._id, { type: "message", title: subject, body: `${message.slice(0, 400)} — ${req.account.fullName}` });
        return res.json({ success: true, message: `Message sent to ${student.email}` });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- enrollments ----------

const loadEnrollment = async (req, statuses) => {
    if (!isId(req.params.id)) return null;
    const enrollment = await applicationTable.findOne({ _id: req.params.id, status: { $in: statuses } }).populate("course", "title teachers capacity").populate("student", "email fullName");
    if (!enrollment) return null;
    if (req.account.role !== "admin" && !enrollment.course.teachers.some((t) => String(t) === String(req.account._id))) return null;
    return enrollment;
};

// POST /api/online/enrollments/:id/remove  { note } (admins)
export const remove_enrollment = async (req, res) => {
    try {
        const enrollment = await loadEnrollment(req, ["approved", "completed"]);
        if (!enrollment) return res.status(404).json({ success: false, message: "Enrollment not found" });
        enrollment.status = "dropped";
        enrollment.change = { by: req.account._id, at: new Date(), note: text(req.body.note, 300) || "Removed from the course" };
        await enrollment.save();
        inform(enrollment.student._id, { type: "course", title: `Removed from ${enrollment.course.title}`, body: text(req.body.note, 300), link: "/online/my-applications" });
        if (onlineSettings().notifications.emailStudents) notify(enrollment.student.email, `About your place in ${enrollment.course.title}`, [
            `Hello ${enrollment.student.fullName},`, "", `You have been removed from ${enrollment.course.title}.`,
            ...(req.body.note ? ["", `Reason: ${text(req.body.note, 300)}`] : []), "", "Contact us if you have questions."
        ]);
        return res.json({ success: true, message: `Removed from ${enrollment.course.title}` });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/enrollments/:id/move  { courseId } (admins) — moves the student to another course
export const move_enrollment = async (req, res) => {
    try {
        const enrollment = await loadEnrollment(req, ["approved"]);
        if (!enrollment) return res.status(404).json({ success: false, message: "Enrollment not found" });
        if (!isId(req.body.courseId) || String(req.body.courseId) === String(enrollment.course._id)) return res.status(400).json({ success: false, message: "Choose a different course" });
        const target = await onlineCourseTable.findById(req.body.courseId, "title capacity price");
        if (!target) return res.status(404).json({ success: false, message: "Course not found" });
        if (target.capacity && await applicationTable.countDocuments({ course: target._id, status: "approved" }) >= target.capacity) return res.status(400).json({ success: false, message: `${target.title} is full` });
        if (await applicationTable.exists({ course: target._id, student: enrollment.student._id, status: { $in: ["pending", "approved"] } })) {
            return res.status(409).json({ success: false, message: `The student already has a place or an application in ${target.title}` });
        }
        let code;
        do code = `APP-${crypto.randomInt(10000, 100000)}`; while (await applicationTable.exists({ code }));
        const now = new Date();
        // The fee follows the student: a settled fee stays recorded on the old place (so revenue is counted once) and the new
        // place is free; a payment waiting for confirmation moves with them; an unpaid fee becomes the new course's fee.
        const old = enrollment.fee?.status;
        const fee = !old ? undefined
            : ["paid", "waived", "none"].includes(old) ? { status: "waived", amount: 0, period: enrollment.fee.period, review: { by: req.account._id, at: now, note: `Fee settled for ${enrollment.course.title}` } }
                : old === "pending" ? { ...enrollment.fee.toObject(), amount: target.price || enrollment.fee.amount }
                    : feeFor(target);
        await applicationTable.create({
            code, course: target._id, student: enrollment.student._id, status: "approved", phone: enrollment.phone, previousEducation: enrollment.previousEducation,
            review: { reviewedBy: req.account._id, reviewedAt: now, note: `Moved from ${enrollment.course.title}` },
            ...(fee && { fee })
        });
        if (old === "pending" || old === "unpaid") enrollment.fee = undefined;
        enrollment.status = "dropped";
        enrollment.change = { by: req.account._id, at: now, note: `Moved to ${target.title}` };
        await enrollment.save();
        inform(enrollment.student._id, { type: "course", title: `Moved to ${target.title}`, body: `Your place was moved from ${enrollment.course.title}.`, link: "/online/classroom" });
        if (onlineSettings().notifications.emailStudents) notify(enrollment.student.email, `You have been moved to ${target.title}`, [
            `Hello ${enrollment.student.fullName},`, "", `Your place has been moved from ${enrollment.course.title} to ${target.title}.`
        ]);
        return res.json({ success: true, message: `Moved to ${target.title}` });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/enrollments/:id/complete (admins and the course's teachers)
export const complete_enrollment = async (req, res) => {
    try {
        const enrollment = await loadEnrollment(req, ["approved"]);
        if (!enrollment) return res.status(404).json({ success: false, message: "Enrollment not found" });
        enrollment.status = "completed";
        enrollment.change = { by: req.account._id, at: new Date(), note: "Course completed" };
        await enrollment.save();
        inform(enrollment.student._id, { type: "course", title: `Congratulations: you completed ${enrollment.course.title}`, body: "Well done! You can still open the lessons in your classroom.", link: "/online/classroom" });
        return res.json({ success: true, message: `Marked as completed in ${enrollment.course.title}` });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- attendance ----------

const scopedCourse = async (req, id) => {
    if (!isId(id)) return null;
    return onlineCourseTable.findOne({ _id: id, ...courseScope(req.account) }, "title schedule teachers").lean();
};

// Students who belong on a course's register (enrolled now), plus anyone already marked in this session
const rosterFor = async (courseId, session) => {
    const enrolled = await applicationTable.find({ course: courseId, status: { $in: ["approved", "completed"] } }).populate("student", "fullName firstName lastName avatar email").lean();
    const ids = new Set(enrolled.map((e) => String(e.student._id)));
    const extra = (session?.records || []).filter((r) => !ids.has(String(r.student)));
    const extraUsers = extra.length ? await userTable.find({ _id: { $in: extra.map((r) => r.student) } }, "fullName firstName lastName avatar email").lean() : [];
    return [...enrolled.map((e) => e.student), ...extraUsers].sort((a, b) => (a.fullName || "").localeCompare(b.fullName || ""));
};

// GET /api/online/attendance/roster?course&date
export const attendance_roster = async (req, res) => {
    const date = DATE_RE.test(req.query.date || "") ? req.query.date : somaliDay();
    try {
        const course = await scopedCourse(req, req.query.course);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const session = await attendanceTable.findOne({ course: course._id, date }).populate("markedBy", "fullName").lean();
        const students = await rosterFor(course._id, session);
        const recordOf = Object.fromEntries((session?.records || []).map((r) => [String(r.student), r]));
        return res.json({
            success: true,
            data: {
                course, date,
                session: session && { _id: session._id, topic: session.topic, locked: session.locked, submittedAt: session.submittedAt, markedBy: session.markedBy?.fullName, updatedAt: session.updatedAt },
                students: students.map((s) => ({ _id: s._id, fullName: s.fullName, avatar: s.avatar, email: s.email, status: recordOf[String(s._id)]?.status || null, note: recordOf[String(s._id)]?.note || "" }))
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/online/attendance  { course, date, topic, records: [{ student, status, note }], submit, lock }
export const save_attendance = async (req, res) => {
    const date = req.body.date;
    if (!DATE_RE.test(date || "")) return res.status(400).json({ success: false, message: "Choose a date" });
    if (date > somaliDay()) return res.status(400).json({ success: false, message: "Attendance cannot be marked for a future date" });
    const submit = req.body.submit === true;
    try {
        const course = await scopedCourse(req, req.body.course);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        let session = await attendanceTable.findOne({ course: course._id, date });
        if (session?.locked && req.account.role !== "admin") return res.status(403).json({ success: false, message: "This session is locked. Ask an admin to unlock it." });

        const allowed = new Set((await rosterFor(course._id, session)).map((s) => String(s._id)));
        const records = (Array.isArray(req.body.records) ? req.body.records : [])
            .filter((r) => allowed.has(String(r?.student)) && ATTENDANCE_STATUSES.includes(r?.status))
            .map((r) => ({ student: r.student, status: r.status, note: text(r.note, 200) }));
        if (submit && records.length < allowed.size) return res.status(400).json({ success: false, message: `Mark every student before submitting (${records.length} of ${allowed.size} marked)` });

        session ??= new attendanceTable({ course: course._id, date });
        session.topic = text(req.body.topic, 120);
        session.records = records;
        session.markedBy = req.account._id;
        if (submit) {
            session.submittedAt = new Date();
            session.locked = req.body.lock === true;
        }
        await session.save();

        // On submission, email students marked absent (once per session)
        let emailed = 0;
        if (submit) {
            const notified = new Set(session.notifiedAbsent.map(String));
            const absent = records.filter((r) => r.status === "absent" && !notified.has(String(r.student))).map((r) => r.student);
            if (absent.length) {
                const people = await userTable.find({ _id: { $in: absent } }, "email fullName").lean();
                const rules = onlineSettings().attendance;
                inform(absent, { type: "attendance", title: `Marked absent: ${course.title}`, body: `${date}${session.topic ? ` · ${session.topic}` : ""}. If this is a mistake, contact your teacher.`, link: "/online/my-applications" });
                // Several absences in a row: tell the course's teachers and the admins (once, when the streak reaches the limit)
                if (rules.absenceAlertAfter > 0) {
                    const recent = await attendanceTable.find({ course: course._id, date: { $lte: date }, submittedAt: { $ne: null }, "records.student": { $in: absent } }, "date records")
                        .sort({ date: -1 }).limit(60).lean();
                    for (const person of people) {
                        let streak = 0;
                        for (const s of recent) {
                            const r = s.records.find((x) => String(x.student) === String(person._id));
                            if (!r) continue;
                            if (r.status !== "absent") break;
                            streak++;
                        }
                        if (streak === rules.absenceAlertAfter) {
                            const alert = { type: "alert", title: `${person.fullName} missed ${streak} classes in a row`, body: `${course.title} · last absence ${date}`, link: `/online/students/${person._id}` };
                            inform(course.teachers, alert);
                            informAdmins(alert);
                        }
                    }
                }
                if (rules.emailAbsentStudents) for (const person of people) {
                    notify(person.email, `Absent from ${course.title} on ${date}`, [
                        `Hello ${person.fullName},`, "", `You were marked absent from ${course.title} on ${date}${session.topic ? ` (${session.topic})` : ""}.`,
                        "If this is a mistake, or you had a reason, please reply to your teacher."
                    ]);
                }
                session.notifiedAbsent.push(...absent);
                await session.save();
                emailed = rules.emailAbsentStudents ? people.length : 0;
            }
        }
        return res.json({
            success: true,
            message: submit ? `Attendance submitted${session.locked ? " and locked" : ""}${emailed ? `; ${emailed} absent student(s) emailed` : ""}` : "Draft saved",
            data: { _id: session._id, locked: session.locked, submittedAt: session.submittedAt }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/attendance/:id/unlock (admins)
export const unlock_attendance = async (req, res) => {
    try {
        const session = await attendanceTable.findByIdAndUpdate(req.params.id, { locked: false }, { returnDocument: "after" });
        if (!session) return res.status(404).json({ success: false, message: "Session not found" });
        return res.json({ success: true, message: "Session unlocked" });
    } catch (error) {
        return serverError(res, error);
    }
};

const rangeOf = (query) => {
    const to = DATE_RE.test(query.to || "") ? query.to : somaliDay();
    const from = DATE_RE.test(query.from || "") ? query.from : somaliDay(Date.now() - 29 * DAY);
    return { from, to };
};

// GET /api/online/attendance/sessions?course&from&to
export const attendance_sessions = async (req, res) => {
    const { from, to } = rangeOf(req.query);
    try {
        const courses = await onlineCourseTable.find({ ...courseScope(req.account), ...(isId(req.query.course) && { _id: req.query.course }) }, "_id").lean();
        const sessions = await attendanceTable.find({ course: { $in: courses.map((c) => c._id) }, date: { $gte: from, $lte: to } })
            .sort({ date: -1 }).limit(500).populate("course", "title").populate("markedBy", "fullName").lean();
        return res.json({
            success: true,
            data: sessions.map((s) => {
                const counts = { present: 0, absent: 0, late: 0, excused: 0 };
                for (const r of s.records) counts[r.status]++;
                return { _id: s._id, date: s.date, course: s.course, topic: s.topic, counts, rate: rateOf(counts), total: s.records.length, locked: s.locked, submitted: !!s.submittedAt, markedBy: s.markedBy?.fullName };
            }),
            range: { from, to }
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/attendance/report?from&to&course[&format=csv] — per student and per day
export const attendance_report = async (req, res) => {
    const { from, to } = rangeOf(req.query);
    try {
        const courses = await onlineCourseTable.find({ ...courseScope(req.account), ...(isId(req.query.course) && { _id: req.query.course }) }, "title").lean();
        const ids = courses.map((c) => c._id);
        const titles = Object.fromEntries(courses.map((c) => [String(c._id), c.title]));
        const match = { course: { $in: ids }, date: { $gte: from, $lte: to } };
        const [counts, daily] = await Promise.all([
            attendanceCounts(match),
            attendanceTable.aggregate([
                { $match: match }, { $unwind: "$records" },
                { $group: { _id: { date: "$date", status: "$records.status" }, count: { $sum: 1 } } }
            ])
        ]);
        const people = await userTable.find({ _id: { $in: [...new Set(Object.keys(counts).map((k) => k.split(":")[1]))] } }, "fullName email").lean();
        const names = Object.fromEntries(people.map((p) => [String(p._id), p]));
        const rows = Object.entries(counts).map(([key, c]) => {
            const [course, student] = key.split(":");
            return { course: titles[course], courseId: course, student: names[student]?.fullName || "Removed account", studentId: student, email: names[student]?.email, ...c, rate: rateOf(c, { perStudent: true }) };
        }).sort((a, b) => (a.course || "").localeCompare(b.course || "") || a.student.localeCompare(b.student));

        const byDate = {};
        for (const { _id, count } of daily) {
            byDate[_id.date] ??= { date: _id.date, present: 0, absent: 0, late: 0, excused: 0 };
            byDate[_id.date][_id.status] = count;
        }
        const days = Object.values(byDate).sort((a, b) => b.date.localeCompare(a.date)).map((d) => ({ ...d, rate: rateOf(d) }));
        const totals = rows.reduce((t, r) => ({ present: t.present + r.present, absent: t.absent + r.absent, late: t.late + r.late, excused: t.excused + r.excused }), { present: 0, absent: 0, late: 0, excused: 0 });

        if (req.query.format === "csv") {
            return sendCsv(res, `attendance-${from}-to-${to}.csv`, ["Course", "Student", "Email", "Present", "Late", "Absent", "Excused", "Attendance %"],
                rows.map((r) => [r.course, r.student, r.email, r.present, r.late, r.absent, r.excused, r.rate ?? ""]));
        }
        return res.json({ success: true, data: { range: { from, to }, rows, days, totals: { ...totals, rate: rateOf(totals) } } });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/my-attendance — a student's own attendance per course
export const my_attendance = async (req, res) => {
    try {
        const enrollments = await applicationTable.find({ student: req.account._id, status: { $in: ["approved", "completed"] } }, "course").lean();
        const ids = enrollments.map((e) => e.course);
        const [counts, recent] = await Promise.all([
            attendanceCounts({ course: { $in: ids }, "records.student": req.account._id }),
            attendanceTable.find({ course: { $in: ids }, "records.student": req.account._id }).sort({ date: -1 }).limit(30).populate("course", "title").lean()
        ]);
        const mine = Object.fromEntries(Object.entries(counts).filter(([k]) => k.endsWith(`:${req.account._id}`)).map(([k, c]) => [k.split(":")[0], { ...c, rate: rateOf(c, { perStudent: true }) }]));
        return res.json({
            success: true,
            data: {
                byCourse: mine,
                recent: recent.map((s) => ({ date: s.date, course: s.course?.title, status: s.records.find((r) => String(r.student) === String(req.account._id))?.status }))
            }
        });
    } catch (error) {
        return serverError(res, error);
    }
};
