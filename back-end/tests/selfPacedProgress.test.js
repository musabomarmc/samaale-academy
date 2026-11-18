// Self-paced progress and certificates: only the course's real lessons count
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app, admin, slug, lessonIds;
before(async () => {
    app = await startApp("self-paced-progress");
    admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "elevated" })).email);
    const created = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: {
        title: "Progress rules", category: "programming", level: "Beginner", color: "blue", price: 5,
        sections: [{ title: "Only section", lessons: [{ title: "Lesson one" }, { title: "Lesson two" }] }]
    } });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    slug = created.data.data.slug;
    lessonIds = created.data.data.sections[0].lessons.map((l) => l.id);
    const published = await app.call("PATCH", `/api/offline/manage/courses/${created.data.data._id}/publish`, { cookie: admin, body: { published: true } });
    assert.equal(published.status, 200, JSON.stringify(published.data));
});
after(async () => { await app?.stop(); });

test("made-up lesson ids cannot be marked done, so they never earn a certificate", async () => {
    const student = await app.createUser({ role: "student" });
    const cookie = await app.signIn(student.email);
    const now = Date.now();
    await app.db.collection("subscriptions").insertOne({ user: student._id, plan: "monthly", amount: 10, status: "active", startsAt: new Date(now - 1000), expiresAt: new Date(now + 86400000), createdAt: new Date(), updatedAt: new Date() });

    assert.equal((await app.call("POST", `/api/progress/${slug}/lessons/fake-1`, { cookie })).status, 404);
    assert.equal((await app.call("POST", `/api/progress/${slug}/lessons/fake-2`, { cookie })).status, 404);
    // progress saved by an older version with made-up ids still does not count
    await app.db.collection("progresses").updateOne({ user: student._id, course: slug }, { $set: { completedLessons: ["fake-1", "fake-2"] } }, { upsert: true }).catch(() => {});
    assert.equal((await app.call("POST", `/api/certificates/${slug}`, { cookie })).status, 400);

    // marking real lessons done straight away is refused too: they must be opened (with access) and studied first
    assert.equal((await app.call("POST", `/api/progress/${slug}/lessons/${lessonIds[0]}`, { cookie })).status, 403);
    for (const id of lessonIds) {
        assert.equal((await app.call("POST", "/api/subscription/access", { cookie, body: { course: slug, lessonId: id } })).data.allowed, true);
        // as if the learner spent a minute on the lesson
        await app.db.collection("progresses").updateOne({ user: student._id, course: slug }, { $set: { [`opened.${id}`]: new Date(Date.now() - 60000) } });
        assert.equal((await app.call("POST", `/api/progress/${slug}/lessons/${id}`, { cookie })).status, 200);
    }
    const cert = await app.call("POST", `/api/certificates/${slug}`, { cookie });
    assert.equal(cert.status, 201, JSON.stringify(cert.data));
});
