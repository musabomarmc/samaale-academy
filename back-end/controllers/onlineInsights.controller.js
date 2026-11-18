import onlineCourseTable from "../models/onlineCourse.model.js";
import applicationTable from "../models/application.model.js";
import attendanceTable from "../models/attendance.model.js";
import onlineLessonTable from "../models/onlineLesson.model.js";
import lessonProgressTable from "../models/lessonProgress.model.js";
import subscriptionTable from "../models/subscription.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import teacherPaymentTable from "../models/teacherPayment.model.js";
import notificationTable from "../models/notification.model.js";
import userTable from "../models/auth.model.js";
import progressTable from "../models/progress.model.js";
import { maxDevices } from "../utils/sessions.js";
import { planById, PRICED_PLAN_IDS, allPaymentMethods, BASE_PLAN_PRICES, BASE_TRIAL, BASE_COURSE_PRICES, COURSE_NAMES } from "../config/plans.js";
import { cardPaymentsEnabled } from "../config/waafipay.js";
import { FEE_METHOD_NAMES, paidFeeRows } from "./onlineFees.controller.js";

import { onlineSettings, saveOnlineSettings } from "../utils/onlineSettings.js";
import { courseScope, enrollmentRows, attendanceCounts, rateOf, somaliDay, DAY } from "../utils/onlineEnrollments.js";
import { performanceOf } from "./onlineTeachers.controller.js";
import { serverError } from "../utils/http.js";

const text = (value, max = 200) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const METHOD_NAMES = { evc: "EVC Plus", merchant: "EVC Plus Merchant", zaad: "Zaad", sahal: "Sahal", edahab: "eDahab", card: "Mastercard / Visa" };

const sendCsv = (res, filename, header, rows) => {
    const cell = (value) => {
        const s = String(value ?? "");
        return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
    };
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send(`﻿${[header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}`);
};

// ---------- notifications (everyone signed in) ----------

// These routes only verify the session token, which carries the user id
const me = (req) => req.account?._id || req.user.id;

