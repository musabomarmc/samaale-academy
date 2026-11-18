// Self-paced course lessons: files (documents, pictures…) and programs to install, with the same access as the lesson videos
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import os from "os";
import path from "path";
import { startApp } from "./helpers.js";
import { startClamdMock } from "./clamdMock.js";

let app, admin, teacher, teacherUser, student, storage, clamd;
before(async () => {
    storage = fs.mkdtempSync(path.join(os.tmpdir(), "samaale-materials-"));
    // installers are only accepted with a virus scanner (a stand-in for ClamAV here)
    clamd = await startClamdMock();
    app = await startApp("course-materials", { VIDEO_STORAGE_DIR: storage, CLAMAV_HOST: "127.0.0.1", CLAMAV_PORT: String(clamd.port) });
    admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "elevated" })).email);
    teacherUser = await app.createUser({ role: "teacher", program: "offline" });
    teacher = await app.signIn(teacherUser.email);
    student = await app.signIn((await app.createUser({ role: "student" })).email);
});
after(async () => {
    await app?.stop();
    await clamd?.close();
    fs.rmSync(storage, { recursive: true, force: true });
});

const upload = async (cookie, name, content = "hello") => {
    const form = new FormData();
    form.append("file", new Blob([content]), name);
    const res = await fetch(`${app.base}/api/offline/manage/materials`, { method: "POST", headers: { Cookie: cookie }, body: form });
    return { status: res.status, data: await res.json() };
};
const course = (resources, price = 0) => ({
    title: "Design basics", category: "programming", level: "Beginner", color: "blue", price,
    sections: [{ title: "Start", lessons: [{ title: "Tools", resources }] }]
});

test("lessons keep uploaded files, links and programs; installers need the teacher's program switch", async () => {
    const pdf = await upload(admin, "Slides.pdf", "%PDF-1.4 test");
    assert.equal(pdf.status, 201, JSON.stringify(pdf.data));
    assert.equal(pdf.data.data.kind, "document");
    assert.match(pdf.data.data.sha256, /^[a-f0-9]{64}$/);
    assert.ok(fs.existsSync(path.join(storage, "materials", pdf.data.data.filename)));

    // teachers may upload installers until an admin turns it off for them
    assert.equal((await upload(teacher, "setup.exe", "MZ")).status, 201);
    assert.equal((await upload(teacher, "page.html")).status, 400);
    const exe = await upload(admin, "setup.exe", "MZ");
    assert.equal(exe.data.data.kind, "software");
    assert.equal((await app.call("PATCH", `/api/admin/teacher-videos/${teacherUser._id}`, { cookie: admin, body: { programs: false } })).status, 200);
    assert.equal((await upload(teacher, "setup.exe", "MZ")).status, 400);

    // with the switch off, a teacher cannot put an installer into a course
    const sneaky = await app.call("POST", "/api/offline/manage/courses", { cookie: teacher, body: course([{ label: "Setup", file: exe.data.data }]) });
    assert.equal(sneaky.status, 400);

    const made = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: course([
        { label: "Slides", file: pdf.data.data },
        { label: "Photoshop", kind: "software", url: "https://www.adobe.com/products/photoshop.html", platform: "windows", note: "Use your own licence" },
        { label: "Installer", file: exe.data.data, platform: "mac" },
        { label: "Reading", url: "https://example.com/read" }
    ]) });
    assert.equal(made.status, 201, JSON.stringify(made.data));
    const saved = made.data.data.sections[0].lessons[0].resources;
    assert.deepEqual(saved.map((r) => r.kind), ["document", "software", "software", "link"]);
    assert.equal(saved[1].platform, "windows");
    assert.equal(saved[2].platform, "mac");

    const bad = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: course([{ label: "Program", kind: "software", url: "ftp://x" }]) });
    assert.equal(bad.status, 400);

    // a draft: staff only
    const file = `/api/offline/files/${pdf.data.data.filename}`;
    assert.equal((await app.call("GET", file, { cookie: student })).status, 404);
    assert.equal((await app.call("GET", file, { cookie: admin })).status, 200);
    // any teacher can open it, online teachers too (they preview the self-paced courses)
    const onlineTeacher = await app.signIn((await app.createUser({ role: "teacher", program: "online" })).email);
    assert.equal((await app.call("GET", file, { cookie: onlineTeacher })).status, 200);

    // published and free: learners open it; ?download=1 downloads with the original name
    assert.equal((await app.call("PATCH", `/api/offline/manage/courses/${made.data.data._id}/publish`, { cookie: admin, body: { published: true } })).status, 200);
    const learner = await app.call("GET", `${file}?download=1`, { cookie: student });
    assert.equal(learner.status, 200);
    assert.match(learner.headers.get("content-disposition"), /Slides\.pdf/);
    // opened (not downloaded) it is shown in the browser, still with its name
    assert.match((await app.call("GET", file, { cookie: student })).headers.get("content-disposition"), /^inline; filename="Slides\.pdf"/);
    const publicCourse = await app.call("GET", `/api/offline/courses/${made.data.data.slug}`);
    assert.equal(publicCourse.data.data.sections[0].lessons[0].resources[0].file.url, file);
});
