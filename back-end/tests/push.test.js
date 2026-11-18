// Device notifications (Web Push): the public key, saving and removing this device's subscription
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

let app, cookie;
before(async () => {
    app = await startApp("push");
    const user = await app.createUser();
    cookie = await app.signIn(user.email);
});
after(async () => { await app?.stop(); });

test("a browser subscribes to device notifications and can stop", async () => {
    const key = await app.call("GET", "/api/push/key");
    assert.equal(key.status, 200);
    assert.match(key.data.data.publicKey, /^[A-Za-z0-9_-]{80,}$/);
    assert.equal((await app.call("GET", "/api/push/key")).data.data.publicKey, key.data.data.publicKey, "the same key every time");

    const sub = { endpoint: "https://fcm.googleapis.com/fcm/send/abc123", keys: { p256dh: "BNcR", auth: "tBHI" } };
    assert.equal((await app.call("POST", "/api/push/subscribe", { body: sub })).status, 401, "signed-in users only");
    assert.equal((await app.call("POST", "/api/push/subscribe", { cookie, body: { endpoint: "http://bad" } })).status, 400);
    // only the browser push services: never another site (the server sends requests to this address)
    assert.equal((await app.call("POST", "/api/push/subscribe", { cookie, body: { ...sub, endpoint: "https://169.254.169.254/latest" } })).status, 400);
    assert.equal((await app.call("POST", "/api/push/subscribe", { cookie, body: { ...sub, endpoint: "https://fcm.googleapis.com.evil.example/x" } })).status, 400);
    assert.equal((await app.call("POST", "/api/push/subscribe", { cookie, body: sub, headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14) Chrome/120" } })).status, 200);
    const devices = await app.call("GET", "/api/push/devices", { cookie });
    assert.equal(devices.data.data.length, 1);
    assert.equal(devices.data.data[0].device, "Chrome on Android");
    assert.equal((await app.call("POST", "/api/push/unsubscribe", { cookie, body: { endpoint: sub.endpoint } })).status, 200);
    assert.equal((await app.call("GET", "/api/push/devices", { cookie })).data.data.length, 0);
});
