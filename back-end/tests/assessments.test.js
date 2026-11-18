// Quizzes (live, synchronized, one question at a time) and assignments (each student at their own pace)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";
import { phaseAt } from "../utils/quizClock.js";
import { ObjectId } from "mongodb";

// ---------- the quiz clock ----------

const T0 = Date.parse("2026-11-18T10:00:00Z");
const clockQuiz = (live) => ({ status: "live", gapSeconds: 5, questions: [{ seconds: 20 }, { seconds: 10 }], live: { firstAt: new Date(T0), pausedMs: 0, ...live } });

test("the quiz clock: get ready, question, countdown, question, done", () => {
    const q = clockQuiz();
    assert.deepEqual(phaseAt(q, T0 - 1000), { type: "prep", endsAt: T0 });
    assert.deepEqual(phaseAt(q, T0 + 1000), { type: "question", index: 0, startsAt: T0, endsAt: T0 + 20000 });
    assert.deepEqual(phaseAt(q, T0 + 21000), { type: "gap", index: 1, endsAt: T0 + 25000 });
    assert.deepEqual(phaseAt(q, T0 + 26000), { type: "question", index: 1, startsAt: T0 + 25000, endsAt: T0 + 35000 });
    assert.equal(phaseAt(q, T0 + 35000).type, "done");
    assert.equal(phaseAt({ ...q, status: "ready" }, T0).type, "waiting");
});

test("the quiz clock: a pause freezes the timer and pushes everything later", () => {
    const paused = clockQuiz({ pausedAt: new Date(T0 + 5000) });
    const p = phaseAt(paused, T0 + 60000);
    assert.equal(p.type, "paused");
    assert.equal(p.at.index, 0);
    assert.equal(p.at.leftMs, 15000, "15 of the 20 seconds were left");
    // resumed after 60 s with a 3 s "resuming" countdown: 58 s paused in all
    const resumed = clockQuiz({ pausedMs: 58000, resumeAt: new Date(T0 + 63000) });
    assert.equal(phaseAt(resumed, T0 + 62000).type, "resuming");
    const after = phaseAt(resumed, T0 + 63000);
    assert.equal(after.type, "question");
    assert.equal(after.endsAt - (T0 + 63000), 15000, "the same 15 seconds are left");
});

// ---------- the API ----------

let app, teacher, student, outsider, studentId, courseId;
before(async () => {
    app = await startApp("assessments");
    const t = await app.createUser({ role: "teacher", program: "online" });
    const s = await app.createUser({ role: "student" });
    studentId = s._id;
    teacher = await app.signIn(t.email);
    student = await app.signIn(s.email);
    outsider = await app.signIn((await app.createUser({ role: "student" })).email);
    courseId = (await app.db.collection("online_courses").insertOne({ title: "React Native", slug: "rn-tests", teachers: [t._id], published: true, availability: "open", price: 0, approval: { status: "approved" }, createdAt: new Date(), updatedAt: new Date() })).insertedId;
    await app.db.collection("online_applications").insertOne({ course: courseId, student: s._id, status: "approved", code: "APP-T-1", createdAt: new Date(), updatedAt: new Date() });
});
after(async () => { await app?.stop(); });

const QUESTIONS = [
    { type: "mcq", text: "2 + 2?", options: ["3", "4", "", "5"], answer: 1, points: 3, seconds: 20 },
    { type: "tf", text: "React Native builds mobile apps", answer: 0, points: 2, seconds: 10 }
];

