// The Contact page: admins set the address, map and contact details and switch every part on or off
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";
import { mapTarget } from "../utils/contactPage.js";

let app, superAdmin, standard;
before(async () => {
    app = await startApp("contact-page");
    superAdmin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "super_admin" })).email);
    standard = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "standard" })).email);
});
after(async () => { await app?.stop(); });

test("the map address can be typed, pasted as a Google Maps link or given as coordinates", () => {
    assert.equal(mapTarget("KM4, Mogadishu"), "KM4, Mogadishu");
    assert.equal(mapTarget("2.0469, 45.3182"), "2.0469,45.3182");
    assert.equal(mapTarget("https://www.google.com/maps/place/Mogadishu/@2.0469,45.3182,13z"), "2.0469,45.3182");
    assert.equal(mapTarget("https://maps.google.com/?q=Samaale+Academy"), "Samaale Academy");
    assert.equal(mapTarget("https://example.com/whatever"), "");
});

test("visitors see the defaults, with a map", async () => {
    const res = await app.call("GET", "/api/public/contact");
    assert.equal(res.status, 200);
    assert.ok(res.data.data.map.embed.startsWith("https://www.google.com/maps?q="));
    assert.ok(res.data.data.whatsapp);
});

test("only admins with the settings area may change it, and switched-off parts disappear", async () => {
    const page = (await app.call("GET", "/api/admin/contact-page", { cookie: superAdmin })).data.data;
    assert.equal((await app.call("GET", "/api/admin/contact-page", { cookie: standard })).status, 403);

    const saved = await app.call("PUT", "/api/admin/contact-page", { cookie: superAdmin, body: {
        ...page, address: "KM4, Hodan, Mogadishu", mapQuery: "2.0469, 45.3182", mapZoom: 17,
        show: { ...page.show, phone: false, hours: false }
    } });
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
    const shown = (await app.call("GET", "/api/public/contact")).data.data;
    assert.equal(shown.address, "KM4, Hodan, Mogadishu");
    assert.equal(shown.phone, "");
    assert.deepEqual(shown.hours, []);
    assert.ok(shown.map.embed.includes(encodeURIComponent("2.0469,45.3182")) && shown.map.embed.includes("z=17"));

    // the map switched off: no map is sent
    await app.call("PUT", "/api/admin/contact-page", { cookie: superAdmin, body: { ...page, show: { ...page.show, map: false } } });
    assert.equal((await app.call("GET", "/api/public/contact")).data.data.map, null);

    // checks: a switched-on part needs its value, numbers and email must be valid
    assert.equal((await app.call("PUT", "/api/admin/contact-page", { cookie: superAdmin, body: { ...page, email: "" } })).status, 400);
    assert.equal((await app.call("PUT", "/api/admin/contact-page", { cookie: superAdmin, body: { ...page, whatsapp: "call me" } })).status, 400);
    assert.equal((await app.call("PUT", "/api/admin/contact-page", { cookie: superAdmin, body: { ...page, email: "", show: { ...page.show, email: false } } })).status, 200);
});
