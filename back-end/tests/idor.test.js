// Other people's records (IDOR / broken access control): a teacher may only work on the courses they teach, a student
// only on their own enrollments, fees and work. Every request below is made by the wrong person and must be refused.
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import { ObjectId } from "mongodb";
import { startApp } from "./helpers.js";

let app;
const ids = {};
const who = {};
// Only "not signed in / not allowed / not found" count: a 400 could hide a missing ownership check behind a validation
// error. (Card payments are switched off in tests: that route answers 503 before it looks anything up.)
const refused = (res, label) => assert.ok([401, 403, 404].includes(res.status) || (res.status === 503 && label.endsWith("/card")),
    `${label}: expected 401/403/404, got ${res.status} ${JSON.stringify(res.data).slice(0, 200)}`);
const DAY = 86400000;
const QUESTIONS = [{ type: "mcq", text: "2 + 2?", options: ["3", "4"], answer: 1, points: 1, seconds: 20 }];

before(async () => {
    app = await startApp("idor");
    const tA = await app.createUser({ role: "teacher", program: "online" });
    const tB = await app.createUser({ role: "teacher", program: "online" });
    const oA = await app.createUser({ role: "teacher", program: "offline" });
    const oB = await app.createUser({ role: "teacher", program: "offline" });
    const sA = await app.createUser({ role: "student" });
    const sB = await app.createUser({ role: "student" });
    Object.assign(who, {
        teacherA: await app.signIn(tA.email), teacherB: await app.signIn(tB.email),
        offlineA: await app.signIn(oA.email), offlineB: await app.signIn(oB.email),
        studentA: await app.signIn(sA.email), studentB: await app.signIn(sB.email)
    });
    ids.studentA = String(sA._id);
    const now = new Date();
    const course = (title, teacher) => app.db.collection("online_courses").insertOne({ title, slug: title.toLowerCase().replace(/\s/g, "-"), teachers: [teacher], published: true, availability: "open", price: 20, approval: { status: "approved" }, createdAt: now, updatedAt: now });
    ids.courseA = String((await course("Course A", tA._id)).insertedId);
    ids.courseB = String((await course("Course B", tB._id)).insertedId);
    const enroll = (courseId, student, code) => app.db.collection("online_applications").insertOne({
        course: new ObjectId(courseId), student, status: "approved", code,
        fee: { status: "unpaid", amount: 20, paidAmount: 0, payments: [], refunds: [], period: { number: 1, start: now, end: new Date(now.getTime() + 30 * DAY) } }, createdAt: now, updatedAt: now
    });
    ids.appA = String((await enroll(ids.courseA, sA._id, "APP-A")).insertedId);
    ids.appB = String((await enroll(ids.courseB, sB._id, "APP-B")).insertedId);
    await app.db.collection("online_applications").updateOne({ code: "APP-A" }, { $set: { "fee.status": "paid", "fee.paidAmount": 20 } });

    const ok = (res, what) => { assert.ok(res.status < 300, `${what}: ${res.status} ${JSON.stringify(res.data)}`); return res.data.data; };
    ids.lessonA = ok(await app.call("POST", "/api/online/lessons", { cookie: who.teacherA, body: { course: ids.courseA, title: "Lesson A", visible: true } }), "lesson")._id;
    ids.quizA = ok(await app.call("POST", "/api/online/quizzes", { cookie: who.teacherA, body: { course: ids.courseA, title: "Quiz A", questions: QUESTIONS } }), "quiz")._id;
    ids.assignmentA = ok(await app.call("POST", "/api/online/assignments", { cookie: who.teacherA, body: { course: ids.courseA, title: "Homework A", startsAt: new Date(Date.now() - 60000), endsAt: new Date(Date.now() + DAY), questions: QUESTIONS } }), "assignment")._id;
    await app.call("POST", `/api/online/assignments/${ids.assignmentA}/status`, { cookie: who.teacherA, body: { status: "published" } });
    ids.offlineA = ok(await app.call("POST", "/api/offline/manage/courses", { cookie: who.offlineA, body: { title: "Design basics", category: "programming", level: "Beginner", color: "blue", price: 0, sections: [{ title: "Start", lessons: [{ title: "Tools" }] }] } }), "offline course")._id;
});
after(async () => { await app?.stop(); });

