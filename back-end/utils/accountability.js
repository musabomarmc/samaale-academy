import onlineCourseTable from "../models/onlineCourse.model.js";
import applicationTable, { FEE_DUE } from "../models/application.model.js";
import attendanceTable from "../models/attendance.model.js";
import onlineLessonTable from "../models/onlineLesson.model.js";
import lessonProgressTable from "../models/lessonProgress.model.js";
import accountabilityNoteTable from "../models/accountabilityNote.model.js";
import { enrollmentRows, somaliDay, DAY } from "./onlineEnrollments.js";

// Accountability in the Online program: what each student and each online teacher committed to, and whether they kept it.
// Everything here is worked out from records that already exist (attendance, lessons, fees, ratings); nothing is typed in twice.
// Two levels: "at_risk" (needs a nudge) and "critical" (needs action now).

export const RULES = {
    student: {
        attendanceAtRisk: 75, attendanceCritical: 50,   // attendance rate, %
        absentStreakAtRisk: 2, absentStreakCritical: 3, // classes missed in a row
        inactiveAtRisk: 14, inactiveCritical: 28,       // days without attending or opening a lesson
        feeOverdueAtRisk: 7, feeOverdueCritical: 14,    // days the month's fee has been unpaid
        lessonsAtRisk: 50, lessonsCritical: 25          // % of published lessons finished (from 3 lessons on)
    },
    teacher: {
        windowDays: 28,                                 // classes are checked over the last four weeks
        recordsAtRisk: 80, recordsCritical: 50,         // % of scheduled classes whose attendance was recorded
        lateRecordsShare: 50,                           // % of records sent more than a day after the class
        noLessonsDays: 14,                              // a running course with no new lesson for this long
        backlogAtRisk: 3, backlogCritical: 8,           // assignments waiting more than 7 days for a grade
        ratingAtRisk: 3.5, ratingCritical: 2.5,         // average student rating (from 3 ratings on)
        studentAttendanceAtRisk: 60, studentAttendanceCritical: 40,
        studentsAtRisk: 40, studentsCritical: 60        // % of their students flagged
    }
};

const RANK = { on_track: 0, at_risk: 1, critical: 2 };
export const levelOf = (flags) => flags.reduce((worst, f) => (RANK[f.level] > RANK[worst] ? f.level : worst), "on_track");
const band = (value, atRisk, critical, { below = false } = {}) => {
    if (below) return value < critical ? "critical" : value < atRisk ? "at_risk" : null;
    return value >= critical ? "critical" : value >= atRisk ? "at_risk" : null;
};
const flag = (list, code, level, value) => level && list.push({ code, level, value });

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayName = (day) => WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()];
const ymd = (ms) => somaliDay(new Date(ms));
const nextDay = (day) => new Date(new Date(`${day}T00:00:00Z`).getTime() + DAY).toISOString().slice(0, 10);

// Warnings (all, and those not yet acknowledged) by person: noteSummary(ids) → (id) => { warnings, openWarnings }
export const noteSummary = async (subjectIds) => {
    const [open, total] = await Promise.all([
        accountabilityNoteTable.aggregate([{ $match: { subject: { $in: subjectIds }, kind: "warning", acknowledgedAt: null } }, { $group: { _id: "$subject", n: { $sum: 1 } } }]),
        accountabilityNoteTable.aggregate([{ $match: { subject: { $in: subjectIds }, kind: "warning" } }, { $group: { _id: "$subject", n: { $sum: 1 } } }])
    ]);
    const map = (list) => Object.fromEntries(list.map((r) => [String(r._id), r.n]));
    const o = map(open), t = map(total);
    return (id) => ({ openWarnings: o[String(id)] || 0, warnings: t[String(id)] || 0 });
};

/**
 * One row per student currently in a running course: attendance, missed-class streak, lessons, recent activity,
 * unpaid fee and the flags they raise. `courseFilter` picks the courses (a teacher's own, or all); `studentId` limits to one student.
 */
