// One teacher per online course (admins change it), and deleting a course that has learners: two more confirmations,
// the learners are told, and payment records are never lost
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { startApp } from "./helpers.js";

const { ObjectId } = mongoose.Types;

let app, admin, a, b, c, studentA, studentB;
const FORM = { category: "Programming", level: "Beginner", availability: "open", price: 20, durationMonths: 3, published: true, schedule: { days: ["Sat"], time: "18:00" } };
const notices = async (user) => (await app.db.collection("notifications").find({ user: user._id }).toArray()).map((n) => n.title);
// background notifications: look again for up to 3 seconds
const told = async (user, words) => {
    for (let i = 0; i < 30; i++) {
        if ((await notices(user)).some((title) => title.includes(words))) return true;
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return false;
};

before(async () => {
    app = await startApp("course-teacher-delete");
    admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "super_admin" })).email);
    a = await app.createUser({ role: "teacher", program: "online", fullName: "Teacher A" });
    b = await app.createUser({ role: "teacher", program: "both", fullName: "Teacher B" });
    c = await app.createUser({ role: "teacher", program: "online", fullName: "Teacher C" });
    studentA = await app.createUser({ role: "student" });
    studentB = await app.createUser({ role: "student" });
});
after(async () => { await app?.stop(); });

test("an online course has one teacher; admins change it and both teachers are told", async () => {
    const two = await app.call("POST", "/api/online/manage/courses", { cookie: admin, body: { ...FORM, title: "Two teachers", teachers: [String(a._id), String(b._id)] } });
    assert.equal(two.status, 400);

    const created = await app.call("POST", "/api/online/manage/courses", { cookie: admin, body: { ...FORM, title: "Web basics", teachers: [String(a._id)] } });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const id = created.data.data._id;
    await app.db.collection("users").updateOne({ _id: a._id }, { $set: { "teacher.coursePay": [{ course: new ObjectId(id), type: "fixed", amount: 50 }] } });

    assert.equal((await app.call("PUT", `/api/online/manage/courses/${id}`, { cookie: admin, body: { ...FORM, title: "Web basics", teachers: [String(a._id), String(b._id)] } })).status, 400);
    const changed = await app.call("PUT", `/api/online/manage/courses/${id}`, { cookie: admin, body: { ...FORM, title: "Web basics", teachers: [String(b._id)] } });
    assert.equal(changed.status, 200, JSON.stringify(changed.data));
    assert.deepEqual(changed.data.data.teachers.map(String), [String(b._id)]);
    assert.ok(await told(a, "You no longer teach Web basics"));
    assert.ok(await told(b, "Assigned to Web basics"));
    assert.deepEqual((await app.db.collection("users").findOne({ _id: a._id })).teacher.coursePay, [], "the old teacher's pay for it goes");

    // the Teachers page cannot add a second teacher to it
    const second = await app.call("PUT", `/api/online/teachers/${c._id}/courses`, { cookie: admin, body: { courses: [id] } });
    assert.equal(second.status, 409);
    assert.match(second.data.message, /Teacher B/);
    const newTeacher = await app.call("POST", "/api/online/teachers", { cookie: admin, body: { fullName: "New Person", email: "new.person@test.local", salary: 0, courses: [id] } });
    assert.equal(newTeacher.status, 409);
    // the teacher who has it can still save their courses
    assert.equal((await app.call("PUT", `/api/online/teachers/${b._id}/courses`, { cookie: admin, body: { courses: [id] } })).status, 200);
});