describe("a teacher cannot work on another teacher's course", () => {
    test("lessons, quizzes, assignments, course plan, students", async () => {
        const B = who.teacherB;
        const attempts = [
            ["PUT", `/api/online/lessons/${ids.lessonA}`, { title: "hacked" }],
            ["PATCH", `/api/online/lessons/${ids.lessonA}/visibility`, { visible: false }],
            ["DELETE", `/api/online/lessons/${ids.lessonA}`],
            ["GET", `/api/online/lessons/${ids.lessonA}/progress`],
            ["PUT", `/api/online/lessons/${ids.lessonA}/live`, { startsAt: new Date(Date.now() + DAY), durationMinutes: 60 }],
            ["PATCH", `/api/online/lessons/${ids.lessonA}/submissions/${ids.studentA}`, { grade: 100 }],
            ["GET", `/api/online/quizzes/${ids.quizA}`],
            ["PUT", `/api/online/quizzes/${ids.quizA}`, { title: "hacked", questions: QUESTIONS }],
            ["POST", `/api/online/quizzes/${ids.quizA}/control`, { action: "publish" }],
            ["GET", `/api/online/quizzes/${ids.quizA}/results`],
            ["DELETE", `/api/online/quizzes/${ids.quizA}`],
            ["GET", `/api/online/assignments/${ids.assignmentA}`],
            ["PUT", `/api/online/assignments/${ids.assignmentA}`, { title: "hacked" }],
            ["GET", `/api/online/assignments/${ids.assignmentA}/results`],
            ["POST", `/api/online/assignments/${ids.assignmentA}/status`, { status: "closed" }],
            ["DELETE", `/api/online/assignments/${ids.assignmentA}`],
            ["GET", `/api/online/teach/${ids.courseA}/plan`],
            ["PUT", `/api/online/teach/${ids.courseA}/plan`, { topics: [{ title: "x" }] }],
            ["POST", `/api/online/quizzes`, { course: ids.courseA, title: "Planted", questions: QUESTIONS }],
            ["POST", `/api/online/lessons`, { course: ids.courseA, title: "Planted" }],
            ["GET", `/api/online/students/${ids.studentA}`],
            ["POST", `/api/online/students/${ids.studentA}/message`, { subject: "hi", message: "hello there" }],
            ["POST", `/api/online/enrollments/${ids.appA}/complete`, {}],
            ["GET", `/api/online/forum/${ids.courseA}`]
        ];
        for (const [method, url, body] of attempts) refused(await app.call(method, url, { cookie: B, body }), `${method} ${url}`);
        // and nothing changed
        const quiz = await app.call("GET", `/api/online/quizzes/${ids.quizA}`, { cookie: who.teacherA });
        assert.equal(quiz.data.data.title, "Quiz A");
    });

    test("self-paced courses of another offline teacher", async () => {
        const B = who.offlineB;
        for (const [method, url, body] of [
            ["GET", `/api/offline/manage/courses/${ids.offlineA}`],
            ["PUT", `/api/offline/manage/courses/${ids.offlineA}`, { title: "hacked", category: "programming", level: "Beginner", color: "blue", price: 0, sections: [{ title: "Start", lessons: [{ title: "Tools" }] }] }],
            ["POST", `/api/offline/manage/courses/${ids.offlineA}/submit`, {}],
            ["DELETE", `/api/offline/manage/courses/${ids.offlineA}`]
        ]) refused(await app.call(method, url, { cookie: B, body }), `${method} ${url}`);
    });
});

