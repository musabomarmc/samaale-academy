// /api/public/instructors: registered instructors only, their own profile photo and public details, never private fields
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app;
before(async () => { app = await startApp("instructors"); });
after(async () => { await app?.stop(); });

test("only active teachers (and admins who teach a published course) are listed, with public details only", async () => {
    const teacher = await app.createUser({
        role: "teacher", program: "offline", avatar: "/uploads/avatars/0f8fad5b-d9cb-469f-a165-70867728950e.jpg", phone: "+252610000000",
        teacher: { program: "offline", academicTitle: "Lecturer", specialization: "Web development", bio: "Teaches React.", teachingExperience: 6, languages: ["Somali", "English"],
            linkedIn: "https://www.linkedin.com/in/example", website: "javascript:alert(1)", salary: 987654, credentials: { highestDegree: "MSc", institution: "SIMAD" } }
    });
    await app.createUser({ role: "teacher", status: "pending" });
    await app.createUser({ role: "teacher", status: "suspended" });
    await app.createUser({ role: "student" });
    const outsider = await app.createUser({ role: "teacher", avatar: "/images/teachers/someone.jpg" });
    const idleAdmin = await app.createUser({ role: "admin", accessLevel: "elevated" });
    const teachingAdmin = await app.createUser({ role: "admin", accessLevel: "elevated" });
    await app.db.collection("offline_courses").insertOne({
        slug: "design-basics", title: "Design basics", status: "published", instructorId: teachingAdmin._id, createdBy: teachingAdmin._id, sections: [], createdAt: new Date(), updatedAt: new Date()
    });
    await app.db.collection("offline_courses").insertOne({
        slug: "react-draft", title: "React draft", status: "draft", instructorId: teacher._id, createdBy: teacher._id, sections: [], createdAt: new Date(), updatedAt: new Date()
    });

    const res = await app.call("GET", "/api/public/instructors");
    assert.equal(res.status, 200);
    const ids = res.data.data.map((p) => String(p._id));
    assert.deepEqual(new Set(ids), new Set([String(teacher._id), String(outsider._id), String(teachingAdmin._id)]));
    assert.ok(!ids.includes(String(idleAdmin._id)));
    // the instructor teaching a published course comes first; drafts are not listed as courses
    assert.equal(ids[0], String(teachingAdmin._id));
    assert.deepEqual(res.data.data[0].courses, [{ title: "Design basics", link: "/learn/design-basics", type: "self-paced" }]);

    const shown = res.data.data.find((p) => String(p._id) === String(teacher._id));
    assert.equal(shown.avatar, "/uploads/avatars/0f8fad5b-d9cb-469f-a165-70867728950e.jpg");
    assert.equal(shown.title, "Lecturer");
    assert.equal(shown.teachingExperience, 6);
    assert.equal(shown.linkedIn, "https://www.linkedin.com/in/example");
    assert.equal(shown.website, null);
    assert.equal(shown.degree, "MSc");
    assert.deepEqual(shown.courses, []);
    // a photo that is not their own upload is not used
    assert.equal(res.data.data.find((p) => String(p._id) === String(outsider._id)).avatar, null);

    const body = JSON.stringify(res.data);
    for (const secret of ["email", "phone", "salary", "password", "+252610000000", "987654"]) assert.ok(!body.includes(secret), secret);
});

test("a teacher can hide their photo and details from the public website, and show them again", async () => {
    const teacher = await app.createUser({ role: "teacher", program: "both", email: "private@test.local", fullName: "Private Teacher", avatar: "/uploads/avatars/1f8fad5b-d9cb-469f-a165-70867728950e.jpg" });
    const now = new Date();
    await app.db.collection("online_courses").insertOne({
        title: "Live privacy", slug: "live-privacy", teachers: [teacher._id], published: true, availability: "open", price: 10, approval: { status: "approved" }, createdAt: now, updatedAt: now
    });
    await app.db.collection("offline_courses").insertOne({
        slug: "privacy-basics", title: "Privacy basics", status: "published", instructorId: teacher._id, createdBy: teacher._id, sections: [], publishedAt: now, createdAt: now, updatedAt: now
    });
    const cookie = await app.signIn(teacher.email);

    // what the public sees: the instructors page, the online course list and page, the self-paced course page
    const seen = async () => {
        const body = JSON.stringify([
            (await app.call("GET", "/api/public/instructors")).data,
            (await app.call("GET", "/api/online/courses")).data,
            (await app.call("GET", "/api/online/courses/live-privacy")).data,
            (await app.call("GET", "/api/offline/courses")).data,
            (await app.call("GET", "/api/offline/courses/privacy-basics")).data
        ]);
        return { name: body.split("Private Teacher").length - 1, photo: body.includes("1f8fad5b"), id: body.includes(String(teacher._id)) };
    };
    const before = await seen();
    assert.ok(before.name >= 5 && before.photo && before.id, JSON.stringify(before));

    const hidden = await app.call("PATCH", "/api/auth/public-profile", { cookie, body: { visible: false } });
    assert.equal(hidden.status, 200, JSON.stringify(hidden.data));
    assert.equal(hidden.data.data.privacy.publicProfile, false);
    assert.deepEqual(await seen(), { name: 0, photo: false, id: false });
    // the courses are still listed, taught by "the academy"
    const selfPaced = (await app.call("GET", "/api/offline/courses/privacy-basics")).data.data;
    assert.equal(selfPaced.instructor, "Samaale Academy");
    assert.equal(selfPaced.instructorProfile, null);
    assert.ok((await app.call("GET", "/api/online/courses/live-privacy")).status === 200);

    // admins still see them in their own lists
    const admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "super_admin" })).email);
    assert.ok((await app.call("GET", "/api/online/teachers", { cookie: admin })).data.data.some((t) => String(t._id) === String(teacher._id)));

    assert.equal((await app.call("PATCH", "/api/auth/public-profile", { cookie, body: { visible: true } })).status, 200);
    assert.ok((await seen()).photo);

    // only teachers and admins have a public profile; the choice must be true or false
    const student = await app.signIn((await app.createUser({ role: "student" })).email);
    assert.equal((await app.call("PATCH", "/api/auth/public-profile", { cookie: student, body: { visible: false } })).status, 400);
    assert.equal((await app.call("PATCH", "/api/auth/public-profile", { cookie, body: { visible: "no" } })).status, 400);
    assert.equal((await app.call("PATCH", "/api/auth/public-profile", { body: { visible: false } })).status, 401);
});
