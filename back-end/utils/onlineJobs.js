import fs from "fs";
import path from "path";
import subscriptionTable from "../models/subscription.model.js";
import applicationTable from "../models/application.model.js";
import onlineCourseTable from "../models/onlineCourse.model.js";
import onlineLessonTable from "../models/onlineLesson.model.js";
import onlineSettingsTable from "../models/onlineSettings.model.js";
import userTable from "../models/auth.model.js";
import transporter from "../config/email.js";
import courseVideoTable from "../models/courseVideo.model.js";
import offlineCourseTable from "../models/offlineCourse.model.js";
import { LESSON_DIR, MATERIAL_DIR, COURSE_IMAGE_DIR, ONLINE_VIDEO_DIR, COURSE_VIDEO_DIR } from "../config/upload.js";
import { planById } from "../config/plans.js";
import { inform, informAdmins } from "./notify.js";
import { onlineSettings, loadOnlineSettings } from "./onlineSettings.js";
import { liveClassReminders, startLiveClassReminders } from "../controllers/onlineLive.controller.js";
import { addMonth } from "../controllers/onlineFees.controller.js";
import { coursePlanReminders } from "./coursePlan.js";

// Work the server does on its own, every hour (each step is safe to repeat: it remembers what it already sent):
//   · learners whose plan ends within 3 days, and whose plan has ended, are told once (in-app and email)
//   · on the 1st of each month, admins and teachers are told last month's report is ready
//   · monthly course fees: when a paid month ends, the next month's fee is due (the classroom locks until it is paid)
//   · students whose course fee is still unpaid get a reminder every 7 days
//   · uploaded lesson files and course pictures that nothing uses (abandoned or replaced) are deleted after a day
//   · live classes: a reminder a day before (in-app and email) and 30 minutes before (in-app); these also run every 5 minutes

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const EXPIRING_WINDOW = 3 * DAY;

const notify = (to, subject, lines) =>
    transporter.sendMail({ from: process.env.EMAIL, to, subject, text: [...lines, "", "Samaale Academy"].join("\n") })
        .catch((error) => console.error("Could not send email:", error.message));

const daysLeft = (date) => Math.max(1, Math.ceil((new Date(date) - Date.now()) / DAY));

// Paid access continues if a renewal starts when this plan ends (or a newer plan is already running)
const continues = (sub) => subscriptionTable.exists({
    _id: { $ne: sub._id }, user: sub.user._id || sub.user, status: "active", plan: { $ne: "trial" }, expiresAt: { $gt: sub.expiresAt }
});

export const planReminders = async (now = new Date()) => {
    let sent = 0;
    const ending = await subscriptionTable.find({
        status: "active", startsAt: { $lte: now }, expiresAt: { $gt: now, $lte: new Date(now.getTime() + EXPIRING_WINDOW) }, "reminders.expiringAt": null
    }).populate("user", "email fullName firstName role");
    for (const sub of ending) {
        await subscriptionTable.updateOne({ _id: sub._id }, { "reminders.expiringAt": now });
        if (!sub.user || await continues(sub)) continue;
        const plan = planById(sub.plan);
        const days = daysLeft(sub.expiresAt);
        const when = days === 1 ? "tomorrow" : `in ${days} days`;
        inform(sub.user._id, { type: "account", title: `Your ${plan?.name || "plan"} ends ${when}`, body: "Renew now to keep watching every lesson without a break.", link: "/pricing" });
        notify(sub.user.email, `Your ${plan?.name || "plan"} ends ${when}`, [
            `Hello ${sub.user.fullName || sub.user.firstName},`, "",
            `Your ${plan?.name || "plan"} at Samaale Academy ends on ${sub.expiresAt.toUTCString()}.`,
            "Renew before then on the Pricing page and the new plan starts when this one ends, so you lose no days."
        ]);
        sent++;
    }

    const ended = await subscriptionTable.find({
        status: "active", expiresAt: { $gt: new Date(now.getTime() - 7 * DAY), $lte: now }, "reminders.expiredAt": null
    }).populate("user", "email fullName firstName role");
    for (const sub of ended) {
        await subscriptionTable.updateOne({ _id: sub._id }, { "reminders.expiredAt": now });
        if (!sub.user || await continues(sub)) continue;
        // A trial that ended because the learner bought a plan
        if (sub.plan === "trial" && await subscriptionTable.exists({ user: sub.user._id, status: "active", plan: { $ne: "trial" }, expiresAt: { $gt: now } })) continue;
        const plan = planById(sub.plan);
        inform(sub.user._id, { type: "account", title: `Your ${plan?.name || "plan"} has ended`, body: "Choose a plan to continue your courses. Your progress is saved.", link: "/pricing" });
        notify(sub.user.email, `Your ${plan?.name || "plan"} has ended`, [
            `Hello ${sub.user.fullName || sub.user.firstName},`, "",
            `Your ${plan?.name || "plan"} at Samaale Academy has ended. Your progress is saved:`,
            "choose a plan on the Pricing page to continue where you left off."
        ]);
        sent++;
    }
    return sent;
};