test("a live quiz: draft hidden, start together, one answer per question, results at the end", async () => {
    const made = await app.call("POST", "/api/online/quizzes", { cookie: teacher, body: { course: String(courseId), title: "Week 1 quiz", prepSeconds: 10, gapSeconds: 3, questions: QUESTIONS } });
    assert.equal(made.status, 201, JSON.stringify(made.data));
    const id = made.data.data._id;
    assert.equal(made.data.data.totalPoints, 5);
    const full = await app.call("GET", `/api/online/quizzes/${id}`, { cookie: teacher });
    assert.deepEqual(full.data.data.questions[0].options, ["3", "4", "5"], "blank answer dropped");
    assert.equal(full.data.data.questions[0].answer, 1, "still the right one");

    assert.equal((await app.call("GET", `/api/online/quizzes/${id}/live`, { cookie: student })).status, 404, "a draft is hidden");
    assert.equal((await app.call("POST", `/api/online/quizzes/${id}/control`, { cookie: teacher, body: { action: "publish" } })).status, 200);
    const waiting = await app.call("GET", `/api/online/quizzes/${id}/live`, { cookie: student });
    assert.equal(waiting.data.data.phase.type, "waiting");
    assert.equal((await app.call("GET", `/api/online/quizzes/${id}/live`, { cookie: outsider })).status, 404, "not in the course");

    const started = await app.call("POST", `/api/online/quizzes/${id}/control`, { cookie: teacher, body: { action: "start" } });
    assert.equal(started.status, 200, JSON.stringify(started.data));
    assert.equal((await app.call("GET", `/api/online/quizzes/${id}/live`, { cookie: student })).data.data.phase.type, "prep");
    assert.equal((await app.call("PUT", `/api/online/quizzes/${id}`, { cookie: teacher, body: { title: "x", questions: QUESTIONS } })).status, 400, "no changes once started");

    // jump the clock: question 1 opened a second ago
    await app.db.collection("online_quizzes").updateOne({ _id: new ObjectId(id) }, { $set: { "live.firstAt": new Date(Date.now() - 1000) } });
    const open = await app.call("GET", `/api/online/quizzes/${id}/live`, { cookie: student });
    assert.equal(open.data.data.phase.type, "question");
    assert.equal(open.data.data.question.text, "2 + 2?");
    assert.equal(open.data.data.question.answer, undefined, "the correct answer is not sent to students");
    assert.equal((await app.call("GET", `/api/online/quizzes/${id}/live`, { cookie: teacher })).data.data.question.answer, 1, "staff see it");

    assert.equal((await app.call("POST", `/api/online/quizzes/${id}/answer`, { cookie: student, body: { question: 1, choice: 0 } })).data.code, "QUESTION_CLOSED", "not open yet");
    assert.equal((await app.call("POST", `/api/online/quizzes/${id}/answer`, { cookie: student, body: { question: 0, choice: 1 } })).status, 200);
    const again = await app.call("POST", `/api/online/quizzes/${id}/answer`, { cookie: student, body: { question: 0, choice: 0 } });
    assert.equal(again.data.code, "ALREADY_ANSWERED", `no second answer: ${again.status} ${JSON.stringify(again.data)}`);
    const room = await app.call("GET", `/api/online/quizzes/${id}/live`, { cookie: teacher });
    assert.deepEqual(room.data.data.room, { students: 1, connected: 1, answered: 1 });

    // pause stops answering; stop ends it and the student sees the result
    assert.equal((await app.call("POST", `/api/online/quizzes/${id}/control`, { cookie: teacher, body: { action: "pause" } })).status, 200);
    assert.equal((await app.call("GET", `/api/online/quizzes/${id}/live`, { cookie: student })).data.data.phase.type, "paused");
    assert.equal((await app.call("POST", `/api/online/quizzes/${id}/control`, { cookie: teacher, body: { action: "stop" } })).status, 200);
    const end = await app.call("GET", `/api/online/quizzes/${id}/live`, { cookie: student });
    assert.equal(end.data.data.phase.type, "done");
    assert.equal(end.data.data.mine.score, 3);
    assert.deepEqual(end.data.data.review.map((r) => [r.choice, r.correct, r.earned]), [[1, true, 3], [null, false, 0]]);

    const results = await app.call("GET", `/api/online/quizzes/${id}/results`, { cookie: teacher });
    assert.equal(results.data.data.rows[0].score, 3);
    const list = await app.call("GET", `/api/online/classroom/${courseId}/assessments`, { cookie: student });
    assert.deepEqual([list.data.data.quizzes[0].state, list.data.data.quizzes[0].score], ["finished", 3]);
});

