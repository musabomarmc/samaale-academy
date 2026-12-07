// The course plan: topics 1 to n, ticked after each class; a class that ended without a tick is "not logged"
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";
import { classEndMinutes, isLogged, lastClassDay } from "../utils/coursePlan.js";

// ---------- class days (Somalia time, UTC+3) ----------

// 2026-11-17 is a Tuesday. Class Tue and Thu, 18:00 – 20:00.
const course = { schedule: { days: ["Tue", "Thu"], time: "18:00 – 20:00", startDate: new Date("2026-11-01"), endDate: new Date("2027-01-31") }, plan: [], planDays: {} };
const at = (somaliTime) => new Date(new Date(`${somaliTime}Z`).getTime() - 3 * 3600000);

test("class end times come from the schedule", () => {
    assert.equal(classEndMinutes("18:00 – 20:00"), 20 * 60);
    assert.equal(classEndMinutes("9:30"), 11 * 60 + 30);
    assert.equal(classEndMinutes(""), 20 * 60);
});

test("the last class counts once it has ended (plus 30 minutes)", () => {
    assert.equal(lastClassDay(course, at("2026-11-17T19:00")), "2026-11-12", "class still running: the Thursday before");
    assert.equal(lastClassDay(course, at("2026-11-17T20:10")), "2026-11-12", "within the grace time");
    assert.equal(lastClassDay(course, at("2026-11-17T20:31")), "2026-11-17");
    assert.equal(lastClassDay(course, at("2026-11-18T09:00")), "2026-11-17", "Wednesday: no class, Tuesday's is the last");
    assert.equal(lastClassDay({ ...course, schedule: { ...course.schedule, startDate: new Date("2026-11-20") } }, at("2026-11-18T09:00")), null, "before the course starts");
});

test("a class is logged by a ticked topic or by 'no new topic'", () => {
    assert.equal(isLogged(course, "2026-11-17"), false);
    assert.equal(isLogged({ ...course, plan: [{ title: "Hooks", doneDay: "2026-11-17" }] }, "2026-11-17"), true);
    assert.equal(isLogged({ ...course, planDays: { skipped: ["2026-11-17"] } }, "2026-11-17"), true);
});

// ---------- the API ----------

let app, teacher, other, admin, courseId;
before(async () => {
    app = await startApp("course-plan");
    const t = await app.createUser({ role: "teacher", program: "online" });
    teacher = await app.signIn(t.email);
    other = await app.signIn((await app.createUser({ role: "teacher", program: "online" })).email);
    admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "elevated" })).email);
    courseId = (await app.db.collection("online_courses").insertOne({
        title: "React Native", slug: "react-native-plan", teachers: [t._id], published: true, availability: "open", price: 0,
        roadmap: [{ title: "Components" }, { title: "Navigation" }], schedule: { days: ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"], time: "00:00 – 00:01" },
        approval: { status: "approved" }, createdAt: new Date(), updatedAt: new Date()
    })).insertedId;
});
after(async () => { await app?.stop(); });

test("teachers build the plan, tick topics and keep ticks when the list changes", async () => {
    const url = `/api/online/teach/${courseId}/plan`;
    const empty = await app.call("GET", url, { cookie: teacher });
    assert.equal(empty.status, 200, JSON.stringify(empty.data));
    assert.deepEqual(empty.data.data.roadmap, ["Components", "Navigation"]);
    assert.equal(empty.data.data.plan.length, 0);
    // the class that counts: today's once it is over, else yesterday's (for the first half hour of the Somali day,
    // 21:00 – 21:30 UTC, today's 00:00 class is still within its grace time), so the test passes at any hour
    const classDay = empty.data.data.lastClass.day;
    assert.ok([empty.data.data.today, new Date(Date.parse(`${empty.data.data.today}T12:00:00Z`) - 86400000).toISOString().slice(0, 10)].includes(classDay), classDay);
    assert.equal((await app.call("GET", url, { cookie: other })).status, 404, "not their course");

    const saved = await app.call("PUT", url, { cookie: teacher, body: { topics: [{ title: "Components" }, { title: "Navigation" }, { title: " " }] } });
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
    const [first, second] = saved.data.data.plan;
    assert.equal(saved.data.data.plan.length, 2, "blank topics are left out");

    const ticked = await app.call("PATCH", `${url}/${first._id}`, { cookie: teacher, body: { done: true, note: "Built the first screen", day: classDay } });
    assert.equal(ticked.status, 200, JSON.stringify(ticked.data));
    assert.equal(ticked.data.data.plan[0].note, "Built the first screen");
    assert.equal(ticked.data.data.plan[0].doneDay, classDay);
    // class every day, already over: that class is logged by the tick
    assert.deepEqual(ticked.data.data.lastClass, { day: classDay, logged: true });

    // reorder and add: the tick stays with its topic
    const moved = await app.call("PUT", url, { cookie: admin, body: { topics: [{ _id: second._id, title: "Navigation" }, { title: "State" }, { _id: first._id, title: "Components (basics)" }] } });
    assert.equal(moved.status, 200, JSON.stringify(moved.data));
    assert.deepEqual(moved.data.data.plan.map((t) => [t.title, Boolean(t.doneAt)]), [["Navigation", false], ["State", false], ["Components (basics)", true]]);

    const future = await app.call("PATCH", `${url}/${second._id}`, { cookie: teacher, body: { done: true, day: "2999-01-01" } });
    assert.equal(future.status, 400);
    const undone = await app.call("PATCH", `${url}/${first._id}`, { cookie: teacher, body: { done: false } });
    assert.equal(undone.data.data.plan[2].doneAt, null);
    assert.equal(undone.data.data.lastClass.logged, false);

    const skipped = await app.call("POST", `${url}/skip`, { cookie: teacher, body: { day: classDay } });
    assert.equal(skipped.status, 200, JSON.stringify(skipped.data));
    assert.equal(skipped.data.data.lastClass.logged, true);
});
