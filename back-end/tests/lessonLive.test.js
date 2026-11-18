// A live class is part of a lesson: scheduled from the lesson, shown in the lesson, never on its own
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app, teacher, student, other, courseId, lessonId;
before(async () => {
    app = await startApp("lesson-live");
    const t = await app.createUser({ role: "teacher", program: "online" });
    const s = await app.createUser({ role: "student" });
    teacher = await app.signIn(t.email);
    student = await app.signIn(s.email);
    other = await app.signIn((await app.createUser({ role: "teacher", program: "online" })).email);
    courseId = (await app.db.collection("online_courses").insertOne({ title: "React Native", slug: "rn-live", teachers: [t._id], published: true, availability: "open", price: 0, approval: { status: "approved" }, createdAt: new Date(), updatedAt: new Date() })).insertedId;
    await app.db.collection("online_applications").insertOne({ course: courseId, student: s._id, status: "approved", code: "APP-L-1", createdAt: new Date(), updatedAt: new Date() });
    const made = await app.call("POST", "/api/online/lessons", { cookie: teacher, body: { course: String(courseId), title: "Navigation", visible: true } });
    lessonId = made.data.data._id;
});
after(async () => { await app?.stop(); });

// Tomorrow at 18:00 Somalia time
const tomorrow = () => new Date(Date.now() + 3 * 3600000 + 86400000).toISOString().slice(0, 10);

test("there is no standalone live class any more", async () => {
    const res = await app.call("POST", "/api/online/live", { cookie: teacher, body: { course: String(courseId), title: "Alone", date: tomorrow(), time: "18:00", platform: "samaale" } });
    assert.equal(res.status, 404);
});

test("a lesson gets one live class: scheduled, moved, cancelled, removed, and shown in the lesson", async () => {
    const url = `/api/online/lessons/${lessonId}/live`;
    assert.equal((await app.call("PUT", url, { cookie: other, body: { date: tomorrow(), time: "18:00", platform: "samaale" } })).status, 404, "not their course");

    const made = await app.call("PUT", url, { cookie: teacher, body: { date: tomorrow(), time: "18:00", durationMinutes: 90, platform: "samaale" } });
    assert.equal(made.status, 201, JSON.stringify(made.data));
    assert.equal(made.data.data.title, "Navigation", "named after the lesson");
    assert.equal(made.data.data.lesson, lessonId);

    // the same lesson keeps one live class: a second save changes it
    const moved = await app.call("PUT", url, { cookie: teacher, body: { date: tomorrow(), time: "19:30", durationMinutes: 60, platform: "samaale" } });
    assert.equal(moved.status, 200, JSON.stringify(moved.data));
    assert.equal(await app.db.collection("online_live_classes").countDocuments(), 1);

    // the teacher's lesson list and the student's classroom show it inside the lesson, with the server time
    const lessons = await app.call("GET", `/api/online/lessons?course=${courseId}`, { cookie: teacher });
    assert.equal(lessons.data.data[0].live.durationMinutes, 60);
    assert.ok(lessons.data.serverNow);
    const room = await app.call("GET", `/api/online/classroom/${courseId}`, { cookie: student });
    assert.equal(room.status, 200, JSON.stringify(room.data));
    const live = room.data.data.lessons[0].live;
    assert.equal(live.state, "upcoming");
    assert.equal(live.joinUrl, undefined, "no link before it opens");
    assert.ok(room.data.data.serverNow);
    assert.equal((await app.call("POST", `/api/online/classroom/live/${live._id}/join`, { cookie: student })).data.code, "NOT_OPEN");

    assert.equal((await app.call("POST", `${url}/cancel`, { cookie: teacher, body: { cancelled: true } })).data.data.cancelled, true);
    assert.equal((await app.call("POST", `${url}/cancel`, { cookie: teacher, body: { cancelled: false } })).data.data.cancelled, false);
    assert.equal((await app.call("PUT", url, { cookie: teacher, body: { date: "2020-01-01", time: "10:00", platform: "samaale" } })).status, 400, "not in the past");

    assert.equal((await app.call("DELETE", url, { cookie: teacher })).status, 200);
    assert.equal((await app.call("GET", `/api/online/lessons?course=${courseId}`, { cookie: teacher })).data.data[0].live, null);
});

test("deleting a lesson removes its live class", async () => {
    await app.call("PUT", `/api/online/lessons/${lessonId}/live`, { cookie: teacher, body: { date: tomorrow(), time: "18:00", platform: "samaale" } });
    assert.equal(await app.db.collection("online_live_classes").countDocuments(), 1);
    assert.equal((await app.call("DELETE", `/api/online/lessons/${lessonId}`, { cookie: teacher })).status, 200);
    assert.equal(await app.db.collection("online_live_classes").countDocuments(), 0);
});
