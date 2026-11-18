// Video length read from the file header (utils/videoDuration.js), on small hand-made MP4 and WebM files
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import os from "os";
import path from "path";
import { videoSeconds } from "../utils/videoDuration.js";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "samaale-duration-"));
after(() => fs.rmSync(dir, { recursive: true, force: true }));
const write = (name, buffer) => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, buffer);
    return file;
};

const box = (type, ...parts) => {
    const body = Buffer.concat(parts);
    const head = Buffer.alloc(8);
    head.writeUInt32BE(8 + body.length, 0);
    head.write(type, 4, "latin1");
    return Buffer.concat([head, body]);
};
const mvhd = (timescale, duration) => {
    const b = Buffer.alloc(100);   // version 0: flags, times, timescale, duration, then the rest
    b.writeUInt32BE(timescale, 12);
    b.writeUInt32BE(duration, 16);
    return box("mvhd", b);
};

test("MP4: length from moov/mvhd, at the start or the end of the file", async () => {
    const ftyp = box("ftyp", Buffer.from("isom0000isomavc1", "latin1"));
    const mdat = box("mdat", Buffer.alloc(5000, 7));
    const moov = box("moov", mvhd(1000, 754321));          // 754.321 s → 754
    assert.equal(await videoSeconds(write("start.mp4", Buffer.concat([ftyp, moov, mdat]))), 754);
    assert.equal(await videoSeconds(write("end.mp4", Buffer.concat([ftyp, mdat, moov]))), 754);
    assert.equal(await videoSeconds(write("broken.mp4", Buffer.concat([ftyp, mdat]))), null);
});

test("WebM: length from Segment Info Duration and TimecodeScale", async () => {
    const element = (id, body) => {
        const size = Buffer.from([0x80 | body.length]);   // one-byte size (body under 127 bytes)
        return Buffer.concat([id, size, body]);
    };
    const duration = Buffer.alloc(8);
    duration.writeDoubleBE(95500);                           // 95 500 ms with the default scale → 95.5 s → 96
    const info = element(Buffer.from([0x15, 0x49, 0xa9, 0x66]), Buffer.concat([
        element(Buffer.from([0x2a, 0xd7, 0xb1]), Buffer.from([0x0f, 0x42, 0x40])),   // TimecodeScale 1 000 000
        element(Buffer.from([0x44, 0x89]), duration)
    ]));
    const ebml = element(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.from([0x42, 0x86, 0x81, 0x01]));
    // a Segment of unknown size (live recordings), then Info
    const segment = Buffer.concat([Buffer.from([0x18, 0x53, 0x80, 0x67, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]), info, Buffer.alloc(200)]);
    assert.equal(await videoSeconds(write("clip.webm", Buffer.concat([ebml, segment]))), 96);
});

test("a missing file has no length", async () => {
    assert.equal(await videoSeconds(path.join(dir, "nope.mp4")), null);
});
