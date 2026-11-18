// Admin → Teacher videos: an admin chooses which teachers may add an uploaded video and which a video link
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app, admin, standard, online, offline, onlineCookie, offlineCookie, course;
before(async () => {
    app = await startApp("teacher-videos");
    admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "elevated" })).email);
    standard = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "standard" })).email);
    online = await app.createUser({ role: "teacher", program: "online" });
    offline = await app.createUser({ role: "teacher", program: "offline" });
    onlineCookie = await app.signIn(online.email);
    offlineCookie = await app.signIn(offline.email);
    course = (await app.db.collection("online_courses").insertOne({ title: "Video rules", slug: "video-rules", teachers: [online._id], published: false, availability: "open", price: 0, approval: { status: "approved" }, createdAt: new Date(), updatedAt: new Date() })).insertedId;
});
after(async () => { await app?.stop(); });

const LINK = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

test("admins list teachers with both video kinds allowed by default", async () => {
    const res = await app.call("GET", "/api/admin/teacher-videos", { cookie: admin });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    const row = res.data.data.find((t) => String(t._id) === String(online._id));
    assert.deepEqual(row.videoAccess, { upload: true, link: true, programs: true });
    assert.equal(res.data.data.find((t) => String(t._id) === String(offline._id)).program, "offline");
    // the teachers area is for elevated admins by default
    assert.equal((await app.call("GET", "/api/admin/teacher-videos", { cookie: standard })).status, 403);
    // teachers see their own options
    assert.deepEqual((await app.call("GET", "/api/auth/me", { cookie: onlineCookie })).data.data.videoAccess, { upload: true, link: true, programs: true });
});

test("a teacher whose links are off cannot add a new link, but keeps the saved one", async () => {
    const created = await app.call("POST", "/api/online/lessons", { cookie: onlineCookie, body: { course: String(course), title: "Before", videoLink: LINK } });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const off = await app.call("PATCH", `/api/admin/teacher-videos/${online._id}`, { cookie: admin, body: { link: false } });
    assert.equal(off.status, 200, JSON.stringify(off.data));
    assert.deepEqual(off.data.data.videoAccess, { upload: true, link: false, programs: true });

    const blocked = await app.call("POST", "/api/online/lessons", { cookie: onlineCookie, body: { course: String(course), title: "After", videoLink: "https://vimeo.com/76979871" } });
    assert.equal(blocked.status, 400);
    // editing the lesson with its existing link is still fine; removing it too
    const id = created.data.data._id;
    assert.equal((await app.call("PUT", `/api/online/lessons/${id}`, { cookie: onlineCookie, body: { title: "Before (edited)", videoLink: LINK } })).status, 200);
    assert.equal((await app.call("PUT", `/api/online/lessons/${id}`, { cookie: onlineCookie, body: { title: "Before (edited)", videoLink: "https://vimeo.com/76979871" } })).status, 400);
    // nor can the link be slipped in as a material; other links (Google Drive documents, websites) are still fine
    const material = (url) => ({ course: String(course), title: "Materials", resources: [{ label: "Watch", url }] });
    assert.equal((await app.call("POST", "/api/online/lessons", { cookie: onlineCookie, body: material("https://youtu.be/dQw4w9WgXcQ") })).status, 400);
    assert.equal((await app.call("POST", "/api/online/lessons", { cookie: onlineCookie, body: material("https://cdn.example.com/class.mp4") })).status, 400);
    assert.equal((await app.call("POST", "/api/online/lessons", { cookie: onlineCookie, body: material("https://drive.google.com/file/d/abcdefghij/view") })).status, 201);
    assert.equal((await app.call("POST", "/api/online/lessons", { cookie: onlineCookie, body: material("https://react.dev/learn") })).status, 201);
    // admins are never blocked
    assert.equal((await app.call("POST", "/api/online/lessons", { cookie: admin, body: { course: String(course), title: "By admin", videoLink: "https://vimeo.com/76979871" } })).status, 201);
});

test("a teacher whose uploads are off cannot upload a video", async () => {
    await app.call("PATCH", `/api/admin/teacher-videos/${online._id}`, { cookie: admin, body: { upload: false } });
    const res = await app.call("POST", `/api/online/lessons/upload-video?course=${course}`, { cookie: onlineCookie, body: {} });
    assert.equal(res.status, 403);
    assert.equal(res.data.code, "VIDEO_UPLOAD_OFF");
});

test("offline teachers: links and uploads follow the switches too", async () => {
    await app.call("PATCH", `/api/admin/teacher-videos/${offline._id}`, { cookie: admin, body: { link: false, upload: false } });
    const form = (videoUrl) => ({ title: "Self-paced rules", category: "programming", level: "Beginner", color: "blue", price: 5, sections: [{ title: "One", lessons: [{ title: "Lesson one", videoUrl }] }] });
    assert.equal((await app.call("POST", "/api/offline/manage/courses", { cookie: offlineCookie, body: form(LINK) })).status, 403);
    assert.equal((await app.call("POST", "/api/offline/manage/courses", { cookie: offlineCookie, body: form("") })).status, 201);
    assert.equal((await app.call("POST", "/api/course-videos/upload", { cookie: offlineCookie, body: {} })).data.code, "VIDEO_UPLOAD_OFF");
    // each teacher keeps their own switches
    const rows = (await app.call("GET", "/api/admin/teacher-videos", { cookie: admin })).data.data;
    assert.deepEqual(rows.find((t) => String(t._id) === String(online._id)).videoAccess, { upload: false, link: false, programs: true });
    assert.deepEqual(rows.find((t) => String(t._id) === String(offline._id)).videoAccess, { upload: false, link: false, programs: true });
});
