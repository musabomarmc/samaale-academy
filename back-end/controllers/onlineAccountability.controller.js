import userTable from "../models/auth.model.js";
import applicationTable from "../models/application.model.js";
import onlineCourseTable from "../models/onlineCourse.model.js";
import accountabilityNoteTable, { NOTE_KINDS } from "../models/accountabilityNote.model.js";
import transporter from "../config/email.js";
import { performanceOf } from "./onlineTeachers.controller.js";
import { RULES, studentRows, teacherCards } from "../utils/accountability.js";
import { courseScope } from "../utils/onlineEnrollments.js";
import { programOf } from "../middleware/auth.middleware.js";
import { inform } from "../utils/notify.js";
import { serverError } from "../utils/http.js";

// Accountability in the Online program: students and online teachers, what they committed to and whether they kept it.
// The numbers come from utils/accountability.js; this file serves them and keeps the notes (reminders, warnings, praise).

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const LEVELS = ["on_track", "at_risk", "critical"];
const ORDER = { critical: 0, at_risk: 1, on_track: 2 };

const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: [...lines, "", "Samaale Academy"].join("\n") })
        .catch((error) => console.error("Could not send email:", error.message));

const summarize = (rows) => ({
    total: rows.length,
    critical: rows.filter((r) => r.level === "critical").length,
    atRisk: rows.filter((r) => r.level === "at_risk").length,
    onTrack: rows.filter((r) => r.level === "on_track").length
});

const shapeNote = (n) => ({
    _id: n._id, kind: n.kind, text: n.text, course: n.course?.title || null, courseId: n.course?._id || n.course || null,
    by: n.createdBy?.fullName || null, createdAt: n.createdAt, acknowledgedAt: n.acknowledgedAt || null
});

// What the person being talked about may see: everything except internal notes
const visibleNotes = (subject) => accountabilityNoteTable.find({ subject, kind: { $ne: "note" } }).sort({ createdAt: -1 }).limit(30).populate("createdBy", "fullName").populate("course", "title").lean();