test("deleting an online course with learners needs two more confirmations; learners are told; payments stay", async () => {
    const created = await app.call("POST", "/api/online/manage/courses", { cookie: admin, body: { ...FORM, title: "Data course", teachers: [String(c._id)] } });
    const id = created.data.data._id;
    const course = created.data.data;
    const now = new Date();
    const paid = (await app.db.collection("online_applications").insertOne({
        code: "APP-11111", course: new ObjectId(id), student: studentA._id, status: "approved", createdAt: now, updatedAt: now,
        fee: { status: "paid", amount: 20, paidAmount: 20, paidAt: now, payments: [{ amount: 20, method: "evc", paidAt: now }], refunds: [] }
    })).insertedId;
    const waiting = (await app.db.collection("online_applications").insertOne({ code: "APP-22222", course: new ObjectId(id), student: studentB._id, status: "pending", documents: [], createdAt: now, updatedAt: now })).insertedId;
    await app.db.collection("online_lessons").insertOne({ course: new ObjectId(id), title: "One", createdAt: now });

    const first = await app.call("DELETE", `/api/online/manage/courses/${id}`, { cookie: admin });
    assert.equal(first.status, 409);
    assert.equal(first.data.code, "HAS_LEARNERS");
    assert.deepEqual(first.data.data, { learners: 2, paid: 1, title: "Data course" });
    assert.equal((await app.call("DELETE", `/api/online/manage/courses/${id}`, { cookie: admin, body: { confirmLearners: true, confirmTitle: "Wrong name" } })).status, 409);
    assert.equal((await app.call("DELETE", `/api/online/manage/courses/${id}`, { cookie: admin, body: { confirmTitle: course.title } })).status, 409);

    const done = await app.call("DELETE", `/api/online/manage/courses/${id}`, { cookie: admin, body: { confirmLearners: true, confirmTitle: "data COURSE " } });
    assert.equal(done.status, 200, JSON.stringify(done.data));
    for (const s of [studentA, studentB]) assert.ok(await told(s, "\"Data course\" is no longer available"));
    assert.match((await app.db.collection("notifications").findOne({ user: studentA._id, title: /no longer available/ })).body, /contact the manager/);
    assert.ok(await told(c, "\"Data course\" was deleted"));

    // the paid place stays (closed) for Finance; the application without money is gone; so are the lessons
    const kept = await app.db.collection("online_applications").findOne({ _id: paid });
    assert.equal(kept.status, "dropped");
    assert.equal(kept.fee.paidAmount, 20);
    assert.equal(await app.db.collection("online_applications").countDocuments({ _id: waiting }), 0);
    assert.equal(await app.db.collection("online_lessons").countDocuments({ course: new ObjectId(id) }), 0);
    // the course is kept only as a name for those records: hidden everywhere
    const doc = await app.db.collection("online_courses").findOne({ _id: new ObjectId(id) });
    assert.ok(doc.deleted.at);
    assert.deepEqual(doc.teachers, []);
    assert.ok(!(await app.call("GET", "/api/online/manage/courses", { cookie: admin })).data.data.some((x) => x._id === id));
    assert.equal((await app.call("GET", `/api/online/manage/courses/${id}`, { cookie: admin })).status, 404);
    assert.equal((await app.call("GET", `/api/online/courses/${course.slug}`)).status, 404);
    assert.equal((await app.call("DELETE", `/api/online/manage/courses/${id}`, { cookie: admin })).status, 404);
    // the payment still shows its course in the student's applications
    const mine = (await app.call("GET", "/api/online/my-applications", { cookie: await app.signIn(studentA.email) })).data.data;
    assert.equal(mine.find((x) => String(x._id) === String(paid)).course.title, "Data course");
});

test("an online course with only unpaid learners is removed completely", async () => {
    const id = (await app.call("POST", "/api/online/manage/courses", { cookie: admin, body: { ...FORM, title: "Free course", price: 0, teachers: [String(a._id)] } })).data.data._id;
    await app.db.collection("online_applications").insertOne({ code: "APP-33333", course: new ObjectId(id), student: studentB._id, status: "approved", fee: { status: "none", amount: 0, paidAmount: 0 }, createdAt: new Date(), updatedAt: new Date() });
    const done = await app.call("DELETE", `/api/online/manage/courses/${id}`, { cookie: admin, body: { confirmLearners: true, confirmTitle: "Free course" } });
    assert.equal(done.status, 200, JSON.stringify(done.data));
    assert.equal(await app.db.collection("online_courses").countDocuments({ _id: new ObjectId(id) }), 0);
    assert.equal(await app.db.collection("online_applications").countDocuments({ course: new ObjectId(id) }), 0);
});

test("deleting a self-paced course with learners: confirmations, learners told, purchases kept, the address never reused", async () => {
    const created = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: { title: "Excel skills", category: "programming", level: "Beginner", color: "blue", price: 5, sections: [{ title: "One", lessons: [{ title: "Lesson one" }] }] } });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const { _id: id, slug } = created.data.data;
    const now = new Date();
    await app.db.collection("course_purchases").insertOne({ user: studentA._id, course: slug, price: 5, status: "active", createdAt: now, updatedAt: now });
    await app.db.collection("progresses").insertOne({ user: studentB._id, course: slug, completedLessons: [], createdAt: now, updatedAt: now });

    // a teacher cannot delete it; an admin must confirm
    const teacherCookie = await app.signIn((await app.createUser({ role: "teacher", program: "offline" })).email);
    assert.equal((await app.call("DELETE", `/api/offline/manage/courses/${id}`, { cookie: teacherCookie })).status, 403);
    const first = await app.call("DELETE", `/api/offline/manage/courses/${id}`, { cookie: admin });
    assert.equal(first.status, 409);
    assert.deepEqual(first.data.data, { learners: 2, paid: 1, title: "Excel skills" });

    const done = await app.call("DELETE", `/api/offline/manage/courses/${id}`, { cookie: admin, body: { confirmLearners: true, confirmTitle: "Excel skills" } });
    assert.equal(done.status, 200, JSON.stringify(done.data));
    for (const s of [studentA, studentB]) assert.ok(await told(s, "\"Excel skills\" is no longer available"));
    assert.equal((await app.call("GET", `/api/offline/courses/${slug}`)).status, 404);
    assert.equal(await app.db.collection("course_purchases").countDocuments({ course: slug }), 1, "the purchase is a payment record");
    assert.equal(await app.db.collection("progresses").countDocuments({ course: slug }), 0);

    // a new course with the same name gets a new address, so the old buyer does not get it for free
    const again = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: { title: "Excel skills", category: "programming", level: "Beginner", color: "blue", price: 5, sections: [{ title: "One", lessons: [{ title: "Lesson one" }] }] } });
    assert.notEqual(again.data.data.slug, slug);
});