// "2026-09" for the month before the given day (Somalia time)
const previousMonth = (now) => {
    const local = new Date(now.getTime() + 3 * HOUR);
    return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
};

export const monthlyReport = async (now = new Date()) => {
    const month = previousMonth(now);
    // Only at the start of a month (a server started mid-month does not announce an old report)
    if (new Date(now.getTime() + 3 * HOUR).getUTCDate() > 3) return false;
    if (onlineSettings().jobs?.monthlyReport === month) return false;
    // Claim the month first so two server processes cannot both announce it
    const claimed = await onlineSettingsTable.findOneAndUpdate(
        { key: "online", "jobs.monthlyReport": { $ne: month } },
        { $set: { "jobs.monthlyReport": month } },
        { upsert: false }
    );
    if (!claimed) {
        // No settings saved yet: create them with this month claimed
        if (await onlineSettingsTable.exists({ key: "online" })) return false;
        await onlineSettingsTable.create({ key: "online", jobs: { monthlyReport: month } }).catch(() => null);
    }
    await loadOnlineSettings();
    const label = new Date(`${month}-01T00:00:00Z`).toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
    const message = { type: "report", title: `Monthly report ready: ${label}`, body: "Attendance, enrollments, completions and money for last month.", link: "/online/reports?range=last-month" };
    await informAdmins(message);
    const teachers = await onlineCourseTable.distinct("teachers");
    const active = await userTable.find({ _id: { $in: teachers }, role: "teacher", status: "active" }, "_id").lean();
    await inform(active.map((t) => t._id), { ...message, body: "Attendance, enrollments and completions in your courses last month." });
    return true;
};

export const feeReminders = async (now = new Date()) => {
    const threeDaysAgo = new Date(now.getTime() - 3 * DAY);
    const due = await applicationTable.find({
        status: "approved", "fee.status": "unpaid",
        // three days after approval (first month) or after a new month began
        $and: [
            { $or: [{ "fee.period.number": { $gt: 1 }, "fee.period.start": { $lte: threeDaysAgo } }, { "fee.period.number": { $in: [null, 1] }, "review.reviewedAt": { $lte: threeDaysAgo } }] },
            { $or: [{ "fee.remindedAt": null }, { "fee.remindedAt": { $lte: new Date(now.getTime() - 7 * DAY) } }] }
        ]
    }, "course student fee").populate("course", "title").lean();
    for (const a of due) {
        await applicationTable.updateOne({ _id: a._id }, { "fee.remindedAt": now });
        inform(a.student, { type: "payment", title: `Course fee due: ${a.course?.title || "your course"}`, body: `Pay $${a.fee.amount} to open your classroom.`, link: `/online/pay/${a._id}` });
    }
    return due.length;
};