// GET /api/online/notifications?unread=1&limit=20
export const list_notifications = async (req, res) => {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    try {
        const filter = { user: me(req), ...(req.query.unread === "1" && { readAt: null }) };
        const [data, unread] = await Promise.all([
            notificationTable.find(filter).sort({ createdAt: -1 }).limit(limit).lean(),
            notificationTable.countDocuments({ user: me(req), readAt: null })
        ]);
        return res.json({ success: true, data, unread });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/online/notifications/:id/read
export const read_notification = async (req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: "Notification not found" });
    try {
        await notificationTable.updateOne({ _id: req.params.id, user: me(req), readAt: null }, { readAt: new Date() });
        return res.json({ success: true });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/notifications/read-all
export const read_all_notifications = async (req, res) => {
    try {
        const result = await notificationTable.updateMany({ user: me(req), readAt: null }, { readAt: new Date() });
        return res.json({ success: true, message: result.modifiedCount ? `${result.modifiedCount} marked as read` : "Nothing new" });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/online/notifications/:id
export const delete_notification = async (req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: "Notification not found" });
    try {
        await notificationTable.deleteOne({ _id: req.params.id, user: me(req) });
        return res.json({ success: true, message: "Notification removed" });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- settings ----------

const publicSettings = () => {
    const { attendance, notifications, program, platform, updatedAt } = onlineSettings();
    return {
        attendance, notifications, program, updatedAt,
        platform: {
            ...platform,
            // What applies now, and the built-in values shown as placeholders
            effective: { maxDevices: maxDevices(), trialDays: planById("trial").days, trialDailyVideos: planById("trial").dailyVideoLimit },
            defaults: {
                planPrices: BASE_PLAN_PRICES, coursePrices: BASE_COURSE_PRICES, trialDays: BASE_TRIAL.days, trialDailyVideos: BASE_TRIAL.dailyVideoLimit, maxDevices: Number(process.env.MAX_DEVICES) || 2
            },
            // the payment numbers from .env, and whether each is switched on
            payments: allPaymentMethods().map((m) => ({ ...m, active: !(platform.disabledPayments || []).includes(m.id) })),
            plans: PRICED_PLAN_IDS.map((id) => ({ id, name: planById(id).name })),
            // the built-in courses (courses created in Offline → Courses have their price in the course editor)
            courses: Object.keys(BASE_COURSE_PRICES).map((id) => ({ id, name: COURSE_NAMES[id] })),
            // Kept in the server's .env file (secrets are never stored in the database or shown here)
            server: {
                email: Boolean(process.env.EMAIL && process.env.EMAIL_PASSWORD), emailAddress: process.env.EMAIL || "",
                cardPayments: cardPaymentsEnabled(), assistant: Boolean(process.env.GEMINI_API_KEY)
            }
        }
    };
};

// GET /api/public/site — what every visitor's browser needs: the default language and the auto sign-out rule
export const site_settings = (req, res) => {
    const { platform, program } = onlineSettings();
    return res.json({ success: true, data: { defaultLanguage: platform?.defaultLanguage || "auto", idleMinutes: platform?.idleMinutes || 0, supportWhatsapp: program.supportWhatsapp, supportEmail: program.supportEmail } });
};

const optionalNumber = (value, min, max, { whole: wholeOnly = true } = {}) => {
    if (value === null || value === undefined || value === "") return { value: null };
    const n = Number(value);
    const ok = wholeOnly ? Number.isInteger(n) : Number.isFinite(n) && Math.round(n * 100) === n * 100;
    return ok && n >= min && n <= max ? { value: n } : { error: true };
};

// Checks the academy-wide settings. Returns { platform } or { error }.
const readPlatform = (p) => {
    const current = onlineSettings().platform;
    if (!["auto", "so", "en"].includes(p.defaultLanguage)) return { error: "Choose the default language" };
    // payment methods switched off (only methods that exist in .env); at least one stays on
    const known = allPaymentMethods().map((m) => m.id);
    const disabledPayments = [...new Set((Array.isArray(p.disabledPayments) ? p.disabledPayments : []).filter((id) => known.includes(id)))];
    if (known.length && known.every((id) => disabledPayments.includes(id))) return { error: "Keep at least one payment number switched on" };
    const planPrices = {};
    for (const id of PRICED_PLAN_IDS) {
        const price = optionalNumber(p.planPrices?.[id], 0.01, 10000, { whole: false });
        if (price.error) return { error: `${planById(id).name}: enter a price from $0.01 to $10,000 (or leave it empty for the default)` };
        planPrices[id] = price.value;
    }
    const coursePrices = {};
    for (const id of Object.keys(BASE_COURSE_PRICES)) {
        const name = COURSE_NAMES[id];
        const price = optionalNumber(p.coursePrices?.[id], 0, 10000, { whole: false });
        if (price.error) return { error: `${name}: enter a price from $0 to $10,000 (or leave it empty for the default)` };
        coursePrices[id] = price.value;
    }
    const checks = {
        trialDays: [1, 60, "Free trial: 1 to 60 days"], trialDailyVideos: [1, 100, "Free trial: 1 to 100 videos a day"], maxDevices: [1, 10, "Devices per account: 1 to 10"]
    };
    const values = {};
    for (const [key, [min, max, message]] of Object.entries(checks)) {
        const n = optionalNumber(p[key], min, max);
        if (n.error) return { error: message };
        values[key] = n.value;
    }
    const idleMinutes = whole(p.idleMinutes ?? 0, 0, 1440);
    if (idleMinutes === null || (idleMinutes > 0 && idleMinutes < 5)) return { error: "Auto sign-out: 5 to 1440 minutes (0 = off)" };
    const inactiveDays = whole(p.inactiveDays ?? 0, 0, 365);
    if (inactiveDays === null) return { error: "Unused devices: 0 to 365 days (0 = never)" };
    return { platform: { ...current, defaultLanguage: p.defaultLanguage, currency: "USD", disabledPayments, planPrices, coursePrices, ...values, idleMinutes, inactiveDays } };
};

// GET /api/online/settings (admins and teachers — teachers need the attendance rules)
export const get_settings = async (req, res) => res.json({ success: true, data: publicSettings() });

const whole = (value, min, max) => {
    const n = Number(value);
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

// PUT /api/online/settings (admins)
export const update_settings = async (req, res) => {
    const a = req.body.attendance || {}, n = req.body.notifications || {}, p = req.body.program || {};
    const attendance = {
        lateAfterMinutes: whole(a.lateAfterMinutes, 1, 120),
        lateWeight: [1, 0.5].includes(Number(a.lateWeight)) ? Number(a.lateWeight) : null,
        excusedLimit: whole(a.excusedLimit, 0, 50),
        lowThreshold: whole(a.lowThreshold, 1, 100),
        activeWindowDays: whole(a.activeWindowDays, 1, 90),
        absenceAlertAfter: whole(a.absenceAlertAfter, 0, 20),
        emailAbsentStudents: a.emailAbsentStudents === true
    };
    const problems = {
        lateAfterMinutes: "Late after: 1 to 120 minutes", lateWeight: "Choose how late arrivals count", excusedLimit: "Excused limit: 0 to 50",
        lowThreshold: "Low attendance: 1 to 100%", activeWindowDays: "Active window: 1 to 90 days", absenceAlertAfter: "Absence alert: 0 to 20 classes"
    };
    const bad = Object.keys(problems).find((k) => attendance[k] === null);
    if (bad) return res.status(400).json({ success: false, message: problems[bad] });
    const supportEmail = text(p.supportEmail, 120);
    if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) return res.status(400).json({ success: false, message: "Enter a valid support email" });
    const supportWhatsapp = text(p.supportWhatsapp, 20);
    if (supportWhatsapp && !/^\+?[0-9\s-]{7,20}$/.test(supportWhatsapp)) return res.status(400).json({ success: false, message: "Enter a valid WhatsApp number" });
    const defaultCapacity = whole(p.defaultCapacity ?? 0, 0, 10000);
    if (defaultCapacity === null) return res.status(400).json({ success: false, message: "Default capacity must be a whole number (0 = no limit)" });
    // Academy-wide settings are optional in the request; when missing they stay as they are
    const platform = req.body.platform ? readPlatform(req.body.platform) : null;
    if (platform?.error) return res.status(400).json({ success: false, message: platform.error });
    try {
        await saveOnlineSettings({
            attendance,
            notifications: { emailStudents: n.emailStudents === true, emailTeachers: n.emailTeachers === true, newLessonAlerts: n.newLessonAlerts === true },
            program: { supportEmail, supportWhatsapp, defaultCapacity, classTimezone: text(p.classTimezone, 60) || "Somalia time (UTC+3)" },
            ...(platform && { platform: platform.platform })
        }, req.account._id);
        return res.json({ success: true, message: "Settings saved", data: publicSettings() });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- reports ----------

const rangeOf = (query) => {
    const to = DATE_RE.test(query.to || "") ? query.to : somaliDay();
    let from = DATE_RE.test(query.from || "") ? query.from : somaliDay(Date.now() - 29 * DAY);
    if (from > to) from = to;
    // Somalia days as instants: from 00:00 to 23:59:59 (UTC+3)
    return { from, to, start: new Date(`${from}T00:00:00+03:00`), end: new Date(new Date(`${to}T00:00:00+03:00`).getTime() + DAY - 1) };
};

// The Saturday that starts the school week of a "YYYY-MM-DD" day
const weekOf = (day) => {
    const d = new Date(`${day}T00:00:00Z`);
    return new Date(d.getTime() - ((d.getUTCDay() + 1) % 7) * DAY).toISOString().slice(0, 10);
};

const buildReport = async (req) => {
    const isAdmin = req.account.role === "admin";
    const { from, to, start, end } = rangeOf(req.query);
    const scope = { ...courseScope(req.account), ...(isId(req.query.course) && { _id: req.query.course }) };
    const { courses, rows } = await enrollmentRows(scope);
    const ids = courses.map((c) => c._id);
    const sessionMatch = { course: { $in: ids }, date: { $gte: from, $lte: to } };
    const rules = onlineSettings().attendance;

    const [appStatuses, appDaily, counts, daily, lessons, lessonDone, revenue, salaries] = await Promise.all([
        applicationTable.aggregate([{ $match: { course: { $in: ids }, createdAt: { $gte: start, $lte: end } } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
        applicationTable.aggregate([
            { $match: { course: { $in: ids }, createdAt: { $gte: start, $lte: end } } },
            { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "+03:00" } }, count: { $sum: 1 } } }
        ]),
        attendanceCounts(sessionMatch),
        attendanceTable.aggregate([
            { $match: sessionMatch }, { $unwind: "$records" },
            { $group: { _id: { date: "$date", status: "$records.status" }, count: { $sum: 1 } } }
        ]),
        onlineLessonTable.aggregate([{ $match: { course: { $in: ids }, visible: true } }, { $group: { _id: "$course", count: { $sum: 1 } } }]),
        lessonProgressTable.aggregate([{ $match: { course: { $in: ids }, completedAt: { $ne: null } } }, { $group: { _id: "$course", count: { $sum: 1 } } }]),
        isAdmin ? subscriptionTable.aggregate([
            { $addFields: { at: { $ifNull: ["$review.reviewedAt", "$updatedAt"] } } },
            { $match: { status: "active", plan: { $ne: "trial" }, amount: { $gt: 0 }, at: { $gte: start, $lte: end } } },
            { $group: { _id: { month: { $dateToString: { format: "%Y-%m", date: "$at", timezone: "+03:00" } }, method: "$payment.method", plan: "$plan" }, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]) : [],
        isAdmin ? teacherPaymentTable.aggregate([
            { $match: { status: "paid", paidAt: { $gte: start, $lte: end } } },
            { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$paidAt", timezone: "+03:00" } }, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]) : []
    ]);
    // Course fees and single courses bought in the period (admins), and learners online vs self-paced
    const [fees, learners, purchases] = isAdmin ? await Promise.all([
        applicationTable.aggregate([
            ...paidFeeRows({ course: { $in: ids } }), { $match: { paidAt: { $gte: start, $lte: end } } },
            { $group: { _id: { month: { $dateToString: { format: "%Y-%m", date: "$paidAt", timezone: "+03:00" } }, method: "$method" }, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]),
        learnerCounts(start, end, ids),
        coursePurchaseTable.aggregate([
            { $match: { status: "active", "review.reviewedAt": { $gte: start, $lte: end } } },
            { $group: { _id: { month: { $dateToString: { format: "%Y-%m", date: "$review.reviewedAt", timezone: "+03:00" } }, method: "$payment.method" }, total: { $sum: "$price" }, count: { $sum: 1 } } }
        ])
    ]) : [[], null, []];

    // Applications
    const applications = { total: 0, pending: 0, approved: 0, rejected: 0, withdrawn: 0, dropped: 0, completed: 0 };
    for (const { _id, count } of appStatuses) { applications[_id] = count; applications.total += count; }
    const appByDay = Object.fromEntries(appDaily.map((d) => [d._id, d.count]));

    // Attendance: totals, weekly trend, per course, low-attendance students
    const totals = { present: 0, absent: 0, late: 0, excused: 0 };
    const weeks = {};
    for (const { _id, count } of daily) {
        totals[_id.status] += count;
        const w = weekOf(_id.date);
        weeks[w] ??= { week: w, present: 0, absent: 0, late: 0, excused: 0, applications: 0 };
        weeks[w][_id.status] += count;
    }
    for (const [day, count] of Object.entries(appByDay)) {
        const w = weekOf(day);
        weeks[w] ??= { week: w, present: 0, absent: 0, late: 0, excused: 0, applications: 0 };
        weeks[w].applications += count;
    }
    const trend = [];
    for (let w = weekOf(from); w <= to; w = new Date(new Date(`${w}T00:00:00Z`).getTime() + 7 * DAY).toISOString().slice(0, 10)) {
        const x = weeks[w] || { week: w, present: 0, absent: 0, late: 0, excused: 0, applications: 0 };
        trend.push({ ...x, rate: rateOf(x) });
    }

    const byCourse = {};
    for (const [key, c] of Object.entries(counts)) {
        const course = key.split(":")[0];
        byCourse[course] ??= { present: 0, absent: 0, late: 0, excused: 0 };
        for (const s of Object.keys(totals)) byCourse[course][s] += c[s] || 0;
    }
    const studentsById = Object.fromEntries(rows.map((r) => [String(r.student._id), r.student]));
    const titles = Object.fromEntries(courses.map((c) => [String(c._id), c.title]));
    const lowAttendance = Object.entries(counts)
        .map(([key, c]) => {
            const [course, student] = key.split(":");
            return { course: titles[course], courseId: course, student: studentsById[student] || { _id: student, fullName: "Removed account" }, ...c, rate: rateOf(c, { perStudent: true }) };
        })
        .filter((r) => r.rate !== null && r.rate < rules.lowThreshold)
        .sort((a, b) => a.rate - b.rate)
        .slice(0, 50);

    // Courses: enrollment, completion, attendance and lesson progress
    const lessonMap = Object.fromEntries(lessons.map((l) => [String(l._id), l.count]));
    const doneMap = Object.fromEntries(lessonDone.map((l) => [String(l._id), l.count]));
    const courseRows = courses.map((c) => {
        const id = String(c._id);
        const mine = rows.filter((r) => String(r.course?._id) === id);
        const has = (g) => mine.filter((r) => r.groups.includes(g)).length;
        const enrolled = mine.filter((r) => ["approved", "completed"].includes(r.status)).length;
        const completed = has("completed"), dropped = has("dropped");
        const lessonCount = lessonMap[id] || 0;
        return {
            _id: c._id, title: c.title, capacity: c.capacity,
            applied: has("applied"), enrolled, ongoing: has("ongoing"), active: has("active"), completed, dropped,
            completion: completed + dropped ? Math.round((completed / (completed + dropped)) * 100) : null,
            attendance: rateOf(byCourse[id]),
            lessons: lessonCount,
            lessonProgress: lessonCount && enrolled ? Math.round(((doneMap[id] || 0) / (lessonCount * enrolled)) * 100) : null,
            // Course fees confirmed in the period (admins only)
            ...(isAdmin && {
                fees: mine.flatMap((r) => [...(r.fee?.status === "paid" ? [r.fee] : []), ...(r.feeHistory || []).filter((h) => h.status === "paid")])
                    .filter((f) => f.paidAt >= start && f.paidAt <= end).reduce((n, f) => n + (f.amount || 0), 0)
            })
        };
    }).sort((a, b) => b.enrolled - a.enrolled);

    // Active vs inactive (students in running courses)
    const distinct = (g) => new Set(rows.filter((r) => r.groups.includes(g)).map((r) => String(r.student._id)));
    const ongoing = distinct("ongoing"), active = distinct("active");
    const students = {
        enrolled: new Set(rows.filter((r) => ["approved", "completed"].includes(r.status)).map((r) => String(r.student._id))).size,
        ongoing: ongoing.size, active: active.size, inactive: [...ongoing].filter((id) => !active.has(id)).length,
        completed: distinct("completed").size, dropped: distinct("dropped").size
    };

    // Money (admins)
    let money = null;
    if (isAdmin) {
        const months = {};
        const methods = {}, plans = {};
        for (const { _id, total, count } of revenue) {
            months[_id.month] ??= { month: _id.month, revenue: 0, payments: 0, salaries: 0 };
            months[_id.month].revenue += total;
            months[_id.month].payments += count;
            const m = METHOD_NAMES[_id.method] || _id.method || "Other";
            methods[m] = (methods[m] || 0) + total;
            const p = planById(_id.plan)?.name || _id.plan;
            plans[p] = (plans[p] || 0) + total;
        }
        for (const { _id, total, count } of fees) {
            months[_id.month] ??= { month: _id.month, revenue: 0, payments: 0, salaries: 0 };
            months[_id.month].revenue += total;
            months[_id.month].payments += count;
            const m = FEE_METHOD_NAMES[_id.method] || METHOD_NAMES[_id.method] || "Other";
            methods[m] = (methods[m] || 0) + total;
            plans["Course fees"] = (plans["Course fees"] || 0) + total;
        }
        for (const { _id, total, count } of purchases) {
            months[_id.month] ??= { month: _id.month, revenue: 0, payments: 0, salaries: 0 };
            months[_id.month].revenue += total;
            months[_id.month].payments += count;
            const m = METHOD_NAMES[_id.method] || _id.method || "Other";
            methods[m] = (methods[m] || 0) + total;
            plans["Single courses"] = (plans["Single courses"] || 0) + total;
        }
        for (const { _id, total } of salaries) {
            months[_id] ??= { month: _id, revenue: 0, payments: 0, salaries: 0 };
            months[_id].salaries += total;
        }
        const feeTotal = fees.reduce((n, r) => n + r.total, 0);
        const courseTotal = purchases.reduce((n, r) => n + r.total, 0);
        const revenueTotal = revenue.reduce((n, r) => n + r.total, 0) + feeTotal + courseTotal;
        const salaryTotal = salaries.reduce((n, r) => n + r.total, 0);
        money = {
            revenue: revenueTotal, payments: [revenue, fees, purchases].flat().reduce((n, r) => n + r.count, 0), salaries: salaryTotal, net: revenueTotal - salaryTotal,
            planRevenue: revenueTotal - feeTotal - courseTotal, feeRevenue: feeTotal, courseRevenue: courseTotal,
            months: Object.values(months).sort((a, b) => a.month.localeCompare(b.month)),
            methods: Object.entries(methods).map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total),
            plans: Object.entries(plans).map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total)
        };
    }

    // Teachers (admins)
    let teachers = null;
    if (isAdmin) {
        const list = await userTable.find({ role: "teacher", status: "active" }, "fullName avatar teacher.specialization").lean();
        const perf = await performanceOf(list.map((t) => t._id));
        teachers = list.map((t) => ({ _id: t._id, fullName: t.fullName, avatar: t.avatar, specialization: t.teacher?.specialization, ...perf[String(t._id)], courses: perf[String(t._id)].courses.length }))
            .filter((t) => t.courses > 0).sort((a, b) => (b.attendance ?? -1) - (a.attendance ?? -1));
    }

    return {
        range: { from, to }, generatedAt: new Date(), scope: isAdmin ? "all" : "mine", rules: { lowThreshold: rules.lowThreshold, activeWindowDays: rules.activeWindowDays },
        applications, attendance: { ...totals, rate: rateOf(totals), sessions: await attendanceTable.countDocuments(sessionMatch) },
        trend, courses: courseRows, students, lowAttendance, money, teachers, learners
    };
};

// Online (scheduled classes) and self-paced (video courses with a plan) learners in the period — admins
const learnerCounts = async (start, end, courseIds) => {
    const inPeriod = { $gte: start, $lte: end };
    const [onlineNew, onlineEnrolled, selfPacedActive, selfPacedNew, plansSold, trials, paying, coursesSold] = await Promise.all([
        applicationTable.distinct("student", { course: { $in: courseIds }, status: { $in: ["approved", "completed", "dropped"] }, "review.reviewedAt": inPeriod }),
        applicationTable.distinct("student", { course: { $in: courseIds }, status: { $in: ["approved", "completed"] } }),
        progressTable.distinct("user", { updatedAt: inPeriod }),
        progressTable.distinct("user", { createdAt: inPeriod }),
        subscriptionTable.countDocuments({ status: "active", plan: { $ne: "trial" }, amount: { $gt: 0 }, "review.reviewedAt": inPeriod }),
        subscriptionTable.countDocuments({ plan: "trial", createdAt: inPeriod }),
        subscriptionTable.distinct("user", { status: "active", plan: { $ne: "trial" }, startsAt: { $lte: new Date() }, expiresAt: { $gt: new Date() } }),
        coursePurchaseTable.countDocuments({ status: "active", "review.reviewedAt": inPeriod })
    ]);
    const online = new Set(onlineEnrolled.map(String));
    return {
        online: { newEnrollments: onlineNew.length, enrolled: online.size },
        selfPaced: { active: selfPacedActive.length, started: selfPacedNew.length, plansSold, coursesSold, trials, payingNow: paying.length },
        both: selfPacedActive.filter((id) => online.has(String(id))).length
    };
};

// GET /api/online/reports?from&to&course
export const get_report = async (req, res) => {
    try {
        return res.json({ success: true, data: await buildReport(req) });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/my-report — a student's own profile, applications, fees and attendance.
export const get_my_report = async (req, res) => {
    try {
        const [account, applications] = await Promise.all([
            userTable.findById(req.account._id, "fullName firstName lastName email phone altPhone dateOfBirth gender nationality address city country student.studentId student.faculty student.department student.grade createdAt").lean(),
            applicationTable.find({ student: req.account._id }).sort({ createdAt: -1 })
                .populate("course", "title slug schedule price").select("-documents").lean()
        ]);
        const courseIds = applications.filter((a) => ["approved", "completed"].includes(a.status) && a.course?._id).map((a) => a.course._id);
        const counts = courseIds.length
            ? await attendanceCounts({ course: { $in: courseIds }, "records.student": req.account._id })
            : {};
        const attendance = Object.fromEntries(Object.entries(counts)
            .filter(([key]) => key.endsWith(`:${req.account._id}`))
            .map(([key, value]) => [key.split(":")[0], { ...value, rate: rateOf(value, { perStudent: true }) }]));
        return res.json({ success: true, data: { profile: account, applications, attendance } });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/reports/export.csv?from&to&course — one row per course
export const export_report = async (req, res) => {
    try {
        const report = await buildReport(req);
        return sendCsv(res, `online-report-${report.range.from}-to-${report.range.to}.csv`,
            ["Course", "Applied (waiting)", "Enrolled", "Ongoing", "Active", "Completed", "Dropped", "Completion %", "Attendance %", "Lessons", "Lesson progress %", "Fees collected (USD)"],
            report.courses.map((c) => [c.title, c.applied, c.enrolled, c.ongoing, c.active, c.completed, c.dropped, c.completion ?? "", c.attendance ?? "", c.lessons, c.lessonProgress ?? "", c.fees ?? ""]));
    } catch (error) {
        return serverError(res, error);
    }
};
