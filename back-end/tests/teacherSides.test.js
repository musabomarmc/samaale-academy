// Offline course videos belong to their course's teachers, and one teacher can work on both sides (online and offline)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app, admin, owner, other, ownerCookie, otherCookie, course, lessonId;
// the smallest file the server accepts as an MP4 (it checks for "ftyp" at byte 4)
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom0000isomavc1", "latin1")]);

const upload = async (cookie) => {
    const form = new FormData();
    form.append("course", course);
    form.append("lessonId", lessonId);
    form.append("lessonTitle", "Lesson one");
    form.append("video", new Blob([MP4], { type: "video/mp4" }), "lesson.mp4");
    const res = await fetch(`${app.base}/api/course-videos/upload`, { method: "POST", headers: { Cookie: cookie }, body: form });
    return { status: res.status, data: await res.json() };
};

before(async () => {
    app = await startApp("teacher-sides");
    admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "super_admin" })).email);
    owner = await app.createUser({ role: "teacher", program: "offline" });
    other = await app.createUser({ role: "teacher", program: "offline" });
    ownerCookie = await app.signIn(owner.email);
    otherCookie = await app.signIn(other.email);
    // an admin makes the course and names `owner` its instructor
    const created = await app.call("POST", "/api/offline/manage/courses", {
        cookie: admin,
        body: { title: "Owner course", category: "programming", level: "Beginner", color: "blue", price: 5, instructorId: String(owner._id), sections: [{ title: "One", lessons: [{ title: "Lesson one" }] }] }
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    course = created.data.data.slug;
    lessonId = created.data.data.sections[0].lessons[0].id;
    assert.equal((await app.call("PATCH", `/api/offline/manage/courses/${created.data.data._id}/publish`, { cookie: admin, body: { published: true } })).status, 200);
});
after(async () => { await app?.stop(); });

test("an offline teacher sees, watches and uploads videos only in their own courses", async () => {
    const mine = await upload(ownerCookie);
    assert.equal(mine.status, 201, JSON.stringify(mine.data));
    const theirs = await upload(otherCookie);
    assert.equal(theirs.status, 403, "another teacher cannot upload into someone else's course");

    const approved = await app.call("PATCH", `/api/course-videos/${mine.data.data._id}/review`, { cookie: admin, body: { decision: "approve" } });
    assert.equal(approved.status, 200, JSON.stringify(approved.data));

    // the list: the owner sees it, the other teacher does not (not even by asking for the course)
    assert.equal((await app.call("GET", "/api/course-videos/manage", { cookie: ownerCookie })).data.data.length, 1);
    assert.equal((await app.call("GET", "/api/course-videos/manage", { cookie: otherCookie })).data.data.length, 0);
    assert.equal((await app.call("GET", `/api/course-videos/manage?course=${course}`, { cookie: otherCookie })).status, 404);

    // the video file itself
    const url = mine.data.data.url;
    assert.equal((await app.call("GET", url, { cookie: ownerCookie })).status, 200);
    assert.equal((await app.call("GET", url, { cookie: otherCookie })).status, 404);
    assert.equal((await app.call("GET", url, { cookie: admin })).status, 200);

    // the course list tells the website which courses are the teacher's own
    const listed = async (cookie) => (await app.call("GET", "/api/offline/manage/courses", { cookie })).data.data.find((c) => c.slug === course);
    assert.equal((await listed(ownerCookie)).mine, true);
    assert.equal((await listed(otherCookie)).mine, false);
});

test("admins make a teacher work on both sides; only the online side is paid", async () => {
    const changed = await app.call("PATCH", `/api/admin/users/${other._id}/role`, { cookie: admin, body: { role: "teacher", program: "both" } });
    assert.equal(changed.status, 200, JSON.stringify(changed.data));
    assert.equal(changed.data.data.teacher.program, "both");
    const both = await app.signIn(other.email);   // a role change signs them out

    // both areas open
    assert.equal((await app.call("GET", "/api/offline/manage/courses", { cookie: both })).status, 200);
    assert.equal((await app.call("GET", "/api/online/my-payments", { cookie: both })).status, 200);
    assert.equal((await app.call("GET", "/api/online/accountability/me", { cookie: both })).status, 200);
    assert.equal((await app.call("GET", "/api/online/accountability/me", { cookie: ownerCookie })).status, 403);
    // offline-only teachers still stay out of the online area
    assert.equal((await app.call("GET", "/api/online/my-payments", { cookie: ownerCookie })).status, 403);

    // listed with the online teachers (salaries) and with the offline teachers
    const onlineList = (await app.call("GET", "/api/online/teachers", { cookie: admin })).data.data;
    assert.ok(onlineList.some((t) => String(t._id) === String(other._id)));
    assert.ok(!onlineList.some((t) => String(t._id) === String(owner._id)), "offline-only teachers are never on the payroll list");
    assert.ok((await app.call("GET", "/api/offline/teachers", { cookie: admin })).data.data.some((t) => String(t._id) === String(other._id)));

    // each side's permissions, kept apart for the website
    const me = (await app.call("GET", "/api/auth/me", { cookie: both })).data.data;
    for (const key of ["lessons", "uploadVideos", "teacherOnline.lessons", "teacherOffline.uploadVideos", "teacherOffline.students"]) assert.ok(me.permissions.includes(key), key);

    // a permission switched off on one side is enforced for them too
    const original = (await app.call("GET", "/api/admin/rbac", { cookie: admin })).data.data;
    assert.equal((await app.call("PUT", "/api/admin/rbac", { cookie: admin, body: { ...original, teacherOffline: original.teacherOffline.filter((k) => k !== "uploadVideos") } })).status, 200);
    assert.equal((await upload(both)).data.code, "PERMISSION");
    assert.equal((await app.call("PUT", "/api/admin/rbac", { cookie: admin, body: original })).status, 200);

    // back to offline only: they leave their online courses and the online area
    const online = (await app.db.collection("online_courses").insertOne({ title: "Live", slug: "live-both", teachers: [other._id], published: false, availability: "open", price: 0, approval: { status: "approved" }, createdAt: new Date(), updatedAt: new Date() })).insertedId;
    const back = await app.call("PATCH", `/api/admin/users/${other._id}/role`, { cookie: admin, body: { role: "teacher", program: "offline" } });
    assert.equal(back.status, 200, JSON.stringify(back.data));
    assert.deepEqual((await app.db.collection("online_courses").findOne({ _id: online })).teachers, []);
    assert.equal((await app.call("GET", "/api/online/my-payments", { cookie: await app.signIn(other.email) })).status, 403);
});