export const studentRows = async ({ courseFilter = {}, studentId } = {}) => {
    if (studentId) {
        const courseIds = await applicationTable.distinct("course", { student: studentId, status: "approved" });
        courseFilter = { ...courseFilter, _id: { $in: courseIds } };
    }
    const { rows } = await enrollmentRows(courseFilter, { status: "approved", ...(studentId && { student: studentId }) });
    const running = rows.filter((r) => r.groups.includes("ongoing"));
    if (!running.length) return [];

    const courseIds = [...new Set(running.map((r) => String(r.course._id)))];
    const studentIds = [...new Set(running.map((r) => r.student._id))];
    const [sessions, lessonTotals, progress, notes] = await Promise.all([
        attendanceTable.find({ course: { $in: courseIds }, submittedAt: { $ne: null } }, "course date records").sort({ date: 1 }).lean(),
        onlineLessonTable.aggregate([{ $match: { course: { $in: running.map((r) => r.course._id) }, visible: true } }, { $group: { _id: "$course", n: { $sum: 1 } } }]),
        lessonProgressTable.aggregate([
            { $match: { course: { $in: running.map((r) => r.course._id) }, student: { $in: studentIds } } },
            { $group: { _id: { course: "$course", student: "$student" }, done: { $sum: { $cond: [{ $ifNull: ["$completedAt", false] }, 1, 0] } }, last: { $max: "$lastOpenedAt" } } }
        ]),
        noteSummary(studentIds)
    ]);

    // each student's marks per course, oldest first (excused classes neither count nor break a streak)
    const marks = {}, lastAttended = {}, held = {};
    for (const s of sessions) {
        held[String(s.course)] = (held[String(s.course)] || 0) + 1;
        for (const r of s.records) {
            const key = `${s.course}:${r.student}`;
            if (r.status !== "excused") (marks[key] ??= []).push(r.status);
            if (r.status === "present" || r.status === "late") lastAttended[key] = s.date;
        }
    }
    const lessonCount = Object.fromEntries(lessonTotals.map((l) => [String(l._id), l.n]));
    const progressOf = Object.fromEntries(progress.map((p) => [`${p._id.course}:${p._id.student}`, p]));
    const R = RULES.student;
    const now = Date.now();

    return running.map((row) => {
        const key = `${row.course._id}:${row.student._id}`;
        const list = marks[key] || [];
        let streak = 0;
        for (let i = list.length - 1; i >= 0 && list[i] === "absent"; i--) streak++;
        const p = progressOf[key];
        const total = lessonCount[String(row.course._id)] || 0;
        const done = Math.min(total, p?.done || 0);
        const lastDay = [lastAttended[key], p?.last && somaliDay(p.last)].filter(Boolean).sort().pop() || null;
        const start = row.course.schedule?.startDate ? new Date(row.course.schedule.startDate).getTime() : null;
        // days of silence count from the last sign of life, or from the start of the course
        const quietSince = lastDay ? new Date(`${lastDay}T00:00:00Z`).getTime() : start;
        const quietDays = quietSince ? Math.max(0, Math.floor((now - quietSince) / DAY)) : 0;
        const feeDue = FEE_DUE.includes(row.fee?.status);
        const feeSince = row.fee?.period?.start ? new Date(row.fee.period.start).getTime() : null;
        const feeDays = feeDue && feeSince ? Math.max(0, Math.floor((now - feeSince) / DAY)) : 0;
        const held_ = held[String(row.course._id)] || 0;

        const flags = [];
        if (held_ >= 3 && row.attendance.rate != null) flag(flags, "low_attendance", band(row.attendance.rate, R.attendanceAtRisk, R.attendanceCritical, { below: true }), row.attendance.rate);
        flag(flags, "absent_streak", band(streak, R.absentStreakAtRisk, R.absentStreakCritical), streak);
        if (start && now - start > R.inactiveAtRisk * DAY) flag(flags, "inactive", band(quietDays, R.inactiveAtRisk, R.inactiveCritical), quietDays);
        flag(flags, "fee_overdue", band(feeDays, R.feeOverdueAtRisk, R.feeOverdueCritical), feeDays);
        if (total >= 3) flag(flags, "behind_lessons", band(Math.round((done / total) * 100), R.lessonsAtRisk, R.lessonsCritical, { below: true }), Math.round((done / total) * 100));

        return {
            applicationId: row._id,
            student: { _id: row.student._id, fullName: row.student.fullName, email: row.student.email, avatar: row.student.avatar },
            course: { _id: row.course._id, title: row.course.title },
            attendance: { rate: row.attendance.rate, present: row.attendance.present, late: row.attendance.late, absent: row.attendance.absent, excused: row.attendance.excused, sessions: held_ },
            absentStreak: streak,
            lessons: { done, total },
            lastActive: lastDay,
            fee: { status: row.fee?.status || "none", daysDue: feeDays },
            flags,
            level: levelOf(flags),
            ...notes(row.student._id)
        };
    });
};

/**
 * One scorecard per online teacher: are their classes held and recorded on time, are lessons added, are assignments
 * graded, how are their students doing, how do students rate them. `performance` is performanceOf() from the teachers controller.
 */