const DAY = 24 * 3600000;
test("assignments: open between a start and an end time, answers change until handed in, handed in at the end time", async () => {
    const bad = await app.call("POST", "/api/online/assignments", { cookie: teacher, body: { course: String(courseId), title: "Backwards", startsAt: new Date(Date.now() + DAY), endsAt: new Date(), questions: QUESTIONS } });
    assert.equal(bad.status, 400, "the end must be after the start");
    const made = await app.call("POST", "/api/online/assignments", { cookie: teacher, body: { course: String(courseId), title: "Homework 1", startsAt: new Date(Date.now() - 60000), endsAt: new Date(Date.now() + 2 * DAY), questions: QUESTIONS } });
    assert.equal(made.status, 201, JSON.stringify(made.data));
    const id = made.data.data._id;
    assert.equal((await app.call("GET", `/api/online/assignments/${id}/me`, { cookie: student })).status, 404, "draft hidden");
    assert.equal((await app.call("POST", `/api/online/assignments/${id}/status`, { cookie: teacher, body: { status: "published" } })).status, 200);

    const fresh = await app.call("GET", `/api/online/assignments/${id}/me`, { cookie: student });
    assert.equal(fresh.data.data.state, "new");
    assert.equal(fresh.data.data.questions, undefined, "questions only after Start");
    const started = await app.call("POST", `/api/online/assignments/${id}/start`, { cookie: student });
    assert.equal(started.data.data.state, "working");
    assert.ok(started.data.data.deadlineAt);
    assert.equal(started.data.data.questions[0].answer, undefined, "no answers while working");

    assert.equal((await app.call("PUT", `/api/online/assignments/${id}/answers`, { cookie: student, body: { answers: [{ q: 0, choice: 0 }, { q: 1, choice: 0 }] } })).status, 200);
    // change of mind on question 1, then hand in
    const handed = await app.call("POST", `/api/online/assignments/${id}/submit`, { cookie: student, body: { answers: [{ q: 0, choice: 1 }, { q: 1, choice: 0 }] } });
    assert.equal(handed.status, 200, JSON.stringify(handed.data));
    assert.deepEqual([handed.data.data.state, handed.data.data.score, handed.data.data.total], ["submitted", 5, 5]);
    assert.equal((await app.call("PUT", `/api/online/assignments/${id}/answers`, { cookie: student, body: { answers: [] } })).data.code, "SUBMITTED");

    // a second one: time runs out
    // not open yet: visible, but cannot be started
    const later = await app.call("POST", "/api/online/assignments", { cookie: teacher, body: { course: String(courseId), title: "Next week", startsAt: new Date(Date.now() + 3 * DAY), endsAt: new Date(Date.now() + 5 * DAY), questions: QUESTIONS } });
    await app.call("POST", `/api/online/assignments/${later.data.data._id}/status`, { cookie: teacher, body: { status: "published" } });
    assert.equal((await app.call("POST", `/api/online/assignments/${later.data.data._id}/start`, { cookie: student })).status, 400);
    const board = await app.call("GET", `/api/online/classroom/${courseId}/assessments`, { cookie: student });
    assert.equal(board.data.data.assignments.find((a) => a.title === "Next week").state, "upcoming");

    // a second one: the end time passes while the student is still working
    const timed = await app.call("POST", "/api/online/assignments", { cookie: teacher, body: { course: String(courseId), title: "Speed test", endsAt: new Date(Date.now() + DAY), questions: QUESTIONS } });
    const tid = timed.data.data._id;
    await app.call("POST", `/api/online/assignments/${tid}/status`, { cookie: teacher, body: { status: "published" } });
    await app.call("POST", `/api/online/assignments/${tid}/start`, { cookie: student });
    await app.call("PUT", `/api/online/assignments/${tid}/answers`, { cookie: student, body: { answers: [{ q: 1, choice: 0 }] } });
    await app.db.collection("online_assignments").updateOne({ _id: new ObjectId(tid) }, { $set: { endsAt: new Date(Date.now() - 60000) } });
    const late = await app.call("GET", `/api/online/assignments/${tid}/me`, { cookie: student });
    assert.deepEqual([late.data.data.state, late.data.data.autoSubmitted, late.data.data.score], ["submitted", true, 2]);

    const results = await app.call("GET", `/api/online/assignments/${tid}/results`, { cookie: teacher });
    assert.deepEqual([results.data.data.rows[0].state, results.data.data.rows[0].score, results.data.data.rows[0].autoSubmitted], ["submitted", 2, true]);
});

test("assignments without an end time: 'no continuing later' hands in on return", async () => {
    const made = await app.call("POST", "/api/online/assignments", { cookie: teacher, body: { course: String(courseId), title: "One sitting", allowResume: false, questions: QUESTIONS } });
    const id = made.data.data._id;
    await app.call("POST", `/api/online/assignments/${id}/status`, { cookie: teacher, body: { status: "published" } });
    const started = await app.call("POST", `/api/online/assignments/${id}/start`, { cookie: student });
    assert.equal(started.data.data.deadlineAt, null);
    await app.call("PUT", `/api/online/assignments/${id}/answers`, { cookie: student, body: { answers: [{ q: 0, choice: 1 }] } });
    const back = await app.call("GET", `/api/online/assignments/${id}/me?reopen=1`, { cookie: student });
    assert.deepEqual([back.data.data.state, back.data.data.autoSubmitted, back.data.data.score], ["submitted", true, 3]);
});
