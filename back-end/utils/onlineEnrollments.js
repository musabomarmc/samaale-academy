import onlineCourseTable from "../models/onlineCourse.model.js";
import applicationTable from "../models/application.model.js";
import attendanceTable from "../models/attendance.model.js";
import { onlineSettings } from "./onlineSettings.js";

// Shared by Students, Attendance and the Online dashboard so their numbers always agree.

export const DAY = 24 * 60 * 60 * 1000;

// Somalia calendar day (UTC+3) as "YYYY-MM-DD"
export const somaliDay = (date = new Date()) => new Date(new Date(date).getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);

// The courses a staff member works with: admins see every course, teachers only theirs
// (a course an admin deleted while it had payments is kept only for those records: it is never listed)
export const courseScope = (account) => (account.role === "admin" ? { "deleted.at": null } : { teachers: account._id, "deleted.at": null });

/**
 * Which groups an enrollment belongs to (a running student can be both "ongoing" and "active"):
 *   applied    application waiting for review
 *   approved   accepted; the course has not started yet
 *   ongoing    the course is running now
 *   active     ongoing and attended (present or late) recently (Settings → active window, 14 days by default)
 *   completed  marked completed, or the course has ended
 *   dropped    removed from the course
 */
export const groupsOf = (application, course, attendedRecently, now = new Date()) => {
    if (application.status === "pending") return ["applied"];
    if (application.status === "dropped") return ["dropped"];
    if (application.status === "completed") return ["completed"];
    if (application.status !== "approved") return [];
    const start = course?.schedule?.startDate, end = course?.schedule?.endDate;
    if (end && new Date(end) < now) return ["completed"];
    if (!start || new Date(start) > now) return ["approved"];
    return attendedRecently ? ["ongoing", "active"] : ["ongoing"];
};

/**
 * Attendance rate in %, following Settings → Attendance rules:
 *   late arrivals count as attended (or as half, when lateWeight is 0.5)
 *   excused sessions do not count, except a student's excused sessions beyond the limit count as absences
 *     (perStudent: the counts are one student's in one course, so the limit applies)
 */
export const rateOf = (counts, { perStudent = false } = {}) => {
    if (!counts) return null;
    const { lateWeight, excusedLimit } = onlineSettings().attendance;
    const overLimit = perStudent && excusedLimit > 0 ? Math.max(0, (counts.excused || 0) - excusedLimit) : 0;
    const total = counts.present + counts.late + counts.absent + overLimit;
    return total ? Math.round(((counts.present + counts.late * lateWeight) / total) * 100) : null;
};

const emptyCounts = () => ({ present: 0, absent: 0, late: 0, excused: 0 });

// { "<course>:<student>": { present, absent, late, excused } } over the given sessions filter
export const attendanceCounts = async (match) => {
    const rows = await attendanceTable.aggregate([
        { $match: match },
        { $unwind: "$records" },
        { $group: { _id: { course: "$course", student: "$records.student", status: "$records.status" }, count: { $sum: 1 } } }
    ]);
    const map = {};
    for (const { _id, count } of rows) {
        const key = `${_id.course}:${_id.student}`;
        map[key] ??= emptyCounts();
        map[key][_id.status] = count;
    }
    return map;
};

/**
 * Every enrollment in the given courses with its groups and attendance.
 * Returns { courses, rows: [{ ...application, course, groups, attendance: { present, absent, late, excused, rate } }] }
 */
export const enrollmentRows = async (courseFilter, extra = {}) => {
    const courses = await onlineCourseTable.find(courseFilter, "title slug schedule teachers capacity").lean();
    const ids = courses.map((c) => c._id);
    const byId = Object.fromEntries(courses.map((c) => [String(c._id), c]));
    const [applications, counts, recent] = await Promise.all([
        applicationTable.find({ course: { $in: ids }, status: { $in: ["pending", "approved", "completed", "dropped"] }, ...extra })
            .populate("student", "fullName firstName lastName email phone avatar status country").sort({ createdAt: -1 }).lean(),
        attendanceCounts({ course: { $in: ids } }),
        attendanceTable.aggregate([
            { $match: { course: { $in: ids }, date: { $gte: somaliDay(Date.now() - onlineSettings().attendance.activeWindowDays * DAY) } } },
            { $unwind: "$records" },
            { $match: { "records.status": { $in: ["present", "late"] } } },
            { $group: { _id: { course: "$course", student: "$records.student" } } }
        ])
    ]);
    const attendedRecently = new Set(recent.map((r) => `${r._id.course}:${r._id.student}`));
    const now = new Date();
    const rows = applications.filter((a) => a.student).map((app) => {
        const course = byId[String(app.course)];
        const key = `${app.course}:${app.student._id}`;
        const c = counts[key] || emptyCounts();
        return { ...app, course, groups: groupsOf(app, course, attendedRecently.has(key), now), attendance: { ...c, rate: rateOf(counts[key], { perStudent: true }) } };
    });
    return { courses, rows };
};
