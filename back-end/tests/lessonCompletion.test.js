// A lesson is only marked done after the learner really opened it (through the access check) and spent enough time on
// it, so certificates cannot be earned by calling the API. Online classroom lessons must be opened before "watched".
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { startApp } from "./helpers.js";

let app, owner, ownerUser, stranger, teacher;
const COURSE = "cert-course";
before(async () => {
    app = await startApp("lesson-completion", {}, (db) => db.collection("offline_courses").insertOne({
        slug: COURSE, title: "Certificate Course", status: "published", price: 8, createdBy: new mongoose.Types.ObjectId(),
        sections: [{ id: "s1", title: "Start", lessons: [{ id: "l1", title: "First" }, { id: "l2", title: "Second" }] }]
    }));
    ownerUser = await app.createUser({ role: "student" });
    owner = await app.signIn(ownerUser.email);
    stranger = await app.signIn((await app.createUser({ role: "student" })).email);
    // the owner bought the course
    await app.db.collection("course_purchases").insertOne({ user: ownerUser._id, course: COURSE, price: 8, status: "active", payment: { method: "evc", amountPaid: 8 }, review: { reviewedAt: new Date() }, createdAt: new Date(), updatedAt: new Date() });
    teacher = await app.createUser({ role: "teacher", program: "online" });
});
after(async () => { await app?.stop(); });

const open = (cookie, lessonId) => app.call("POST", "/api/subscription/access", { cookie, body: { course: COURSE, lessonId } });
const complete = (cookie, lessonId) => app.call("POST", `/api/progress/${COURSE}/lessons/${lessonId}`, { cookie });
// moves the "opened" time back, as if the learner had been on the lesson that long
const spend = (userId, lessonId, seconds) => app.db.collection("progresses").updateOne({ user: userId, course: COURSE }, { $set: { [`opened.${lessonId}`]: new Date(Date.now() - seconds * 1000) } });

describe("self-paced lessons and certificates", () => {
    test("a lesson never opened cannot be marked done; a learner without access cannot open it", async () => {
        assert.equal((await complete(owner, "l1")).data.code, "LESSON_NOT_OPENED");
        const denied = await open(stranger, "l1");
        assert.equal(denied.data.allowed, false);
        const res = await complete(stranger, "l1");
        assert.equal(res.status, 403);
        assert.equal(res.data.code, "LESSON_NOT_OPENED");
    });

    test("opened a moment ago: too soon; after enough time: done", async () => {
        assert.equal((await open(owner, "l1")).data.allowed, true);
        const soon = await complete(owner, "l1");
        assert.equal(soon.status, 409);
        assert.equal(soon.data.code, "TOO_SOON");
        assert.ok(soon.data.secondsLeft > 0 && soon.data.secondsLeft <= 20);
        await spend(ownerUser._id, "l1", 25);
        const done = await complete(owner, "l1");
        assert.equal(done.status, 200, JSON.stringify(done.data));
        assert.deepEqual(done.data.data.completedLessons, ["l1"]);
        // opening it again later does not move the first-opened time
        await open(owner, "l1");
        assert.equal((await complete(owner, "l1")).status, 200);
    });

    test("a lesson with a video needs half of the video's length", async () => {
        await app.db.collection("course_videos").insertOne({ course: COURSE, lessonId: "l2", lessonTitle: "Second", status: "approved", file: { filename: "00000000-0000-0000-0000-000000000000.mp4", originalName: "v.mp4", size: 1, mimeType: "video/mp4", durationSeconds: 600 }, createdAt: new Date(), updatedAt: new Date() });
        await open(owner, "l2");
        await spend(ownerUser._id, "l2", 100);
        const early = await complete(owner, "l2");
        assert.equal(early.data.code, "TOO_SOON");
        assert.ok(early.data.secondsLeft > 150 && early.data.secondsLeft <= 200, `left ${early.data.secondsLeft}`);
        await spend(ownerUser._id, "l2", 310);
        assert.equal((await complete(owner, "l2")).status, 200);
    });

    test("the certificate needs every lesson really completed", async () => {
        const learner = await app.createUser({ role: "student" });
        const cookie = await app.signIn(learner.email);
        await app.db.collection("course_purchases").insertOne({ user: learner._id, course: COURSE, price: 8, status: "active", payment: { method: "evc", amountPaid: 8 }, review: { reviewedAt: new Date() }, createdAt: new Date(), updatedAt: new Date() });
        // the old trick: call "complete" for every lesson straight away
        for (const id of ["l1", "l2"]) assert.notEqual((await complete(cookie, id)).status, 200);
        assert.equal((await app.call("POST", `/api/certificates/${COURSE}`, { cookie })).status, 400);
        // the owner who really went through both lessons gets it
        const cert = await app.call("POST", `/api/certificates/${COURSE}`, { cookie: owner });
        assert.ok(cert.status < 300, JSON.stringify(cert.data));
    });
});

describe("online classroom lessons", () => {
    test("a lesson must be opened before it is marked watched", async () => {
        const tCookie = await app.signIn(teacher.email);
        const now = new Date();
        const courseId = (await app.db.collection("online_courses").insertOne({ title: "Classroom", slug: "classroom-done", teachers: [teacher._id], published: true, availability: "open", price: 0, approval: { status: "approved" }, createdAt: now, updatedAt: now })).insertedId;
        await app.db.collection("online_applications").insertOne({ course: courseId, student: ownerUser._id, status: "approved", code: "APP-DONE-1", createdAt: now, updatedAt: now });
        const lesson = await app.call("POST", "/api/online/lessons", { cookie: tCookie, body: { course: String(courseId), title: "Week 1", visible: true } });
        const id = lesson.data.data._id;
        const early = await app.call("POST", `/api/online/classroom/lessons/${id}/complete`, { cookie: owner, body: {} });
        assert.equal(early.data.code, "LESSON_NOT_OPENED");
        await app.call("POST", `/api/online/classroom/lessons/${id}/open`, { cookie: owner, body: {} });
        assert.equal((await app.call("POST", `/api/online/classroom/lessons/${id}/complete`, { cookie: owner, body: {} })).status, 200);
    });
});