// GET /api/online/accountability/students?course&level&q — admins: every student; teachers: students in their courses
export const list_student_accountability = async (req, res) => {
    try {
        const filter = courseScope(req.account);
        if (isId(req.query.course)) filter._id = req.query.course;
        let rows = await studentRows({ courseFilter: filter });
        const q = text(req.query.q, 60).toLowerCase();
        if (q) rows = rows.filter((r) => `${r.student.fullName} ${r.student.email}`.toLowerCase().includes(q));
        const summary = summarize(rows);
        if (LEVELS.includes(req.query.level)) rows = rows.filter((r) => r.level === req.query.level);
        rows.sort((a, b) => ORDER[a.level] - ORDER[b.level] || b.flags.length - a.flags.length || a.student.fullName.localeCompare(b.student.fullName));
        const courses = await onlineCourseTable.find(filter, "title").sort({ title: 1 }).lean();
        return res.json({ success: true, data: { rows, summary, courses, rules: RULES.student } });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/accountability/teachers (admins) — a scorecard for every active online teacher
export const list_teacher_accountability = async (req, res) => {
    try {
        const teachers = await userTable.find({ role: "teacher", status: "active", "teacher.program": { $ne: "offline" } }, "fullName email avatar status").sort({ fullName: 1 }).lean();
        const performance = await performanceOf(teachers.map((t) => t._id));
        let rows = await teacherCards(teachers, performance);
        const summary = summarize(rows);
        if (LEVELS.includes(req.query.level)) rows = rows.filter((r) => r.level === req.query.level);
        rows.sort((a, b) => ORDER[a.level] - ORDER[b.level] || b.flags.length - a.flags.length || a.teacher.fullName.localeCompare(b.teacher.fullName));
        return res.json({ success: true, data: { rows, summary, rules: RULES.teacher } });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/accountability/me — a student sees their own commitments, an online teacher their own scorecard
export const my_accountability = async (req, res) => {
    try {
        const account = req.account;
        if (account.role === "student") {
            const rows = await studentRows({ studentId: account._id });
            return res.json({ success: true, data: { role: "student", rows, notes: (await visibleNotes(account._id)).map(shapeNote), rules: RULES.student } });
        }
        if (account.role === "teacher") {
            if (programOf(account) !== "online") return res.status(403).json({ success: false, message: "This part is for online teachers" });
            const [card] = await teacherCards([account], await performanceOf([account._id]));
            return res.json({ success: true, data: { role: "teacher", card, notes: (await visibleNotes(account._id)).map(shapeNote), rules: RULES.teacher } });
        }
        return res.status(403).json({ success: false, message: "You do not have access to this page" });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/accountability/notes?subject=<id> — the whole file of one person (staff who may see them)
export const list_notes = async (req, res) => {
    try {
        const subject = await allowedSubject(req, req.query.subject);
        if (!subject) return res.status(404).json({ success: false, message: "Person not found" });
        const notes = await accountabilityNoteTable.find({ subject: subject._id }).sort({ createdAt: -1 }).limit(60).populate("createdBy", "fullName").populate("course", "title").lean();
        return res.json({ success: true, data: notes.map((n) => ({ ...shapeNote(n), internal: n.kind === "note" })) });
    } catch (error) {
        return serverError(res, error);
    }
};

// A student in one of the staff member's courses, or (admins only) an online teacher
const allowedSubject = async (req, id) => {
    if (!isId(id)) return null;
    const subject = await userTable.findOne({ _id: id, role: { $in: ["student", "teacher"] } }, "fullName email role teacher.program");
    if (!subject) return null;
    if (subject.role === "teacher") return req.account.role === "admin" && programOf(subject) === "online" ? subject : null;
    if (req.account.role === "admin") return subject;
    const taught = await onlineCourseTable.distinct("_id", { teachers: req.account._id });
    return (await applicationTable.exists({ student: subject._id, course: { $in: taught }, status: { $in: ["approved", "completed"] } })) ? subject : null;
};

// POST /api/online/accountability/notes  { subject, course?, kind, text }
export const add_note = async (req, res) => {
    const kind = req.body.kind;
    const body = text(req.body.text, 1500);
    if (!NOTE_KINDS.includes(kind)) return res.status(400).json({ success: false, message: "Choose what kind of note this is" });
    if (body.length < 5) return res.status(400).json({ success: false, message: "Write what happened and what is expected (at least a few words)" });
    try {
        const subject = await allowedSubject(req, req.body.subject);
        if (!subject) return res.status(404).json({ success: false, message: "Person not found" });
        let course = null;
        if (isId(req.body.course)) course = await onlineCourseTable.findOne({ _id: req.body.course, ...courseScope(req.account) }, "title");
        const note = await accountabilityNoteTable.create({
            subject: subject._id, subjectRole: subject.role, course: course?._id, kind, text: body, createdBy: req.account._id
        });
        if (kind !== "note") {
            const title = { reminder: "A reminder from your teachers", warning: "You have a warning to acknowledge", commendation: "Well done!" }[kind];
            const link = subject.role === "teacher" ? "/online/accountability" : "/online/accountability";
            inform(subject._id, { type: "account", title, body: `${body.slice(0, 400)} — ${req.account.fullName}`, link });
            notify(subject.email, title, [
                `Hello ${subject.fullName},`, "", ...(course ? [`Course: ${course.title}`, ""] : []), body, "",
                ...(kind === "warning" ? ["Please sign in and acknowledge this warning under Online → Accountability.", ""] : []),
                `— ${req.account.fullName}, Samaale Academy`
            ]);
        }
        return res.status(201).json({ success: true, message: kind === "note" ? "Note saved (only staff can see it)" : "Sent to " + subject.fullName, data: { _id: note._id } });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/accountability/notes/:id/acknowledge — the person confirms they have read their warning
export const acknowledge_note = async (req, res) => {
    try {
        const note = isId(req.params.id) ? await accountabilityNoteTable.findOne({ _id: req.params.id, subject: req.account._id, kind: "warning" }) : null;
        if (!note) return res.status(404).json({ success: false, message: "Warning not found" });
        if (!note.acknowledgedAt) {
            note.acknowledgedAt = new Date();
            await note.save();
            inform(note.createdBy, { type: "account", title: `${req.account.fullName} acknowledged your warning`, link: "/online/accountability" });
        }
        return res.json({ success: true, message: "Thank you. Your teachers can see that you have read it." });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/online/accountability/notes/:id (admins)
export const delete_note = async (req, res) => {
    try {
        const note = isId(req.params.id) ? await accountabilityNoteTable.findByIdAndDelete(req.params.id) : null;
        if (!note) return res.status(404).json({ success: false, message: "Note not found" });
        return res.json({ success: true, message: "Note deleted" });
    } catch (error) {
        return serverError(res, error);
    }
};
