import liveClassTable, { LIVE_PLATFORMS } from "../models/liveClass.model.js";
import onlineCourseTable from "../models/onlineCourse.model.js";
import applicationTable from "../models/application.model.js";
import userTable from "../models/auth.model.js";
import transporter from "../config/email.js";
import { inform } from "../utils/notify.js";
import { feeDue } from "./onlineFees.controller.js";
import { serverError } from "../utils/http.js";

// Live classes of the Online program: held in our own live room (platform "samaale", see live/liveServer.js) or on Zoom,
// Google Meet, Teams or any video-call link.
// Teachers and admins schedule them; students of the course (fee paid) see them in their classroom and join
// from 15 minutes before the start until the class ends. Reminders go out a day before and 30 minutes before.

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const OPENS_BEFORE = 15 * MINUTE;      // the join button works from 15 minutes before the start
const CLOSES_AFTER = 15 * MINUTE;      // … until 15 minutes after the planned end
const ENROLLED = ["approved", "completed"];

const text = (value, max = 2000) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: [...lines, "", "Samaale Academy"].join("\n") })
        .catch((error) => console.error("Could not send email:", error.message));

// "8 Oct 2026, 18:00" in Somalia time
export const somaliClassTime = (date) =>
    new Date(date).toLocaleString("en-GB", { timeZone: "Africa/Mogadishu", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const endsAt = (live) => new Date(new Date(live.startsAt).getTime() + live.durationMinutes * MINUTE);
const stateOf = (live, now = Date.now()) => {
    if (live.cancelled) return "cancelled";
    if (live.endedAt) return "ended";
    const start = new Date(live.startsAt).getTime();
    if (now < start - OPENS_BEFORE) return "upcoming";
    if (now <= endsAt(live).getTime() + CLOSES_AFTER) return now < start ? "opening" : "live";
    return "ended";
};

// Which service a link belongs to
const platformOf = (url) => {
    const host = new URL(url).hostname.toLowerCase();
    if (/(^|\.)zoom\.(us|com)$/.test(host)) return "zoom";
    if (host === "meet.google.com") return "meet";
    if (/(^|\.)teams\.(microsoft|live)\.com$/.test(host)) return "teams";
    return "other";
};
const httpsLink = (value) => {
    try {
        const url = new URL(value);
        return url.protocol === "https:" ? url.toString() : null;
    } catch {
        return null;
    }
};

// Courses the account manages: admins all, teachers the ones they teach
const manageableCourseIds = async (account) => {
    const filter = account.role === "admin" ? {} : { teachers: account._id };
    return (await onlineCourseTable.find(filter, "_id").lean()).map((c) => String(c._id));
};
const canManage = async (account, courseId) => isId(courseId) && (await manageableCourseIds(account)).includes(String(courseId));

// Students who may join (enrolled, fee paid or waived)
const studentsOf = async (courseId) => {
    const enrolled = await applicationTable.find({ course: courseId, status: { $in: ENROLLED } }, "student fee").lean();
    return enrolled.filter((e) => !feeDue(e)).map((e) => e.student);
};

// Shape for staff
const shapeForStaff = (live) => ({
    _id: live._id, course: live.course, title: live.title, startsAt: live.startsAt, endsAt: endsAt(live), durationMinutes: live.durationMinutes,
    platform: live.platform, joinUrl: live.joinUrl, passcode: live.passcode, notes: live.notes, recordingUrl: live.recordingUrl,
    cancelled: live.cancelled, state: stateOf(live), joinedCount: live.joined?.length || 0, createdAt: live.createdAt,
    startedAt: live.startedAt || null, endedAt: live.endedAt || null
});

// Shape for students: the link itself is only handed out by join_live_class, when the class is open
export const shapeForStudent = (live, studentId) => ({
    _id: live._id, title: live.title, startsAt: live.startsAt, endsAt: endsAt(live), durationMinutes: live.durationMinutes,
    platform: live.platform, notes: live.notes, cancelled: live.cancelled, state: stateOf(live),
    recordingUrl: stateOf(live) === "ended" ? live.recordingUrl || "" : "",
    opensAt: new Date(new Date(live.startsAt).getTime() - OPENS_BEFORE),
    joined: (live.joined || []).some((j) => String(j.student) === String(studentId))
});

// The classroom's live classes: everything upcoming (or happening now), and past ones from the last 60 days
export const liveClassesForStudent = async (courseId, studentId) => {
    const since = new Date(Date.now() - 60 * 24 * HOUR);
    const list = await liveClassTable.find({ course: courseId, startsAt: { $gte: since } }).sort({ startsAt: 1 }).lean();
    const shaped = list.map((l) => shapeForStudent(l, studentId));
    return {
        upcoming: shaped.filter((l) => ["upcoming", "opening", "live"].includes(l.state)),
        past: shaped.filter((l) => l.state === "ended").reverse(),
        cancelled: shaped.filter((l) => l.state === "cancelled" && new Date(l.startsAt) > new Date())
    };
};

// Reads the class form. Returns { values } or { error }.
const readForm = (body) => {
    const title = text(body.title, 120);
    if (!title) return { error: "Give the class a title" };
    const date = String(body.date || ""), time = String(body.time || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { error: "Choose the date and time of the class (Somalia time)" };
    const startsAt = new Date(`${date}T${time}:00+03:00`);
    if (isNaN(startsAt)) return { error: "Choose the date and time of the class (Somalia time)" };
    const durationMinutes = Number(body.durationMinutes ?? 60);
    if (!Number.isInteger(durationMinutes) || durationMinutes < 10 || durationMinutes > 480) return { error: "A class lasts from 10 to 480 minutes" };
    // our own live room needs no link; every other service needs the meeting link
    const inside = body.platform === "samaale";
    const joinUrl = inside ? "" : httpsLink(text(body.joinUrl, 500));
    if (joinUrl === null) return { error: "Paste the meeting link (it starts with https://), for example from Zoom or Google Meet" };
    const platform = inside ? "samaale" : LIVE_PLATFORMS.includes(body.platform) && !["other", "samaale"].includes(body.platform) ? body.platform : platformOf(joinUrl);
    const recordingUrl = text(body.recordingUrl, 500);
    if (recordingUrl && !httpsLink(recordingUrl)) return { error: "The recording link must start with https://" };
    return { values: { title, startsAt, durationMinutes, joinUrl, platform, passcode: text(body.passcode, 60), notes: text(body.notes, 1000), recordingUrl: recordingUrl ? httpsLink(recordingUrl) : "" } };
};

// Tells the course's students (and its teachers, except the one who did it) about a class
const tellCourse = async (live, account, { title, body, email }) => {
    const course = await onlineCourseTable.findById(live.course, "title teachers").lean();
    const students = await studentsOf(live.course);
    const teachers = (course?.teachers || []).filter((t) => String(t) !== String(account?._id));
    const message = { type: "live", title, body: `${course?.title || ""} · ${somaliClassTime(live.startsAt)} (Somalia time)`, link: `/online/classroom/${live.course}` };
    inform(students, message);
    inform(teachers, { ...message, link: "/online/live" });
    if (email) {
        const people = await userTable.find({ _id: { $in: [...students, ...teachers] }, status: "active" }, "email fullName firstName").lean();
        for (const p of people) notify(p.email, email.subject(course), [`Hello ${p.fullName || p.firstName},`, "", ...email.lines(course)]);
    }
};

// ---------- staff ----------

// GET /api/online/live?course=&when=upcoming|past
export const list_live_classes = async (req, res) => {
    try {
        const ids = await manageableCourseIds(req.account);
        const course = isId(req.query.course) && ids.includes(req.query.course) ? [req.query.course] : ids;
        const now = new Date();
        const past = req.query.when === "past";
        const filter = { course: { $in: course } };
        // a class counts as past once it has ended
        // (a class the teacher ended early also counts as past, even before its planned start)
        if (past) filter.$or = [{ startsAt: { $lt: now } }, { endedAt: { $ne: null } }];
        else Object.assign(filter, { endedAt: null, startsAt: { $gte: new Date(now - 8 * HOUR) } });
        const list = await liveClassTable.find(filter).sort({ startsAt: past ? -1 : 1 }).limit(200).populate("course", "title").lean();
        const shaped = list.map((l) => ({ ...shapeForStaff(l), course: l.course }))
            .filter((l) => (past ? l.state === "ended" || (l.cancelled && new Date(l.startsAt) < now) : l.state !== "ended"));
        const courses = await onlineCourseTable.find({ _id: { $in: ids } }, "title").sort({ title: 1 }).lean();
        return res.json({ success: true, data: shaped, courses });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/live  { course, title, date, time, durationMinutes, joinUrl, passcode?, notes? }
export const create_live_class = async (req, res) => {
    try {
        if (!(await canManage(req.account, req.body.course))) return res.status(404).json({ success: false, message: "Course not found" });
        const { values, error } = readForm(req.body);
        if (error) return res.status(400).json({ success: false, message: error });
        if (values.startsAt < new Date(Date.now() - 5 * MINUTE)) return res.status(400).json({ success: false, message: "Choose a time in the future" });
        const live = await liveClassTable.create({ ...values, course: req.body.course, createdBy: req.account._id });
        tellCourse(live, req.account, {
            title: `Live class: ${live.title}`,
            email: {
                subject: (course) => `Live class: ${live.title} — ${course?.title || ""}`,
                lines: (course) => [
                    `A live class has been scheduled for ${course?.title || "your course"}: ${live.title}.`,
                    `When: ${somaliClassTime(live.startsAt)} (Somalia time), ${live.durationMinutes} minutes.`,
                    "Join from your classroom on Samaale Academy. The join button opens 15 minutes before the class."
                ]
            }
        });
        return res.status(201).json({ success: true, message: "Live class scheduled. The students have been told.", data: shapeForStaff(live) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/online/live/:id
export const update_live_class = async (req, res) => {
    try {
        const live = isId(req.params.id) ? await liveClassTable.findById(req.params.id) : null;
        if (!live || !(await canManage(req.account, live.course))) return res.status(404).json({ success: false, message: "Live class not found" });
        const { values, error } = readForm(req.body);
        if (error) return res.status(400).json({ success: false, message: error });
        const moved = values.startsAt.getTime() !== live.startsAt.getTime();
        if (moved && values.startsAt < new Date(Date.now() - 5 * MINUTE)) return res.status(400).json({ success: false, message: "Choose a time in the future" });
        Object.assign(live, values);
        if (moved) live.reminders = {};        // a new time gets its own reminders
        await live.save();
        if (moved && !live.cancelled) tellCourse(live, req.account, { title: `Live class moved: ${live.title}` });
        return res.json({ success: true, message: moved ? "Live class updated. The students have been told the new time." : "Live class updated", data: shapeForStaff(live) });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/live/:id/cancel  { cancelled }
export const cancel_live_class = async (req, res) => {
    try {
        const live = isId(req.params.id) ? await liveClassTable.findById(req.params.id) : null;
        if (!live || !(await canManage(req.account, live.course))) return res.status(404).json({ success: false, message: "Live class not found" });
        const cancelled = req.body.cancelled !== false;
        if (live.cancelled === cancelled) return res.json({ success: true, data: shapeForStaff(live) });
        if (!cancelled && live.startsAt < new Date()) return res.status(400).json({ success: false, message: "This class time has passed. Schedule a new class instead." });
        live.cancelled = cancelled;
        await live.save();
        tellCourse(live, req.account, {
            title: cancelled ? `Live class cancelled: ${live.title}` : `Live class back on: ${live.title}`,
            ...(cancelled && {
                email: {
                    subject: () => `Live class cancelled: ${live.title}`,
                    lines: (course) => [`The live class "${live.title}" of ${course?.title || "your course"} on ${somaliClassTime(live.startsAt)} (Somalia time) has been cancelled.`]
                }
            })
        });
        return res.json({ success: true, message: cancelled ? "Live class cancelled. The students have been told." : "Live class restored", data: shapeForStaff(live) });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/online/live/:id
export const delete_live_class = async (req, res) => {
    try {
        const live = isId(req.params.id) ? await liveClassTable.findById(req.params.id) : null;
        if (!live || !(await canManage(req.account, live.course))) return res.status(404).json({ success: false, message: "Live class not found" });
        if (stateOf(live) === "upcoming" || stateOf(live) === "opening") {
            return res.status(400).json({ success: false, message: "Cancel the class first, so the students are told" });
        }
        await live.deleteOne();
        return res.json({ success: true, message: "Live class deleted" });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/live/:id/joined — who opened the link (for attendance)
export const live_class_joined = async (req, res) => {
    try {
        const live = isId(req.params.id) ? await liveClassTable.findById(req.params.id).populate("joined.student", "fullName avatar student.studentId").lean() : null;
        if (!live || !(await canManage(req.account, live.course))) return res.status(404).json({ success: false, message: "Live class not found" });
        return res.json({ success: true, data: live.joined.filter((j) => j.student).map((j) => ({ student: j.student, at: j.at, minutes: live.platform === "samaale" ? j.minutes || 0 : null })) });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- students ----------

// POST /api/online/classroom/live/:id/join → { url, passcode } while the class is open
export const join_live_class = async (req, res) => {
    try {
        const live = isId(req.params.id) ? await liveClassTable.findById(req.params.id) : null;
        if (!live) return res.status(404).json({ success: false, message: "Live class not found" });
        const enrollment = await applicationTable.findOne({ course: live.course, student: req.account._id, status: { $in: ENROLLED } }, "fee").lean();
        if (!enrollment) return res.status(404).json({ success: false, message: "Live class not found" });
        if (feeDue(enrollment)) return res.status(402).json({ success: false, code: "FEE_DUE", message: "Pay the course fee to open your classroom." });
        const state = stateOf(live);
        if (state === "cancelled") return res.status(400).json({ success: false, message: "This class was cancelled" });
        if (state === "upcoming") return res.status(400).json({ success: false, code: "NOT_OPEN", message: "The class opens 15 minutes before it starts" });
        if (state === "ended") return res.status(400).json({ success: false, code: "ENDED", message: "This class has ended" });
        // our own live room: the student enters the room page (it records who joined and for how long)
        if (live.platform === "samaale") return res.json({ success: true, data: { platform: "samaale", room: `/online/live/${live._id}/room` } });
        await liveClassTable.updateOne({ _id: live._id, "joined.student": { $ne: req.account._id } }, { $push: { joined: { student: req.account._id, at: new Date() } } });
        return res.json({ success: true, data: { url: live.joinUrl, passcode: live.passcode, platform: live.platform } });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- reminders (every 5 minutes) ----------

// A day before (email + bell) and 30 minutes before (bell). Each one is claimed atomically so it goes out once.
export const liveClassReminders = async (now = new Date()) => {
    let sent = 0;
    const remind = async (field, from, to, message) => {
        const due = await liveClassTable.find({ cancelled: false, startsAt: { $gt: from, $lte: to }, [`reminders.${field}`]: null }, "_id").lean();
        for (const { _id } of due) {
            const live = await liveClassTable.findOneAndUpdate({ _id, [`reminders.${field}`]: null }, { $set: { [`reminders.${field}`]: now } }, { returnDocument: "after" });
            if (!live) continue;
            await tellCourse(live, null, message(live));
            sent++;
        }
    };
    // a day before: anything starting 2–24 hours from now
    await remind("dayBefore", new Date(now.getTime() + 2 * HOUR), new Date(now.getTime() + 24 * HOUR), (live) => ({
        title: `Live class coming up: ${live.title}`,
        email: {
            subject: () => `Reminder: live class ${live.title}`,
            lines: (course) => [
                `Reminder: the live class "${live.title}" of ${course?.title || "your course"} is on ${somaliClassTime(live.startsAt)} (Somalia time).`,
                "Join from your classroom on Samaale Academy. The join button opens 15 minutes before the class."
            ]
        }
    }));
    // soon: starting in the next 30 minutes
    await remind("soon", new Date(now.getTime() - 5 * MINUTE), new Date(now.getTime() + 30 * MINUTE), (live) => ({ title: `Live class starts soon: ${live.title}` }));
    return sent;
};

let timer = null;
export const startLiveClassReminders = () => {
    if (timer) return;
    timer = setInterval(() => liveClassReminders().catch((error) => console.error("Live class reminders failed:", error.message)), 5 * MINUTE);
    timer.unref();
};

// ---------- the live room ----------

const STAFF_OPENS_BEFORE = 60 * MINUTE;   // teachers can enter the room an hour early, to get ready

/**
 * Who may enter the live room of a class, and as what. Returns { live, host } or { error, code }.
 *   host    a teacher of the course or an admin: sends video and audio, can end the class
 *   viewer  an enrolled student whose fee is settled: watches, chats, raises a hand
 * Used by the live-room server (live/liveServer.js) for every connection.
 */
export const liveRoomAccess = async (account, classId) => {
    const live = isId(classId) ? await liveClassTable.findById(classId) : null;
    if (!live || live.platform !== "samaale") return { error: "Live class not found", code: "NOT_FOUND" };
    if (live.cancelled) return { error: "This class was cancelled", code: "CANCELLED" };
    if (live.endedAt) return { error: "This class has ended", code: "ENDED" };
    const start = new Date(live.startsAt).getTime();
    const closed = endsAt(live).getTime() + CLOSES_AFTER;
    if (account.role === "student") {
        const enrollment = await applicationTable.findOne({ course: live.course, student: account._id, status: { $in: ENROLLED } }, "fee").lean();
        if (!enrollment) return { error: "Live class not found", code: "NOT_FOUND" };
        if (feeDue(enrollment)) return { error: "Pay the course fee to open your classroom.", code: "FEE_DUE" };
        if (Date.now() < start - OPENS_BEFORE) return { error: "The class opens 15 minutes before it starts", code: "NOT_OPEN" };
        if (Date.now() > closed) return { error: "This class has ended", code: "ENDED" };
        return { live, host: false };
    }
    if (!["teacher", "admin"].includes(account.role) || !(await canManage(account, live.course))) return { error: "Live class not found", code: "NOT_FOUND" };
    if (Date.now() < start - STAFF_OPENS_BEFORE) return { error: "You can open the room an hour before the class starts", code: "NOT_OPEN" };
    if (Date.now() > closed + 3 * HOUR) return { error: "This class has ended", code: "ENDED" };
    return { live, host: true };
};

// The room opened (first teacher entered) and closed (the teacher ended the class)
export const markLiveStarted = (classId) => liveClassTable.updateOne({ _id: classId, startedAt: null }, { $set: { startedAt: new Date() } });
export const markLiveEnded = (classId) => liveClassTable.updateOne({ _id: classId, endedAt: null }, { $set: { endedAt: new Date() } });

// A student stayed in the room: add them to "joined" (first time) and add the minutes they were there
export const recordRoomVisit = async (classId, studentId, minutes) => {
    await liveClassTable.updateOne({ _id: classId, "joined.student": { $ne: studentId } }, { $push: { joined: { student: studentId, at: new Date(), minutes: 0 } } });
    if (minutes > 0) await liveClassTable.updateOne({ _id: classId, "joined.student": studentId }, { $inc: { "joined.$.minutes": minutes } });
};