// Monthly course fees: when the month a student paid for (or that was waived) ends, it moves to feeHistory and the
// next month's fee is due; the classroom stays locked until it is paid. Nothing is due after the course's end date.
// Places from before monthly fees get their first month here.
export const monthlyFees = async (now = new Date()) => {
    // Backfill: enrollments with a fee but no month yet start their first month from approval (or the course start)
    const legacy = await applicationTable.find({ status: "approved", "fee.status": { $in: ["unpaid", "pending", "paid", "waived"] }, "fee.period.start": null }, "course fee review")
        .populate("course", "schedule").lean();
    for (const a of legacy) {
        const startDate = a.course?.schedule?.startDate ? new Date(a.course.schedule.startDate) : null;
        const base = a.fee.paidAt || a.review?.reviewedAt || now;
        const start = startDate && startDate > base ? startDate : base;
        await applicationTable.updateOne({ _id: a._id, "fee.period.start": null }, { $set: { "fee.period": { number: 1, start, end: addMonth(start) } } });
    }

    const ended = await applicationTable.find({ status: "approved", "fee.status": { $in: ["paid", "waived"] }, "fee.period.end": { $lte: now }, "fee.period.last": { $ne: true } })
        .populate("course", "title price schedule").populate("student", "email fullName firstName").lean();
    let renewed = 0;
    for (const a of ended) {
        const { period } = a.fee;
        const courseEnd = a.course?.schedule?.endDate ? new Date(a.course.schedule.endDate) : null;
        // The course is over (or free now): this was the last month
        if (!a.course || !(a.course.price > 0) || (courseEnd && period.end >= courseEnd)) {
            await applicationTable.updateOne({ _id: a._id, "fee.period.end": period.end }, { $set: { "fee.period.last": true } });
            continue;
        }
        const settled = {
            period: { number: period.number, start: period.start, end: period.end }, status: a.fee.status, amount: a.fee.amount, paidAmount: a.fee.paidAmount || a.fee.amount, payments: a.fee.payments || [], refunds: a.fee.refunds || [], paidAt: a.fee.paidAt,
            payment: a.fee.payment && { method: a.fee.payment.method, phone: a.fee.payment.phone, paidAt: a.fee.payment.paidAt, amountPaid: a.fee.payment.amountPaid, transactionId: a.fee.payment.transactionId },
            review: a.fee.review
        };
        const next = { status: "unpaid", amount: a.course.price, paidAmount: 0, payments: [], refunds: [], period: { number: (period.number || 1) + 1, start: period.end, end: addMonth(period.end) } };
        // Claimed atomically, so a month moves on once even if two servers run the job
        const moved = await applicationTable.findOneAndUpdate(
            { _id: a._id, "fee.status": a.fee.status, "fee.period.end": period.end },
            { $push: { feeHistory: settled }, $set: { fee: next } }
        );
        if (!moved) continue;
        renewed++;
        const title = a.course.title;
        inform(a.student._id, { type: "payment", title: `Monthly fee due: ${title}`, body: `Pay $${next.amount} for month ${next.period.number} to keep your classroom open.`, link: `/online/pay/${a._id}` });
        if (onlineSettings().notifications.emailStudents) {
            transporter.sendMail({
                from: process.env.EMAIL, to: a.student.email, subject: `Monthly fee due: ${title}`,
                text: [
                    `Hello ${a.student.fullName || a.student.firstName},`, "",
                    `Month ${next.period.number} of ${title} has started. Pay the monthly fee of $${next.amount} to keep your classroom open.`,
                    "Pay under Online → My applications (EVC Plus, Zaad, Sahal, eDahab or card).", "", "Samaale Academy"
                ].join("\n")
            }).catch((error) => console.error("Could not send email:", error.message));
        }
    }
    return renewed;
};

export const cleanUploads = async (now = new Date()) => {
    const used = new Set([
        ...await onlineLessonTable.distinct("videoFile.filename"),
        ...await onlineLessonTable.distinct("resources.file.filename"),
        ...await offlineCourseTable.distinct("sections.lessons.resources.file.filename"),
        ...await onlineCourseTable.distinct("coverImage"),
        ...await onlineCourseTable.distinct("heroImage"),
        ...await offlineCourseTable.distinct("coverImage"),
        ...await courseVideoTable.distinct("file.filename", { status: { $in: ["pending", "approved"] } })
    ]);
    let removed = 0;
    // lesson files and videos, course pictures and self-paced course videos replaced or never saved
    for (const dir of [LESSON_DIR, MATERIAL_DIR, COURSE_IMAGE_DIR, ONLINE_VIDEO_DIR, COURSE_VIDEO_DIR]) {
        for (const name of await fs.promises.readdir(dir).catch(() => [])) {
            // only files the site uploaded itself (random names), never ones copied in by hand
            if (used.has(name) || !/^[a-f0-9-]{36}\.[a-z0-9]+$/.test(name)) continue;
            const stat = await fs.promises.stat(path.join(dir, name)).catch(() => null);
            if (stat?.isFile() && now - stat.mtimeMs > DAY) {
                await fs.promises.unlink(path.join(dir, name)).catch(() => {});
                removed++;
            }
        }
    }
    return removed;
};

export const runOnlineJobs = async (now = new Date()) => {
    const steps = { planReminders, monthlyReport, monthlyFees, feeReminders, cleanUploads, liveClassReminders, coursePlanReminders };
    const result = {};
    for (const [name, step] of Object.entries(steps)) {
        try {
            result[name] = await step(now);
        } catch (error) {
            console.error(`Scheduled job ${name} failed:`, error.message);
        }
    }
    return result;
};

let timer = null;
// Starts the hourly run (the first one a minute after start-up, once the database is connected)
export const startOnlineJobs = () => {
    if (timer) return;
    // live-class reminders need finer timing than the hourly run (30 minutes before a class)
    startLiveClassReminders();
    setTimeout(() => runOnlineJobs(), 60 * 1000).unref();
    timer = setInterval(() => runOnlineJobs(), HOUR);
    timer.unref();
};
