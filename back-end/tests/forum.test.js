// Course forum: who can read and write, moderation, and the fee rule
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app, course, cookies = {};
before(async () => {
    app = await startApp("forum");
    const teacher = await app.createUser({ role: "teacher", program: "online" });
    const otherTeacher = await app.createUser({ role: "teacher", program: "online" });
    const enrolled = await app.createUser();
    const unpaid = await app.createUser();
    const outsider = await app.createUser();
    const { insertedId } = await app.db.collection("online_courses").insertOne({ title: "Forum Course", slug: "forum-course", teachers: [teacher._id], published: true, price: 10 });
    course = insertedId;
    await app.db.collection("online_applications").insertMany([
        { course, student: enrolled._id, status: "approved", code: "APP-1", fee: { status: "paid" } },
        { course, student: unpaid._id, status: "approved", code: "APP-2", fee: { status: "unpaid" } }
    ]);
    for (const [name, user] of Object.entries({ teacher, otherTeacher, enrolled, unpaid, outsider })) cookies[name] = await app.signIn(user.email);
});
after(async () => { await app?.stop(); });

test("enrolled students and the course's teachers see the forum; others do not", async () => {
    assert.equal((await app.call("GET", `/api/online/forum/${course}`, { cookie: cookies.enrolled })).status, 200);
    assert.equal((await app.call("GET", `/api/online/forum/${course}`, { cookie: cookies.teacher })).status, 200);
    assert.equal((await app.call("GET", `/api/online/forum/${course}`, { cookie: cookies.outsider })).status, 404);
    assert.equal((await app.call("GET", `/api/online/forum/${course}`, { cookie: cookies.otherTeacher })).status, 404);
    assert.equal((await app.call("GET", `/api/online/forum/${course}`, { cookie: cookies.unpaid })).status, 402);
    assert.equal((await app.call("GET", `/api/online/forum/${course}`)).status, 401);
});

test("topic → reply → answer → lock, with the right people", async () => {
    const topic = await app.call("POST", `/api/online/forum/${course}`, { cookie: cookies.enrolled, body: { title: "Loop question", body: "Why does my loop never stop?" } });
    assert.equal(topic.status, 201);
    const id = topic.data.data._id;

    const reply = await app.call("POST", `/api/online/forum/topics/${id}/replies`, { cookie: cookies.teacher, body: { body: "Check the condition." } });
    assert.equal(reply.status, 201);
    assert.equal((await app.call("POST", `/api/online/forum/topics/${id}/replies`, { cookie: cookies.outsider, body: { body: "Hi" } })).status, 404);

    // the topic's author marks the answer; students cannot pin or lock
    assert.equal((await app.call("PATCH", `/api/online/forum/topics/${id}`, { cookie: cookies.enrolled, body: { answer: reply.data.data._id } })).status, 200);
    assert.equal((await app.call("PATCH", `/api/online/forum/topics/${id}`, { cookie: cookies.enrolled, body: { locked: true } })).status, 403);
    assert.equal((await app.call("PATCH", `/api/online/forum/topics/${id}`, { cookie: cookies.teacher, body: { locked: true } })).status, 200);
    assert.equal((await app.call("POST", `/api/online/forum/topics/${id}/replies`, { cookie: cookies.enrolled, body: { body: "Thanks!" } })).status, 403);

    const view = await app.call("GET", `/api/online/forum/topics/${id}`, { cookie: cookies.enrolled });
    assert.equal(view.data.data.replies.length, 1);
    assert.equal(String(view.data.data.topic.answer), String(reply.data.data._id));
});

test("people edit only their own posts; teachers can remove any", async () => {
    const topic = await app.call("POST", `/api/online/forum/${course}`, { cookie: cookies.enrolled, body: { title: "Edit test", body: "First version" } });
    const id = topic.data.data._id;
    assert.equal((await app.call("PATCH", `/api/online/forum/posts/${id}`, { cookie: cookies.teacher, body: { body: "Changed by someone else" } })).status, 404);
    assert.equal((await app.call("PATCH", `/api/online/forum/posts/${id}`, { cookie: cookies.enrolled, body: { title: "Edit test", body: "Second version" } })).status, 200);
    assert.equal((await app.call("DELETE", `/api/online/forum/posts/${id}`, { cookie: cookies.teacher })).status, 200);
});

test("text is stored as written and shown escaped by the website", async () => {
    const res = await app.call("POST", `/api/online/forum/${course}`, { cookie: cookies.enrolled, body: { title: "<script>alert(1)</script>", body: "<img src=x onerror=alert(1)>" } });
    assert.equal(res.status, 201);
    assert.equal(res.data.data.title, "<script>alert(1)</script>"); // React renders it as text, never as HTML
});
