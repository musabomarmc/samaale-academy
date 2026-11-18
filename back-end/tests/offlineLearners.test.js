// Offline → Self-paced courses → Learners: who bought or started a course, and how far they are
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app, admin;
before(async () => {
    app = await startApp("offline-learners");
    const adminUser = await app.createUser({ role: "admin", accessLevel: "elevated" });
    admin = await app.signInAdmin(adminUser.email);
});
after(async () => { await app?.stop(); });

test("admins see each course's learners: bought or by plan, with progress", async () => {
    const created = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: {
        title: "Learners course", summary: "", description: "", category: "programming", level: "Beginner", color: "blue", instructor: "", price: 5,
        sections: [{ title: "Section one", lessons: [{ title: "Lesson one" }, { title: "Lesson two" }, { title: "Lesson three" }, { title: "Lesson four" }] }]
    } });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const { _id: id, slug } = created.data.data;
    const buyer = await app.createUser({ fullName: "Buyer Person" });
    const planner = await app.createUser({ fullName: "Plan Person" });
    await app.db.collection("course_purchases").insertOne({ user: buyer._id, course: slug, price: 5, status: "active", payment: { paidAt: new Date() }, createdAt: new Date(), updatedAt: new Date() });
    await app.db.collection("progresses").insertMany([
        { user: buyer._id, course: slug, completedLessons: ["a", "b"], createdAt: new Date(), updatedAt: new Date() },
        { user: planner._id, course: slug, completedLessons: ["a"], createdAt: new Date(), updatedAt: new Date() }
    ]);

    const res = await app.call("GET", `/api/offline/manage/courses/${id}/learners`, { cookie: admin });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.summary.learners, 2);
    assert.equal(res.data.summary.bought, 1);
    assert.equal(res.data.summary.plan, 1);
    assert.equal(res.data.summary.revenue, 5);
    const row = res.data.data.find((r) => String(r._id) === String(buyer._id));
    assert.equal(row.access, "bought");
    assert.equal(row.percent, 50);

    const list = await app.call("GET", "/api/offline/manage/courses", { cookie: admin });
    const card = list.data.data.find((c) => String(c._id) === String(id));
    assert.equal(card.learners, 2);
    assert.equal(card.buyers, 1);

    const student = await app.createUser();
    assert.equal((await app.call("GET", `/api/offline/manage/courses/${id}/learners`, { cookie: await app.signIn(student.email) })).status, 403);
});

test("admins add categories and choose the instructor (with a photo) of a self-paced course", async () => {
    const added = await app.call("POST", "/api/offline/manage/categories", { cookie: admin, body: { label: "Data Science" } });
    assert.equal(added.status, 201, JSON.stringify(added.data));
    assert.equal(added.data.data.id, "data-science");
    assert.equal((await app.call("POST", "/api/offline/manage/categories", { cookie: admin, body: { label: "data science" } })).status, 409);
    assert.ok((await app.call("GET", "/api/offline/categories")).data.data.some((c) => c.id === "data-science"));

    const teacher = await app.createUser({ role: "teacher", program: "offline", fullName: "Hodan Ali" });
    // the photo: a tiny PNG
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
    const form = new FormData();
    form.append("data", "{}");
    form.append("profilePhoto", new Blob([png], { type: "image/png" }), "me.png");
    const photo = await fetch(`${app.base}/api/offline/teachers/${teacher._id}/photo`, { method: "POST", headers: { Cookie: admin }, body: form });
    assert.equal(photo.status, 200, await photo.clone().text());

    const body = {
        title: "Data course", summary: "", description: "", category: "data-science", level: "Beginner", color: "galaxy", price: 0, instructorId: String(teacher._id),
        sections: [{ title: "Section one", lessons: [{ title: "Lesson one" }] }]
    };
    const created = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    assert.equal(created.data.data.instructor, "Hodan Ali");
    assert.equal(created.data.data.color, "galaxy");
    assert.equal(created.data.data.price, 0);
    assert.equal((await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: { ...body, title: "Bad category", category: "not-there" } })).status, 400);

    await app.call("PATCH", `/api/offline/manage/courses/${created.data.data._id}/publish`, { cookie: admin, body: { published: true } });
    const pub = await app.call("GET", `/api/offline/courses/${created.data.data.slug}`);
    assert.equal(pub.data.data.instructorProfile.name, "Hodan Ali");
    assert.match(pub.data.data.instructorProfile.avatar, /^\/uploads\/avatars\//);
    // remove the test photo from the uploads folder
    const { AVATAR_DIR } = await import("../config/upload.js");
    const { unlink } = await import("fs/promises");
    const { basename, join } = await import("path");
    await unlink(join(AVATAR_DIR, basename(pub.data.data.instructorProfile.avatar))).catch(() => {});
});

test("admins rename and delete their categories; courses in a deleted one move to another", async () => {
    const created = await app.call("POST", "/api/offline/manage/categories", { cookie: admin, body: { label: "Cloud" } });
    assert.equal(created.status, 201);
    const renamed = await app.call("PUT", "/api/offline/manage/categories/cloud", { cookie: admin, body: { label: "Cloud computing" } });
    assert.equal(renamed.status, 200, JSON.stringify(renamed.data));
    assert.equal(renamed.data.data.label, "Cloud computing");
    assert.equal(renamed.data.data.id, "cloud", "the id in links stays");
    // the starter categories are ordinary ones now: they can be renamed too
    const starter = await app.call("PUT", "/api/offline/manage/categories/business", { cookie: admin, body: { label: "Business skills" } });
    assert.equal(starter.status, 200, JSON.stringify(starter.data));

    const course = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: {
        title: "Cloud basics", category: "cloud", level: "Beginner", color: "blue", price: 5, sections: [{ title: "Section one", lessons: [{ title: "Lesson one" }] }]
    } });
    assert.equal(course.status, 201, JSON.stringify(course.data));
    const blocked = await app.call("DELETE", "/api/offline/manage/categories/cloud", { cookie: admin });
    assert.equal(blocked.status, 409);
    assert.equal(blocked.data.courses, 1);
    const moved = await app.call("DELETE", "/api/offline/manage/categories/cloud", { cookie: admin, body: { moveTo: "programming" } });
    assert.equal(moved.status, 200, JSON.stringify(moved.data));
    const after = await app.call("GET", `/api/offline/manage/courses/${course.data.data._id}`, { cookie: admin });
    assert.equal(after.data.data.category, "programming");
    assert.ok(!(await app.call("GET", "/api/offline/categories")).data.data.some((c) => c.id === "cloud"));
});
