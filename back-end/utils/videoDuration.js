import fs from "fs";

// How long a video file plays, in seconds, read from the file's own header (no extra tools needed):
//   MP4  the "mvhd" box inside "moov" (which may sit at the start or the end of the file)
//   WebM the Segment Info "Duration" (with its TimecodeScale)
// Returns null when the length cannot be read. Only small parts of the file are read, never the whole video.

const read = async (fd, position, length) => {
    const buffer = Buffer.alloc(length);
    const { bytesRead } = await fd.read(buffer, 0, length, position);
    return buffer.subarray(0, bytesRead);
};

// ---------- MP4 ----------

const mvhdSeconds = (box) => {
    // box = the mvhd content: version (1) flags (3) then times
    const version = box[0];
    if (version === 1) {
        if (box.length < 32) return null;
        const timescale = box.readUInt32BE(20);
        const duration = Number(box.readBigUInt64BE(24));
        return timescale ? duration / timescale : null;
    }
    if (box.length < 20) return null;
    const timescale = box.readUInt32BE(12);
    const duration = box.readUInt32BE(16);
    return timescale ? duration / timescale : null;
};

// The children of a box: [type, contentStart, contentEnd]
const children = (buffer, start = 0, end = buffer.length) => {
    const list = [];
    let at = start;
    while (at + 8 <= end) {
        let size = buffer.readUInt32BE(at);
        const type = buffer.toString("latin1", at + 4, at + 8);
        let header = 8;
        if (size === 1) {
            if (at + 16 > end) break;
            size = Number(buffer.readBigUInt64BE(at + 8));
            header = 16;
        } else if (size === 0) size = end - at;
        if (size < header) break;
        list.push([type, at + header, Math.min(at + size, end)]);
        at += size;
    }
    return list;
};

const mp4Seconds = async (fd, fileSize) => {
    // walk the top-level boxes by their headers until "moov"
    let at = 0;
    while (at + 8 <= fileSize) {
        const head = await read(fd, at, 16);
        if (head.length < 8) return null;
        let size = head.readUInt32BE(0);
        const type = head.toString("latin1", 4, 8);
        let header = 8;
        if (size === 1) {
            size = Number(head.readBigUInt64BE(8));
            header = 16;
        } else if (size === 0) size = fileSize - at;
        if (size < header) return null;
        if (type === "moov") {
            const length = Math.min(size - header, 64 * 1024 * 1024);
            const moov = await read(fd, at + header, length);
            const mvhd = children(moov).find(([t]) => t === "mvhd");
            return mvhd ? mvhdSeconds(moov.subarray(mvhd[1], mvhd[2])) : null;
        }
        at += size;
    }
    return null;
};

// ---------- WebM (EBML) ----------

// An EBML variable-length number at `at`: { value, length }
const vint = (buffer, at, keepMarker = false) => {
    const first = buffer[at];
    if (first === undefined) return null;
    let length = 1;
    while (length <= 8 && !(first & (0x80 >> (length - 1)))) length++;
    if (length > 8 || at + length > buffer.length) return null;
    let value = keepMarker ? first : first & (0xff >> length);
    for (let i = 1; i < length; i++) value = value * 256 + buffer[at + i];
    return { value, length };
};

const webmSeconds = async (fd) => {
    const buffer = await read(fd, 0, 1024 * 1024);   // Segment Info comes first in the file
    const ID_SEGMENT = 0x18538067, ID_INFO = 0x1549a966, ID_DURATION = 0x4489, ID_SCALE = 0x2ad7b1;
    // walk elements, entering the Segment and Info containers
    const walk = (start, end) => {
        let at = start, duration = null, scale = 1000000;
        while (at < end) {
            const id = vint(buffer, at, true);
            if (!id) break;
            const size = vint(buffer, at + id.length);
            if (!size) break;
            const body = at + id.length + size.length;
            const unknown = size.value === 2 ** (7 * size.length) - 1;
            const stop = unknown ? end : Math.min(body + size.value, end);
            if (id.value === ID_SEGMENT || id.value === ID_INFO) {
                const found = walk(body, stop);
                if (found) return found;
                if (id.value === ID_INFO) return null;
            } else if (id.value === ID_DURATION) {
                duration = size.value === 4 ? buffer.readFloatBE(body) : size.value === 8 ? buffer.readDoubleBE(body) : null;
            } else if (id.value === ID_SCALE) {
                scale = 0;
                for (let i = 0; i < size.value; i++) scale = scale * 256 + buffer[body + i];
            }
            if (duration !== null && start !== 0) return (duration * scale) / 1e9;
            at = unknown ? end : body + size.value;
        }
        return duration !== null ? (duration * scale) / 1e9 : null;
    };
    return walk(0, buffer.length);
};

export const videoSeconds = async (filePath) => {
    let fd;
    try {
        fd = await fs.promises.open(filePath, "r");
        const { size } = await fd.stat();
        const magic = await read(fd, 0, 12);
        const seconds = magic.readUInt32BE(0) === 0x1a45dfa3 ? await webmSeconds(fd) : await mp4Seconds(fd, size);
        return Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : null;
    } catch {
        return null;
    } finally {
        await fd?.close().catch(() => {});
    }
};
