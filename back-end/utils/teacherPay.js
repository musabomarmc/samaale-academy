import applicationTable from "../models/application.model.js";
import onlineCourseTable from "../models/onlineCourse.model.js";
import { paidFeeRows } from "../controllers/onlineFees.controller.js";

/**
 * How an online teacher is paid. When an admin assigns a course, they choose how that course pays:
 *   salary  the course is covered by the teacher's monthly salary (teacher.salary), paid once a month
 *           however many courses they teach
 *   fixed   a set amount in USD every month for this course
 *   share   a percentage of the course fees students paid for this course in that month
 *           (10 students × $7 = $70 received; at 60% the teacher earns $42)
 * A month's pay = the salary (if any) + every fixed course + every share of that month's course income.
 * An assigned course with no choice recorded counts as "salary", which is how every course was paid before.
 */
export const PAY_TYPES = ["salary", "fixed", "share"];
const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const round = (n) => Math.round(Number(n || 0) * 100) / 100;

// Checks the admin's choices. `input` is [{ course, type, amount }]; returns { terms } or { error }.
export const readCoursePay = (input) => {
    const terms = [];
    for (const item of Array.isArray(input) ? input : []) {
        if (!isId(item?.course) || terms.some((t) => String(t.course) === String(item.course))) continue;
        const type = PAY_TYPES.includes(item.type) ? item.type : "salary";
        const amount = Number(item.amount || 0);
        if (type === "fixed" && !(amount > 0 && amount <= 100000)) return { error: "Enter the monthly amount for each course paid a fixed amount ($1 to $100,000)" };
        if (type === "share" && !(amount > 0 && amount <= 100)) return { error: "Enter a percentage between 1 and 100 for each course paid by percentage" };
        terms.push({ course: String(item.course), type, amount: type === "salary" ? 0 : round(amount) });
    }
    return { terms };
};

// The first and last instant of a calendar month in Somalia time (UTC+3)
const monthRange = (month) => {
    const [y, m] = month.split("-").map(Number);
    const offset = 3 * 3600000;
    return { start: new Date(Date.UTC(y, m - 1, 1) - offset), end: new Date(Date.UTC(y, m, 1) - offset) };
};

// Course fees received in a month, per course: { [courseId]: { income, payments, students } }
export const courseIncome = async (courseIds, month) => {
    if (!courseIds.length) return {};
    const { start, end } = monthRange(month);
    const rows = await applicationTable.aggregate([
        ...paidFeeRows({ course: { $in: courseIds } }),
        { $match: { paidAt: { $gte: start, $lt: end } } },
        { $group: { _id: "$course", income: { $sum: { $ifNull: ["$paidAmount", "$amount"] } }, payments: { $sum: 1 }, students: { $addToSet: "$student" } } }
    ]);
    return Object.fromEntries(rows.map((r) => [String(r._id), { income: round(r.income), payments: r.payments, students: r.students.length }]));
};

/**
 * What each teacher earns for a month, with the reason for every line:
 *   { [teacherId]: { salary, courses: [{ course, title, type, amount, income, students, earned }], total } }
 * `teachers` are lean users with teacher.salary and teacher.coursePay.
 */
export const payFor = async (teachers, month) => {
    const ids = teachers.map((t) => t._id);
    const courses = await onlineCourseTable.find({ teachers: { $in: ids } }, "title teachers").lean();
    const shared = courses.filter((c) => teachers.some((t) => (t.teacher?.coursePay || []).some((p) => p.type === "share" && String(p.course) === String(c._id))));
    const income = await courseIncome(shared.map((c) => c._id), month);

    const result = {};
    for (const t of teachers) {
        const terms = t.teacher?.coursePay || [];
        const salary = round(t.teacher?.salary);
        const lines = courses.filter((c) => c.teachers.some((x) => String(x) === String(t._id))).map((c) => {
            const term = terms.find((p) => String(p.course) === String(c._id));
            const type = term?.type || "salary";
            const amount = type === "salary" ? 0 : Number(term.amount || 0);
            const got = income[String(c._id)] || { income: 0, students: 0 };
            const earned = type === "fixed" ? amount : type === "share" ? round((got.income * amount) / 100) : 0;
            return { course: c._id, title: c.title, type, amount, ...(type === "share" ? { income: got.income, students: got.students } : {}), earned };
        });
        result[String(t._id)] = { salary, courses: lines, total: round(salary + lines.reduce((n, l) => n + l.earned, 0)) };
    }
    return result;
};