export const teacherCards = async (teachers, performance) => {
    const R = RULES.teacher;
    const ids = teachers.map((t) => t._id);
    const now = Date.now();
    const today = somaliDay();
    const windowStart = ymd(now - R.windowDays * DAY);
    const yesterday = ymd(now - DAY);

    const courses = await onlineCourseTable.find({ teachers: { $in: ids }, published: true }, "title schedule teachers").lean();
    const runningOf = (c) => c.schedule?.startDate && new Date(c.schedule.startDate) <= new Date(now) && (!c.schedule.endDate || new Date(c.schedule.endDate) >= new Date(now - DAY));
    const running = courses.filter(runningOf);
    const runningIds = running.map((c) => c._id);

    const [sessions, newLessons, backlog, summary, students] = await Promise.all([
        attendanceTable.find({ course: { $in: runningIds }, date: { $gte: windowStart } }, "course date submittedAt").lean(),
        onlineLessonTable.aggregate([{ $match: { course: { $in: runningIds }, visible: true, createdAt: { $gte: new Date(now - R.noLessonsDays * DAY) } } }, { $group: { _id: "$course", n: { $sum: 1 } } }]),
        lessonProgressTable.aggregate([
            { $match: { course: { $in: courses.map((c) => c._id) }, "submission.at": { $lte: new Date(now - 7 * DAY) }, "submission.gradedAt": null } },
            { $group: { _id: "$course", n: { $sum: 1 } } }
        ]),
        noteSummary(ids),
        studentRows({ courseFilter: { teachers: { $in: ids } } })
    ]);
    const countBy = (list) => Object.fromEntries(list.map((r) => [String(r._id), r.n]));
    const lessonsBy = countBy(newLessons), backlogBy = countBy(backlog);

    return teachers.map((t) => {
        const id = String(t._id);
        const mine = running.filter((c) => c.teachers.some((x) => String(x) === id));
        let expected = 0, marked = 0, late = 0;
        for (const c of mine) {
            const first = [windowStart, ymd(new Date(c.schedule.startDate).getTime())].sort().pop();
            const last = [yesterday, c.schedule.endDate && ymd(new Date(c.schedule.endDate).getTime())].filter(Boolean).sort()[0];
            const days = new Set(c.schedule.days || []);
            for (let d = first; d <= last; d = nextDay(d)) if (days.has(dayName(d))) expected++;
            for (const s of sessions.filter((x) => String(x.course) === String(c._id) && x.submittedAt && x.date <= today)) {
                marked++;
                // a record is late when it was sent more than a day after the end of the class day (Somalia time)
                if (new Date(s.submittedAt).getTime() > new Date(`${s.date}T21:00:00Z`).getTime() + DAY) late++;
            }
        }
        const recordRate = expected >= 2 ? Math.min(100, Math.round((marked / expected) * 100)) : null;
        const lateShare = marked >= 3 ? Math.round((late / marked) * 100) : null;
        const lessonsNew = mine.reduce((n, c) => n + (lessonsBy[String(c._id)] || 0), 0);
        const stale = mine.filter((c) => now - new Date(c.schedule.startDate).getTime() > R.noLessonsDays * DAY && !lessonsBy[String(c._id)]);
        const waiting = courses.filter((c) => c.teachers.some((x) => String(x) === id)).reduce((n, c) => n + (backlogBy[String(c._id)] || 0), 0);
        const perf = performance[id] || {};
        const theirStudents = students.filter((s) => mine.some((c) => String(c._id) === String(s.course._id)));
        const flaggedShare = theirStudents.length >= 3 ? Math.round((theirStudents.filter((s) => s.level !== "on_track").length / theirStudents.length) * 100) : null;

        const flags = [];
        if (recordRate !== null) flag(flags, "missed_records", band(recordRate, R.recordsAtRisk, R.recordsCritical, { below: true }), recordRate);
        if (lateShare !== null && lateShare >= R.lateRecordsShare) flag(flags, "late_records", "at_risk", lateShare);
        if (stale.length) flag(flags, "no_new_lessons", "at_risk", stale.length);
        flag(flags, "grading_backlog", band(waiting, R.backlogAtRisk, R.backlogCritical), waiting);
        if (perf.rating?.count >= 3) flag(flags, "low_rating", band(perf.rating.average, R.ratingAtRisk, R.ratingCritical, { below: true }), perf.rating.average);
        if (perf.sessions >= 3 && perf.attendance != null) flag(flags, "low_student_attendance", band(perf.attendance, R.studentAttendanceAtRisk, R.studentAttendanceCritical, { below: true }), perf.attendance);
        if (flaggedShare !== null) flag(flags, "students_at_risk", band(flaggedShare, R.studentsAtRisk, R.studentsCritical), flaggedShare);

        return {
            teacher: { _id: t._id, fullName: t.fullName, email: t.email, avatar: t.avatar, status: t.status },
            runningCourses: mine.map((c) => ({ _id: c._id, title: c.title })),
            classes: { expected, recorded: marked, rate: recordRate, late },
            lessonsAdded: lessonsNew,
            gradingBacklog: waiting,
            students: { total: theirStudents.length, flagged: theirStudents.filter((s) => s.level !== "on_track").length, attendance: perf.attendance ?? null },
            rating: perf.rating || null,
            flags,
            level: levelOf(flags),
            ...summary(t._id)
        };
    });
};
