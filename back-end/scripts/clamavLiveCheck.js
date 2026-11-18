// Checks uploads against a REAL ClamAV (clamd) on a throwaway server and database:
//   CLAMAV_HOST=127.0.0.1 CLAMAV_PORT=3310 node back-end/scripts/clamavLiveCheck.js
// (on the production server use CLAMAV_SOCKET=/var/run/clamav/clamd.ctl instead). It uses the EICAR test file,
// the harmless file every antivirus is built to detect. Prints PASS / FAIL lines; exits 1 on any FAIL.
import net from "net";
import { startApp } from "../tests/helpers.js";

// built from parts so that this script file itself is not taken for a test virus
const EICAR = ["X5O!P%@AP[4\\PZX54(P^)7CC)7}$", "EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"].join("");
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4c50000000049454e44ae426082", "hex");
const target = process.env.CLAMAV_SOCKET ? { path: process.env.CLAMAV_SOCKET } : { host: process.env.CLAMAV_HOST || "127.0.0.1", port: Number(process.env.CLAMAV_PORT) || 3310 };
// A ZIP archive with one stored (uncompressed) file
const crc32 = (buf) => {
    let c = ~0;
    for (const byte of buf) { c ^= byte; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
    return ~c >>> 0;
};
const zipOf = (name, data) => {
    const n = Buffer.from(name), crc = crc32(data);
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(n.length, 26);
    const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(n.length, 28);
    const body = Buffer.concat([local, n, data]);
    const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10);
    end.writeUInt32LE(46 + n.length, 12); end.writeUInt32LE(body.length, 16);
    return Buffer.concat([body, central, n, end]);
};
let failures = 0;
const check = (name, ok, detail = "") => { if (!ok) failures++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`); };

// 1. straight to clamd, from memory (no file on disk)
const instream = (bytes) => new Promise((resolve) => {
    const socket = net.createConnection(target, () => {
        const size = Buffer.alloc(4);
        size.writeUInt32BE(bytes.length);
        socket.end(Buffer.concat([Buffer.from("zINSTREAM\0"), size, bytes, Buffer.alloc(4)]));
    });
    let answer = "";
    socket.on("data", (d) => { answer += d; });
    socket.on("close", () => resolve(answer.replace(/\0/g, "").trim()));
    socket.on("error", (e) => resolve(`error: ${e.message}`));
});
const clean = await instream(Buffer.from("a perfectly normal lesson note"));
check("clamd answers for a clean file", clean === "stream: OK", clean);
const virus = await instream(Buffer.from(EICAR));
check("clamd detects the EICAR test virus", /Eicar.*FOUND/i.test(virus), virus);

// 2. through the website: a throwaway server whose uploads go to the real clamd
const app = await startApp("clamav-live", { CLAMAV_HOST: "", CLAMAV_SOCKET: "", ...(target.path ? { CLAMAV_SOCKET: target.path } : { CLAMAV_HOST: target.host, CLAMAV_PORT: String(target.port) }) });
try {
    const admin = await app.signInAdmin((await app.createUser({ role: "admin", accessLevel: "elevated" })).email);
    const student = await app.signIn((await app.createUser({ role: "student" })).email);
    const send = async (url, field, name, content, cookie, type) => {
        const form = new FormData();
        form.append(field, new Blob([content], type ? { type } : {}), name);
        try {
            const res = await fetch(`${app.base}${url}`, { method: "POST", headers: { Cookie: cookie }, body: form });
            return { status: res.status, message: (await res.json().catch(() => ({}))).message || "" };
        } catch (error) {
            return { status: 0, message: error.message };
        }
    };
    const pdf = await send("/api/offline/manage/materials", "file", "Slides.pdf", "%PDF-1.4 clean lesson slides", admin);
    check("a clean PDF lesson file is scanned and accepted", pdf.status === 201, `${pdf.status} ${pdf.message}`);
    const photo = await send("/api/auth/avatar", "profilePhoto", "me.png", PNG, student, "image/png");
    check("a clean profile photo is scanned and accepted", photo.status === 200, `${photo.status} ${photo.message}`);
    const infected = await send("/api/offline/manage/materials", "file", "notes.txt", EICAR, admin);
    check("an infected lesson file is refused", infected.status === 400, `${infected.status} ${infected.message}`);
    // (the EICAR standard only counts the test text at the very start of a file, so it is not put after other bytes)
    const program = await send("/api/offline/manage/materials", "file", "setup.exe", EICAR, admin);
    check("an infected program is refused", program.status === 400, `${program.status} ${program.message}`);
    const archive = await send("/api/offline/manage/materials", "file", "project.zip", zipOf("tools/eicar.com", Buffer.from(EICAR)), admin);
    check("a virus hidden inside a ZIP archive is refused (ClamAV opens archives)", archive.status === 400, `${archive.status} ${archive.message}`);
    const cleanZip = await send("/api/offline/manage/materials", "file", "starter.zip", zipOf("index.html", Buffer.from("<h1>Hello</h1>")), admin);
    check("a clean ZIP archive is accepted", cleanZip.status === 201, `${cleanZip.status} ${cleanZip.message}`);
} finally {
    await app.stop();
}
process.exit(failures ? 1 : 0);
