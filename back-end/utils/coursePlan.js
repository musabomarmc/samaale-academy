import onlineCourseTable from "../models/onlineCourse.model.js";
import { inform } from "./notify.js";
import { somaliDay } from "./onlineEnrollments.js";

// The course plan: the topics of a course from 1 to n. After each class the teacher ticks what they covered; when a
// class has ended and nothing was ticked (and the day was not marked "no new topic"), the teacher is reminded.
// Times are Somalia time (UTC+3), like the course schedule ("Tue", "18:00 – 20:00").

const OFFSET = 3 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// How long after a class ends before it counts as "taught" (the teacher may stay a little longer)
const GRACE_MINUTES = 30;

// "18:00 – 20:00" → minutes after midnight when the class ends (only a start: two hours later; nothing: 20:00)
export const classEndMinutes = (time = "") => {
    const parts = String(time).match(/\d{1,2}:\d{2}/g) || [];
    const minutes = (hm) => Number(hm.split(":")[0]) * 60 + Number(hm.split(":")[1]);
    if (parts[1]) return minutes(parts[1]);
    if (parts[0]) return Math.min(minutes(parts[0]) + 120, 24 * 60 - 1);
    return 20 * 60;
};

const weekdayOf = (day) => NAMES[new Date(`${day}T00:00:00Z`).getUTCDay()];
const minutesNow = (now) => {
    const somali = new Date(new Date(now).getTime() + OFFSET);
    return somali.getUTCHours() * 60 + somali.getUTCMinutes();
};

// Is `day` one of the course's class days, inside its start and end dates?
const isClassDay = (course, day) => {
    const s = course.schedule || {};
    if (!s.days?.includes(weekdayOf(day))) return false;
    if (s.startDate && day < somaliDay(s.startDate)) return false;
    if (s.endDate && day > somaliDay(s.endDate)) return false;
    return true;
};

// The most recent class that has ended (Somalia date), looking back two weeks; null if none
export const lastClassDay = (course, now = new Date()) => {
    const today = somaliDay(now);
    for (let back = 0; back < 14; back++) {
        const day = somaliDay(new Date(now).getTime() - back * DAY);
        if (!isClassDay(course, day)) continue;
        if (day === today && minutesNow(now) < classEndMinutes(course.schedule?.time) + GRACE_MINUTES) continue;
        return day;
    }
    return null;
};

// Has the teacher logged that class day (a topic ticked on it, or "no new topic")?
export const isLogged = (course, day) => (course.plan || []).some((t) => t.doneDay === day) || (course.planDays?.skipped || []).includes(day);

// What the course page needs about the last class: { day, logged } or null
export const lastClassStatus = (course, now = new Date()) => {
    const day = lastClassDay(course, now);
    return day ? { day, logged: isLogged(course, day) } : null;
};

/**
 * Hourly job (utils/onlineJobs.js): today's class has ended and nothing is logged → remind its teachers once.
 * Only courses that are running and have a plan (a teacher who never started one is not nagged).
 */
export const coursePlanReminders = async (now = new Date()) => {
    const today = somaliDay(now);
    const courses = await onlineCourseTable.find({
        "cancelled.at": null, published: true, "teachers.0": { $exists: true },
        "schedule.days": weekdayOf(today), "plan.0": { $exists: true }, "planDays.reminded": { $ne: today }
    }, "title teachers schedule plan planDays").lean();
    let sent = 0;
    for (const course of courses) {
        if (lastClassDay(course, now) !== today || isLogged(course, today)) continue;
        const next = course.plan.find((t) => !t.doneAt);
        await onlineCourseTable.updateOne({ _id: course._id }, { $push: { "planDays.reminded": { $each: [today], $slice: -60 } } });
        inform(course.teachers, {
            type: "course",
            title: `What did you teach today? ${course.title}`,
            body: next ? `Tick the topics you covered in today's class. Next on the plan: ${next.title}.` : "Tick the topics you covered in today's class.",
            link: `/online/teach/${course._id}#plan`
        });
        sent++;
    }
    return sent;
};
