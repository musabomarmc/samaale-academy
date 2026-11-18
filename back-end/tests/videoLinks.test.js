// Lesson videos: a link (YouTube, Vimeo, Google Drive, MP4), an upload, or both (the upload plays first)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";
import { parseVideoLink } from "../utils/videoLink.js";

let app, admin;
before(async () => {
    app = await startApp("video-links");
    const adminUser = await app.createUser({ role: "admin", accessLevel: "elevated" });
    admin = await app.signInAdmin(adminUser.email);
});
after(async () => { await app?.stop(); });

test("video links are recognised", () => {
    assert.deepEqual(parseVideoLink("https://youtu.be/dQw4w9WgXcQ"), { provider: "youtube", id: "dQw4w9WgXcQ" });
    assert.deepEqual(parseVideoLink("https://vimeo.com/123456/abcdef12"), { provider: "vimeo", id: "123456", hash: "abcdef12" });
    assert.equal(parseVideoLink("https://drive.google.com/file/d/1AbCdEfGhIjK/view").provider, "drive");
    assert.equal(parseVideoLink("https://cdn.example.com/a.mp4").provider, "file");
    assert.equal(parseVideoLink("https://example.com/page"), null);
    assert.equal(parseVideoLink("javascript:alert(1)"), null);
});

test("online and offline lessons save a video link", async () => {
    const course = (await app.db.collection("online_courses").insertOne({ title: "Video course", slug: "video-course", teachers: [], published: false, availability: "open", price: 0, approval: { status: "approved" }, createdAt: new Date(), updatedAt: new Date() })).insertedId;
    const ok = await app.call("POST", "/api/online/lessons", { cookie: admin, body: { course: String(course), title: "Linked lesson", videoLink: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", visible: true } });
    assert.equal(ok.status, 201, JSON.stringify(ok.data));
    assert.equal(ok.data.data.video.provider, "youtube");
    assert.equal((await app.call("POST", "/api/online/lessons", { cookie: admin, body: { course: String(course), title: "Bad link", videoLink: "https://example.com/x" } })).status, 400);

    const offline = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: {
        title: "Offline video", category: "programming", level: "Beginner", color: "blue", price: 5,
        sections: [{ title: "Section one", lessons: [{ title: "Lesson one", videoUrl: "https://vimeo.com/76979871" }] }]
    } });
    assert.equal(offline.status, 201, JSON.stringify(offline.data));
    assert.equal(offline.data.data.sections[0].lessons[0].video.provider, "vimeo");
    const bad = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: {
        title: "Offline bad", category: "programming", level: "Beginner", color: "blue", price: 5,
        sections: [{ title: "Section one", lessons: [{ title: "Lesson one", videoUrl: "https://example.com/nope" }] }]
    } });
    assert.equal(bad.status, 400);
});
