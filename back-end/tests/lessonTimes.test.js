// Self-paced lesson times: kept to the second (37:42, 1:20:43), older whole-minute times still work
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app, admin;
before(async () => {
    app = await startApp("lesson-times");
    admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "elevated" })).email);
});
after(async () => { await app?.stop(); });

const course = (lessons) => ({
    title: "Timed course", category: "programming", level: "Beginner", color: "blue", price: 5,
    sections: [{ title: "Section one", lessons }]
});

test("a lesson keeps its exact time; the course total adds them up", async () => {
    const made = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: course([
        { title: "Long lesson", durationSeconds: 4843 },   // 1:20:43
        { title: "Short lesson", durationSeconds: 2262 },  // 37:42
        { title: "Old lesson", durationMinutes: 10 },      // an older client: whole minutes
        { title: "No time" }
    ]) });
    assert.equal(made.status, 201, JSON.stringify(made.data));
    const [long, short, old, none] = made.data.data.sections[0].lessons;
    assert.equal(long.durationSeconds, 4843);
    assert.equal(long.durationMinutes, 81, "minutes are rounded up");
    assert.equal(short.durationSeconds, 2262);
    assert.equal(old.durationSeconds, 600);
    assert.equal(none.durationSeconds, null);
    assert.equal(made.data.data.minutes, Math.round((4843 + 2262 + 600) / 60));
});

test("times that cannot be right are refused", async () => {
    for (const durationSeconds of [0, -5, 1.5, 36001, "abc"]) {
        const res = await app.call("POST", "/api/offline/manage/courses", { cookie: admin, body: course([{ title: "Bad time", durationSeconds }]) });
        assert.equal(res.status, 400, `${durationSeconds}: ${JSON.stringify(res.data)}`);
        assert.match(res.data.message, /time must be from 0:01 to 10:00:00/);
    }
});
