// Packs a folder the user picked (<input type="file" webkitdirectory>) into one .zip, in the browser, so it can be
// uploaded as a single lesson material with its sub-folders kept.
// Files are stored as they are (no compression: fast, and installers / media hardly shrink anyway). The zip is a Blob
// made of the original File objects plus small headers, so even a folder of several GB is not copied into memory;
// each file is only read once to work out its CRC-32 checksum.
// Plain ZIP (no ZIP64): up to 4 GB in all and 65,000 files, more than the server accepts for one material.

export const ZIP_MAX_BYTES = 4 * 1024 ** 3 - 64 * 1024 ** 2;
export const ZIP_MAX_FILES = 65000;

const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
    }
    return table;
})();

// CRC-32 of a file, read in chunks; onBytes(n) reports progress
const crcOf = async (file, onBytes) => {
    let crc = 0xffffffff;
    const reader = file.stream().getReader();
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        for (let i = 0; i < value.length; i++) crc = CRC_TABLE[(crc ^ value[i]) & 0xff] ^ (crc >>> 8);
        onBytes(value.length);
    }
    return (crc ^ 0xffffffff) >>> 0;
};

// MS-DOS date and time, as zip headers store them
const dosTime = (ms) => {
    const d = new Date(ms || Date.now());
    return {
        time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
        date: (Math.max(d.getFullYear(), 1980) - 1980) << 9 | ((d.getMonth() + 1) << 5) | d.getDate()
    };
};

const header = (size, fill) => {
    const buffer = new ArrayBuffer(size);
    fill(new DataView(buffer));
    return new Uint8Array(buffer);
};

// The folder's name: the first part of the files' relative paths ("MyProject/src/a.js" → "MyProject")
export const folderName = (files) => (files[0]?.webkitRelativePath || "").split("/")[0] || "folder";

/**
 * files: the FileList / array from a folder picker. onProgress(percent) while checksums are worked out.
 * Returns a File "<folder>.zip". Throws an Error with a readable message when the folder is empty or too big.
 */
export const zipFolder = async (files, onProgress = () => {}) => {
    const list = [...files].filter((f) => !/(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini)$/i.test(f.webkitRelativePath || f.name));
    if (!list.length) throw new Error("This folder is empty.");
    if (list.length > ZIP_MAX_FILES) throw new Error("This folder has too many files. Zip it yourself and upload the .zip.");
    const total = list.reduce((n, f) => n + f.size, 0);
    if (total > ZIP_MAX_BYTES) throw new Error("This folder is bigger than 4 GB. Split it into smaller folders.");

    const encoder = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;
    let read = 0;
    for (const file of list) {
        const name = encoder.encode(file.webkitRelativePath || file.name);
        const crc = await crcOf(file, (n) => {
            read += n;
            onProgress(total ? Math.min(99, Math.round((read / total) * 100)) : 99);
        });
        const { time, date } = dosTime(file.lastModified);
        const local = header(30, (v) => {
            v.setUint32(0, 0x04034b50, true);   // local file header
            v.setUint16(4, 20, true);           // version needed
            v.setUint16(6, 0x0800, true);       // names are UTF-8
            v.setUint16(8, 0, true);            // stored, no compression
            v.setUint16(10, time, true);
            v.setUint16(12, date, true);
            v.setUint32(14, crc, true);
            v.setUint32(18, file.size, true);
            v.setUint32(22, file.size, true);
            v.setUint16(26, name.length, true);
            v.setUint16(28, 0, true);
        });
        parts.push(local, name, file);
        central.push(header(46, (v) => {
            v.setUint32(0, 0x02014b50, true);   // central directory entry
            v.setUint16(4, 20, true);
            v.setUint16(6, 20, true);
            v.setUint16(8, 0x0800, true);
            v.setUint16(10, 0, true);
            v.setUint16(12, time, true);
            v.setUint16(14, date, true);
            v.setUint32(16, crc, true);
            v.setUint32(20, file.size, true);
            v.setUint32(24, file.size, true);
            v.setUint16(28, name.length, true);
            v.setUint32(42, offset, true);      // where its local header starts
        }), name);
        offset += local.length + name.length + file.size;
    }
    const centralSize = central.reduce((n, p) => n + p.length, 0);
    const end = header(22, (v) => {
        v.setUint32(0, 0x06054b50, true);       // end of central directory
        v.setUint16(8, list.length, true);
        v.setUint16(10, list.length, true);
        v.setUint32(12, centralSize, true);
        v.setUint32(16, offset, true);
    });
    onProgress(100);
    return new File([...parts, ...central, end], `${folderName(list)}.zip`, { type: "application/zip" });
};
