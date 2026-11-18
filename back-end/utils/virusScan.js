// Virus scanning of uploaded files with ClamAV (the clamd service), and what happens when no scanner is set up.
//
// Set up on the server (Ubuntu): sudo apt install clamav-daemon && sudo systemctl enable --now clamav-daemon clamav-freshclam
// then in .env:  CLAMAV_SOCKET=/var/run/clamav/clamd.ctl   (or CLAMAV_HOST=127.0.0.1 + CLAMAV_PORT=3310)
// and in /etc/clamav/clamd.conf raise StreamMaxLength to CLAMAV_MAX_MB (default here 200M).
//
// The file is streamed to clamd with its INSTREAM command (the documented protocol: "zINSTREAM\0", chunks of
// [4-byte length][data], a zero-length chunk, then one answer: "stream: OK" or "stream: <name> FOUND").
//
// Rules:
//   - scanner set up: every uploaded document, picture and lesson file is scanned; an infected file is refused and
//     deleted; when the scan cannot be done (scanner down, file larger than CLAMAV_MAX_MB) the file is refused too
//     ("fail closed"), except pictures and PDFs above the size limit, which were already checked byte by byte.
//   - no scanner set up: the file types that can carry harmful code — programs (.exe, .msi, .apk…), archives
//     (.zip, .rar, .7z, which can hide programs) and old Office files with macros (.doc, .xls, .ppt) — are refused.
//     Pictures, PDFs, modern Office files (.docx…), text and design files are allowed (their content is checked).
//     ALLOW_UNSCANNED_UPLOADS=true turns this off (not recommended; e.g. a test machine without ClamAV).
import net from "net";
import fs from "fs";

const MB = 1024 * 1024;
export const RISKY_EXTENSIONS = new Set([".exe", ".msi", ".dmg", ".pkg", ".apk", ".deb", ".appimage", ".zip", ".rar", ".7z", ".doc", ".xls", ".ppt"]);

const settings = () => ({
    socket: process.env.CLAMAV_SOCKET || "",
    host: process.env.CLAMAV_HOST || "",
    port: Number(process.env.CLAMAV_PORT) || 3310,
    maxBytes: (Number(process.env.CLAMAV_MAX_MB) || 200) * MB,
    timeoutMs: Number(process.env.CLAMAV_TIMEOUT_MS) || 120000
});
export const scannerConfigured = () => Boolean(settings().socket || settings().host);

/** Streams a file to clamd → { clean: true } | { infected: true, virus } | { error } (never throws) */
export const scanFile = (filePath) => new Promise((resolve) => {
    const { socket: socketPath, host, port, timeoutMs } = settings();
    let answer = "", done = false;
    const finish = (result) => { if (done) return; done = true; client.destroy(); resolve(result); };
    const client = socketPath ? net.createConnection(socketPath) : net.createConnection({ host, port });
    client.setTimeout(timeoutMs, () => finish({ error: "the virus scanner did not answer in time" }));
    client.on("error", (error) => finish({ error: `the virus scanner could not be reached (${error.code || error.message})` }));
    client.on("data", (chunk) => { answer += chunk.toString("utf8"); });
    client.on("end", () => {
        const text = answer.replace(/\0/g, "").trim();
        if (/^stream: OK$/i.test(text)) return finish({ clean: true });
        const found = text.match(/^stream: (.+) FOUND$/i);
        if (found) return finish({ infected: true, virus: found[1] });
        return finish({ error: `the virus scanner answered: ${text || "nothing"}` });
    });
    client.on("connect", () => {
        client.write("zINSTREAM\0");
        const stream = fs.createReadStream(filePath, { highWaterMark: 64 * 1024 });
        stream.on("data", (data) => {
            const size = Buffer.alloc(4);
            size.writeUInt32BE(data.length);
            if (!client.write(Buffer.concat([size, data]))) {
                stream.pause();
                client.once("drain", () => stream.resume());
            }
        });
        stream.on("end", () => client.write(Buffer.alloc(4)));   // zero-length chunk: end of the file
        stream.on("error", (error) => finish({ error: `the file could not be read (${error.message})` }));
    });
});

/**
 * May this saved upload be kept? → null when it may, or the message to show when it is refused (the caller deletes it).
 *   file: { path, size, ext (".pdf"), label ("ID document") }, contentChecked: its first bytes were already verified
 */
export const uploadProblem = async ({ path, size, ext, label }, { contentChecked = false } = {}) => {
    const what = label || "This file";
    if (!scannerConfigured()) {
        if (RISKY_EXTENSIONS.has(ext) && process.env.ALLOW_UNSCANNED_UPLOADS !== "true") {
            return `${what}: programs, archives and old Office files (.doc, .xls, .ppt) can only be uploaded once the virus scanner is set up. Add the official download link instead, or save the document as PDF or .docx.`;
        }
        return null;
    }
    if (size > settings().maxBytes) {
        if (contentChecked && !RISKY_EXTENSIONS.has(ext)) return null;
        return `${what} is too large to be checked for viruses (over ${Math.round(settings().maxBytes / MB)} MB). Add the official download link instead.`;
    }
    const result = await scanFile(path);
    if (result.clean) return null;
    if (result.infected) {
        console.warn(`Upload refused: ${result.virus} found in ${what} (${path})`);
        return `${what} was refused: the virus scanner found ${result.virus}.`;
    }
    console.error("Virus scan failed:", result.error);
    return `${what} could not be checked for viruses right now. Please try again in a few minutes.`;
};
