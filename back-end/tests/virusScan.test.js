// Virus scanning of uploads (ClamAV clamd, here a stand-in that speaks the same protocol) and the rules without a scanner
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import os from "os";
import path from "path";
import { startApp } from "./helpers.js";
import { startClamdMock, MARKER } from "./clamdMock.js";
import { scanFile } from "../utils/virusScan.js";

const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4c50000000049454e44ae426082", "hex");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "samaale-scan-"));
const write = (name, content) => { const p = path.join(dir, name); fs.writeFileSync(p, content); return p; };
after(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("the clamd client", () => {
    let clamd, slow;
    before(async () => { clamd = await startClamdMock(); slow = await startClamdMock({ hang: true }); });
    after(async () => { await clamd.close(); await slow.close(); });
    const withScanner = async (port, fn, timeout) => {
        const saved = { ...process.env };
        Object.assign(process.env, { CLAMAV_HOST: "127.0.0.1", CLAMAV_PORT: String(port), ...(timeout && { CLAMAV_TIMEOUT_MS: String(timeout) }) });
        try { return await fn(); } finally { process.env = saved; }
    };

    test("clean, infected, large files in many chunks, scanner down, scanner hanging", async () => {
        assert.deepEqual(await withScanner(clamd.port, () => scanFile(write("clean.txt", "hello"))), { clean: true });
        assert.deepEqual(await withScanner(clamd.port, () => scanFile(write("bad.txt", `abc ${MARKER} xyz`))), { infected: true, virus: "Samaale.Test.Virus" });
        // 3 MB: sent in many chunks, the marker at the very end
        assert.equal((await withScanner(clamd.port, () => scanFile(write("big.bin", Buffer.concat([Buffer.alloc(3 * 1024 * 1024, 7), Buffer.from(MARKER)]))))).infected, true);
        assert.ok((await withScanner(1, () => scanFile(write("x.txt", "x")))).error, "nothing listens on port 1");
        assert.match((await withScanner(slow.port, () => scanFile(write("y.txt", "y")), 500)).error, /did not answer/);
    });
});

describe("uploads with the scanner", () => {
    let app, clamd, admin, student, storage;
    before(async () => {
        clamd = await startClamdMock();
        // a throwaway storage folder: the tests never write into the real video / materials storage
        storage = fs.mkdtempSync(path.join(os.tmpdir(), "samaale-scan-store-"));
        app = await startApp("virus-scan", { CLAMAV_HOST: "127.0.0.1", CLAMAV_PORT: String(clamd.port), VIDEO_STORAGE_DIR: storage });
        admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "elevated" })).email);
        const s = await app.createUser({ role: "student" });
        student = await app.signIn(s.email);
    });
    after(async () => { await app?.stop(); await clamd?.close(); fs.rmSync(storage, { recursive: true, force: true }); });
    const upload = async (url, field, name, content, cookie, type) => {
        const form = new FormData();
        form.append(field, new Blob([content], type ? { type } : {}), name);
        const res = await fetch(`${app.base}${url}`, { method: "POST", headers: { Cookie: cookie }, body: form });
        return { status: res.status, data: await res.json() };
    };

    test("an infected lesson file, program or profile photo is refused and deleted; clean files pass", async () => {
        const before = clamd.scans.length;
        const bad = await upload("/api/offline/manage/materials", "file", "notes.txt", `lesson notes ${MARKER}`, admin);
        assert.equal(bad.status, 400);
        assert.match(bad.data.message, /virus scanner found Samaale\.Test\.Virus/);
        assert.equal((await upload("/api/offline/manage/materials", "file", "setup.exe", `MZ ${MARKER}`, admin)).status, 400);
        assert.equal((await upload("/api/offline/manage/materials", "file", "setup.exe", "MZ clean installer", admin)).status, 201, "a clean program is allowed with a scanner");
        assert.equal((await upload("/api/offline/manage/materials", "file", "Slides.pdf", "%PDF-1.4 clean", admin)).status, 201);
        const photo = await upload("/api/auth/avatar", "profilePhoto", "me.png", Buffer.concat([PNG, Buffer.from(MARKER)]), student, "image/png");
        assert.equal(photo.status, 400, JSON.stringify(photo.data));
        assert.ok(clamd.scans.length >= before + 5, "every upload went through the scanner");
        // nothing infected was kept
        const folder = path.join(storage, "materials");
        for (const name of fs.readdirSync(folder)) assert.ok(!fs.readFileSync(path.join(folder, name)).includes(MARKER), `${name} kept`);
    });

    test("when the scanner is down, files that need a scan are refused (fail closed)", async () => {
        await clamd.close();
        const res = await upload("/api/offline/manage/materials", "file", "notes.txt", "notes", admin);
        assert.equal(res.status, 400);
        assert.match(res.data.message, /could not be checked for viruses/);
        clamd = await startClamdMock();
    });
});

describe("uploads without a scanner", () => {
    let app, admin, storage;
    before(async () => {
        storage = fs.mkdtempSync(path.join(os.tmpdir(), "samaale-noscan-store-"));
        app = await startApp("no-scanner", { CLAMAV_HOST: "", CLAMAV_SOCKET: "", ALLOW_UNSCANNED_UPLOADS: "", VIDEO_STORAGE_DIR: storage });
        admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "elevated" })).email);
    });
    after(async () => { await app?.stop(); fs.rmSync(storage, { recursive: true, force: true }); });

    test("programs, archives and macro Office files are refused; safe types still work", async () => {
        const send = async (name, content) => {
            const form = new FormData();
            form.append("file", new Blob([content]), name);
            return (await fetch(`${app.base}/api/offline/manage/materials`, { method: "POST", headers: { Cookie: admin }, body: form })).status;
        };
        for (const name of ["setup.exe", "app.apk", "project.zip", "old.doc", "sheet.xls"]) assert.equal(await send(name, "MZ"), 400, name);
        assert.equal(await send("Slides.pdf", "%PDF-1.4"), 201);
        assert.equal(await send("notes.txt", "hello"), 201);
    });
});
