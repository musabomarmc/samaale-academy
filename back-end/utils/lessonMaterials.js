import fs from "fs";
import path from "path";
import { LESSON_DIR, MATERIAL_DIR, MATERIAL_RE, MATERIAL_TYPES, materialType } from "../config/upload.js";
import { PLATFORMS } from "../models/onlineLesson.model.js";
import { parseVideoLink } from "./videoLink.js";
import { NO_LINK } from "./videoAccess.js";

// Lesson materials shared by Online lessons and self-paced course lessons: links, uploaded files (documents, pictures,
// archives, design files, audio) and programs to install (an official download link, or an installer an admin uploaded).

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isWebLink = (value) => {
    try {
        return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
        return false;
    }
};

export const MAX_MATERIALS = 20;
export const NO_SOFTWARE = "An admin has turned off program uploads for your account. Add the official download link instead.";
// A material link that is really a lesson video (YouTube, Vimeo, a direct .mp4 / .webm). Google Drive is left alone:
// teachers share documents through it too.
const isVideoLink = (url) => ["youtube", "vimeo", "file"].includes(parseVideoLink(url)?.provider);

// The folder that holds an uploaded material: private storage, or the old folder inside the project; null if it is gone
export const materialDir = (filename) => {
    if (!MATERIAL_RE.test(filename)) return null;
    if (fs.existsSync(path.join(MATERIAL_DIR, filename))) return MATERIAL_DIR;
    return fs.existsSync(path.join(LESSON_DIR, filename)) ? LESSON_DIR : null;
};

// A material the teacher uploaded earlier, as the form sends it back; null if it is not a real upload
const readFile = (value) => {
    const filename = String(value?.filename || "");
    if (!materialDir(filename)) return null;
    const sha256 = /^[a-f0-9]{64}$/.test(String(value.sha256 || "")) ? value.sha256 : undefined;
    return { filename, originalName: text(value.originalName, 200) || filename, mimeType: MATERIAL_TYPES[path.extname(filename)].mime, size: Number(value.size) || 0, ...(sha256 && { sha256 }) };
};

// Checks and cleans a lesson's materials. `kept` = file names the lesson already had (a teacher may keep an installer an admin
// added), `software` = may this account add new installers, `videoLinks` = may it add video links (a teacher whose video
// links an admin turned off cannot slip one in as a material; links in `keptUrls`, already in the lesson, stay).
// Returns { resources } or { error }.
export const readResources = (list, { kept = new Set(), software = false, videoLinks = true, keptUrls = new Set(), where = "" } = {}) => {
    const resources = [];
    const prefix = where ? `${where}: ` : "";
    for (const r of Array.isArray(list) ? list : []) {
        const label = text(r?.label, 80), url = text(r?.url, 500);
        const program = { platform: PLATFORMS.includes(r?.platform) ? r.platform : "any", ...(text(r?.note, 600) && { note: text(r.note, 600) }) };
        if (r?.file) {
            const file = readFile(r.file);
            if (!file) return { error: `${prefix}An uploaded material was not found. Please upload it again.` };
            const kind = materialType(file.filename).kind;
            if (kind === "software" && !software && !kept.has(file.filename)) return { error: prefix + NO_SOFTWARE };
            resources.push({ label: label || file.originalName.slice(0, 80), kind, file, ...(kind === "software" && program) });
            continue;
        }
        if (!label && !url) continue;
        const isProgram = r?.kind === "software";
        if (!label || !isWebLink(url)) {
            return { error: prefix + (isProgram ? "Every program needs a name and its official download link starting with https://" : "Every material needs a name and a link starting with https://") };
        }
        if (!videoLinks && !isProgram && isVideoLink(url) && !keptUrls.has(url)) return { error: prefix + NO_LINK };
        resources.push({ label, kind: isProgram ? "software" : "link", url, ...(isProgram && program) });
    }
    if (resources.length > MAX_MATERIALS) return { error: `${prefix}A lesson can have up to ${MAX_MATERIALS} materials` };
    return { resources };
};

// Opened in the browser; everything else downloads with its original name
const INLINE = [".pdf", ".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp3"];

// Sends an uploaded material (after the caller checked access). ?download=1 always downloads.
export const sendMaterial = (req, res, filename, originalName) => {
    const dir = materialDir(filename);
    if (!dir) return res.status(404).json({ success: false, message: "File not found" });
    const ext = path.extname(filename);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
    // Opened in the browser or downloaded, the file keeps its original name (tab title, "Save as")
    const name = (originalName || filename).replace(/[\r\n"]/g, "");
    const how = !INLINE.includes(ext) || req.query.download === "1" ? "attachment" : "inline";
    res.setHeader("Content-Disposition", `${how}; filename="${name.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`);
    return res.sendFile(filename, { root: dir, headers: { "Content-Type": MATERIAL_TYPES[ext].mime } });
};