describe("a student cannot reach another student's records", () => {
    test("fees, classroom, applications, assignments, quizzes, plans", async () => {
        const B = who.studentB;
        const attempts = [
            ["GET", `/api/online/fees/${ids.appA}`],
            ["POST", `/api/online/fees/${ids.appA}/pay`, { method: "evc", phone: "612345678", paidAt: new Date().toISOString(), amountPaid: 20 }],
            ["DELETE", `/api/online/fees/${ids.appA}/pay`],
            ["POST", `/api/online/fees/${ids.appA}/card`, {}],
            ["DELETE", `/api/online/my-applications/${ids.appA}`],
            ["GET", `/api/online/classroom/${ids.courseA}`],
            ["GET", `/api/online/classroom/${ids.courseA}/assessments`],
            ["POST", `/api/online/classroom/lessons/${ids.lessonA}/open`, {}],
            ["POST", `/api/online/classroom/lessons/${ids.lessonA}/complete`, {}],
            ["GET", `/api/online/assignments/${ids.assignmentA}/me`],
            ["POST", `/api/online/assignments/${ids.assignmentA}/start`, {}],
            ["GET", `/api/online/quizzes/${ids.quizA}/live`],
            ["GET", `/api/online/forum/${ids.courseA}`],
            ["PUT", `/api/online/classroom/${ids.courseA}/feedback`, { rating: 1, comment: "planted review" }]
        ];
        for (const [method, url, body] of attempts) refused(await app.call(method, url, { cookie: B, body }), `${method} ${url}`);
    });

    test("students and teachers never reach staff or admin money routes", async () => {
        for (const cookie of [who.studentA, who.teacherA]) {
            for (const [method, url, body] of [
                ["GET", "/api/online/fees"], ["PATCH", `/api/online/fees/${ids.appB}`, { decision: "approve" }],
                ["POST", `/api/online/fees/${ids.appB}/record`, { method: "cash", amount: 20 }], ["POST", `/api/online/fees/${ids.appB}/waive`, { note: "free" }],
                ["POST", `/api/online/fees/${ids.appB}/refund`, { amount: 1, method: "cash", reason: "x x x" }],
                ["GET", "/api/admin/finance"], ["POST", "/api/admin/finance/transactions", { type: "income", category: "donation", title: "x", amount: 1, occurredAt: "2026-01-01" }],
                ["GET", "/api/online/teacher-payments"], ["PUT", "/api/online/teacher-payments", { teacher: ids.studentA, month: "2026-01", status: "paid", amount: 1, method: "cash" }],
                ["GET", "/api/admin/payments"], ["GET", `/api/admin/finance/students/${ids.studentA}`]
            ]) refused(await app.call(method, url, { cookie, body }), `${method} ${url}`);
        }
    });

    test("student records, private documents and certificates", async () => {
        for (const [cookie, label] of [[who.studentB, "student"], [who.offlineB, "offline teacher"]]) {
            for (const [method, url, body] of [
                ["GET", `/api/online/students/${ids.studentA}`],
                ["GET", `/api/admin/documents/00000000-0000-0000-0000-000000000000.pdf`],
                ["GET", `/api/online/applications/${ids.appA}/documents/00000000-0000-0000-0000-000000000000.pdf`],
                ["GET", "/api/admin/users"],
                ["PATCH", `/api/admin/users/${ids.studentA}/status`, { status: "suspended" }],
                ["PATCH", `/api/admin/users/${ids.studentA}/role`, { role: "admin" }]
            ]) refused(await app.call(method, url, { cookie, body }), `${label}: ${method} ${url}`);
        }
        // a certificate for a course the student has not completed (or bought) is refused, never issued
        const cert = await app.call("POST", "/api/certificates/reactjs", { cookie: who.studentB });
        assert.ok([400, 403, 404].includes(cert.status), `certificate: ${cert.status}`);
        assert.equal(await app.db.collection("certificates").countDocuments({}), 0);
    });

    test("a student cannot see the answers of a quiz", async () => {
        await app.call("POST", `/api/online/quizzes/${ids.quizA}/control`, { cookie: who.teacherA, body: { action: "publish" } });
        refused(await app.call("GET", `/api/online/quizzes/${ids.quizA}`, { cookie: who.studentA }), "student opens the staff quiz");
        refused(await app.call("GET", `/api/online/quizzes/${ids.quizA}/results`, { cookie: who.studentA }), "student opens quiz results");
    });
});
