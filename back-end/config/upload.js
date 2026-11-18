import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { pipeline } from "stream/promises";
import { fileURLToPath } from "url";
import { uploadProblem, RISKY_EXTENSIONS } from "../utils/virusScan.js";

const here = path.dirname(fileURLToPath(import.meta.url));

// back-end/uploads by default; UPLOAD_DIR moves it (the tests use a throwaway folder, so they never touch real files)
export const UPLOAD_ROOT = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.join(here, "..", "uploads");
// Profile photos are public; documents (IDs, CVs, certificates) are only served to admins
export const AVATAR_DIR = path.join(UPLOAD_ROOT, "avatars");
export const DOCUMENT_DIR = path.join(UPLOAD_ROOT, "documents");
fs.mkdirSync(AVATAR_DIR, { recursive: true });
fs.mkdirSync(DOCUMENT_DIR, { recursive: true });

const MB = 1024 * 1024;
const EXTENSIONS = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "application/pdf": ".pdf"
};
const IMAGE = ["image/jpeg", "image/png", "image/webp"];
const PDF = ["application/pdf"];
const IMAGE_OR_PDF = [...IMAGE, ...PDF];

// Every file field the sign-up forms may send
export const FILE_RULES = {
    profilePhoto: { label: "Profile photo", types: IMAGE, maxMB: 3, maxCount: 1, public: true },
    idDocument: { label: "ID document", types: IMAGE_OR_PDF, maxMB: 10, maxCount: 1 },
    cv: { label: "CV", types: PDF, maxMB: 10, maxCount: 1 },
    degreeCertificate: { label: "Degree certificate", types: IMAGE_OR_PDF, maxMB: 10, maxCount: 1 },
    transcript: { label: "Academic transcript", types: IMAGE_OR_PDF, maxMB: 10, maxCount: 1 },
    governmentId: { label: "Government ID", types: IMAGE_OR_PDF, maxMB: 10, maxCount: 1 },
    certifications: { label: "Professional certifications", types: IMAGE_OR_PDF, maxMB: 10, maxCount: 5 },
    samplePublication: { label: "Sample publication", types: PDF, maxMB: 10, maxCount: 1 },
    // Online course applications (e.g. a school certificate)
    applicationDocs: { label: "Application documents", types: IMAGE_OR_PDF, maxMB: 10, maxCount: 3 }
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, FILE_RULES[file.fieldname].public ? AVATAR_DIR : DOCUMENT_DIR),
    // Random name + extension from the checked mime type (never trust the original file name)
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + EXTENSIONS[file.mimetype])
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * MB, files: 12 },
    fileFilter: (req, file, cb) => {
        const rule = FILE_RULES[file.fieldname];
        if (!rule) return cb(new Error(`Unexpected file field: ${file.fieldname}`));
        if (!rule.types.includes(file.mimetype)) {
            const allowed = rule.types.map((type) => EXTENSIONS[type].slice(1).toUpperCase()).join(", ");
            return cb(new Error(`${rule.label} must be one of: ${allowed}`));
        }
        cb(null, true);
    }
});

// ---------- is the file really what it says? ----------
// Browsers send the type the visitor's computer guesses from the file name, so a page or a program renamed to
// "photo.png" arrives as image/png. The first bytes of every real JPEG, PNG, WebP, PDF and Office file are fixed
// ("magic numbers"): a file whose bytes do not match is refused before anything else is done with it.
const PDF_SIGNATURE = Buffer.from("%PDF-");
const SIGNATURES = {
    "image/jpeg": (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    "image/png": (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    "image/webp": (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP",
    "image/gif": (b) => /^GIF8[79]a/.test(b.subarray(0, 6).toString("latin1")),
    // the PDF header may follow a few bytes of junk (allowed by the PDF standard), within the first 1 KB
    "application/pdf": (b) => b.indexOf(PDF_SIGNATURE) !== -1,
    // Word / Excel / PowerPoint (docx, xlsx, pptx) are ZIP archives
    zip: (b) => b.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])),
    // MP4: a box whose type is "ftyp" right at the start; WebM: the EBML header
    "video/mp4": (b) => b.subarray(4, 8).toString("latin1") === "ftyp",
    "video/webm": (b) => b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
};
const OFFICE_ZIP = new Set([".docx", ".xlsx", ".pptx"]);
const firstBytes = async (file) => {
    const handle = await fs.promises.open(file, "r");
    try {
        const buffer = Buffer.alloc(1024);
        const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
        return buffer.subarray(0, bytesRead);
    } finally {
        await handle.close();
    }
};
/** true when the saved file's first bytes match its type (types with no fixed signature always pass) */
export const contentMatches = async (filePath, mimeType, ext = "") => {
    const check = OFFICE_ZIP.has(ext) ? SIGNATURES.zip : SIGNATURES[String(mimeType).split(";")[0]];
    return check ? check(await firstBytes(filePath)) : true;
};
const KIND_WORD = { "image/jpeg": "picture", "image/png": "picture", "image/webp": "picture", "image/gif": "picture", "application/pdf": "PDF" };
const notReal = (label, mimeType) => `${label} does not look like a real ${KIND_WORD[mimeType] || "file of this type"}. Choose the original file and try again.`;

export const removeUploadedFiles = (files = {}) => {
    for (const list of Object.values(files)) {
        for (const file of list) fs.promises.unlink(file.path).catch(() => {});
    }
};

// Parses multipart sign-up data and enforces per-field size limits, answering with JSON on errors
export const signupUpload = (req, res, next) => {
    const fields = Object.entries(FILE_RULES).map(([name, rule]) => ({ name, maxCount: rule.maxCount }));

    upload.fields(fields)(req, res, async (error) => {
        if (error) {
            removeUploadedFiles(req.files);
            return res.status(400).json({
                success: false,
                message: error.code === "LIMIT_FILE_SIZE" ? "Each file must be 10MB or smaller" : error.message
            });
        }

        for (const [field, list] of Object.entries(req.files || {})) {
            const rule = FILE_RULES[field];
            if (list.some((file) => file.size > rule.maxMB * MB)) {
                removeUploadedFiles(req.files);
                return res.status(400).json({
                    success: false,
                    message: `${rule.label} must be ${rule.maxMB}MB or smaller`
                });
            }
        }
        try {
            for (const [field, list] of Object.entries(req.files || {})) {
                for (const file of list) {
                    if (!await contentMatches(file.path, file.mimetype)) {
                        removeUploadedFiles(req.files);
                        return res.status(400).json({ success: false, message: notReal(FILE_RULES[field].label, file.mimetype) });
                    }
                    const problem = await uploadProblem({ path: file.path, size: file.size, ext: path.extname(file.filename), label: FILE_RULES[field].label }, { contentChecked: true });
                    if (problem) {
                        removeUploadedFiles(req.files);
                        return res.status(400).json({ success: false, message: problem });
                    }
                }
            }
        } catch (failure) {
            removeUploadedFiles(req.files);
            return next(failure);
        }
        next();
    });
};

// ---------- lesson files (Online → Lessons & videos) ----------

// Served only to the course's students and staff, through /api/online/files/:filename
export const LESSON_DIR = path.join(UPLOAD_ROOT, "lessons");
fs.mkdirSync(LESSON_DIR, { recursive: true });

// Online course pictures (cover and hero), chosen by the teacher or an admin. Public: course pages are public.
export const COURSE_IMAGE_DIR = path.join(UPLOAD_ROOT, "course-images");
fs.mkdirSync(COURSE_IMAGE_DIR, { recursive: true });
export const COURSE_IMAGE_RE = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;
const courseImageMulter = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, COURSE_IMAGE_DIR),
        filename: (req, file, cb) => cb(null, crypto.randomUUID() + EXTENSIONS[file.mimetype])
    }),
    limits: { fileSize: 6 * MB, files: 1 },
    fileFilter: (req, file, cb) => (IMAGE.includes(file.mimetype) ? cb(null, true) : cb(new Error("Upload a JPG, PNG or WebP picture")))
});

// One picture in the "image" field, up to 6MB. Sets req.courseImage = filename.
export const courseImageUpload = (req, res, next) => {
    courseImageMulter.single("image")(req, res, (error) => {
        // (the content check below answers asynchronously)
        if (error) {
            if (req.file) fs.promises.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ success: false, message: error.code === "LIMIT_FILE_SIZE" ? "Pictures must be 6MB or smaller" : error.message });
        }
        if (!req.file) return res.status(400).json({ success: false, message: "Choose a picture to upload" });
        (async () => {
            const problem = !await contentMatches(req.file.path, req.file.mimetype) ? notReal("The picture", req.file.mimetype)
                : await uploadProblem({ path: req.file.path, size: req.file.size, ext: path.extname(req.file.filename), label: "The picture" }, { contentChecked: true });
            if (!problem) { req.courseImage = req.file.filename; return next(); }
            fs.promises.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ success: false, message: problem });
        })().catch(next);
    });
};

// ---------- private lesson videos ----------

// Keep uploads outside the repository so frontend builds cannot publish them.
const PROJECT_ROOT = path.resolve(here, "..", "..");
export const VIDEO_STORAGE_DIR = path.resolve(
    process.env.VIDEO_STORAGE_DIR || process.env.PUBLIC_VIDEO_DIR || path.join(PROJECT_ROOT, "..", "samaale-academy-videos")
);
const storageRelativeToProject = path.relative(PROJECT_ROOT, VIDEO_STORAGE_DIR);
if (storageRelativeToProject === "" || (!storageRelativeToProject.startsWith(`..${path.sep}`) && storageRelativeToProject !== ".." && !path.isAbsolute(storageRelativeToProject))) {
    throw new Error("VIDEO_STORAGE_DIR must be outside the project directory");
}
export const ONLINE_VIDEO_DIR = path.join(VIDEO_STORAGE_DIR, "online");
export const COURSE_VIDEO_DIR = path.join(VIDEO_STORAGE_DIR, "courses");
// Lesson materials (documents, images, archives, software installers…) uploaded since materials could be large.
// Older materials stay in back-end/uploads/lessons and keep working from there.
export const MATERIAL_DIR = path.join(VIDEO_STORAGE_DIR, "materials");
fs.mkdirSync(MATERIAL_DIR, { recursive: true });
fs.mkdirSync(ONLINE_VIDEO_DIR, { recursive: true });
fs.mkdirSync(COURSE_VIDEO_DIR, { recursive: true });
export const VIDEO_RE = /^[a-f0-9-]{36}\.(mp4|webm)$/;
export const VIDEO_LIMIT_MB = 262144; // 256 GB — effectively no restriction
const VIDEO_TYPES = { "video/mp4": ".mp4", "video/webm": ".webm" };
const VIDEO_BY_EXTENSION = { ".mp4": "video/mp4", ".webm": "video/webm" };
const videoMime = (file) => (VIDEO_TYPES[file.mimetype] ? file.mimetype : VIDEO_BY_EXTENSION[path.extname(file.originalname || "").toLowerCase()]);

const videoMulter = (dir) => multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, dir),
        filename: (req, file, cb) => cb(null, crypto.randomUUID() + VIDEO_TYPES[videoMime(file)])
    }),
    limits: { fileSize: VIDEO_LIMIT_MB * MB, files: 1 },
    fileFilter: (req, file, cb) => (videoMime(file) ? cb(null, true) : cb(new Error("Upload an MP4 or WebM video")))
});
const videoMulters = { online: videoMulter(ONLINE_VIDEO_DIR), courses: videoMulter(COURSE_VIDEO_DIR) };

// One video in the "video" field, up to 256 GB, saved in private storage/<folder>.
// Sets req.videoFile = { filename, originalName, mimeType, size, url }.
export const videoUpload = (folder) => (req, res, next) => {
    videoMulters[folder].single("video")(req, res, (error) => {
        if (error) {
            if (req.file) fs.promises.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ success: false, message: error.code === "LIMIT_FILE_SIZE" ? `Videos must be ${VIDEO_LIMIT_MB >= 1024 ? (VIDEO_LIMIT_MB / 1024) + " GB" : VIDEO_LIMIT_MB + " MB"} or smaller` : error.message });
        }
        if (!req.file) return res.status(400).json({ success: false, message: "Choose a video to upload" });
        // a real MP4 / WebM only (videos are too large for the virus scanner; a video file cannot run as a program)
        contentMatches(req.file.path, videoMime(req.file)).then((ok) => {
            if (ok) return keep();
            fs.promises.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ success: false, message: "This file does not look like a real MP4 or WebM video. Choose the original video file." });
        }, next);
    });
    const keep = () => {
        req.videoFile = {
            filename: req.file.filename, originalName: req.file.originalname.slice(0, 200), mimeType: videoMime(req.file), size: req.file.size,
            url: folder === "online" ? `/api/online/files/${req.file.filename}` : `/api/course-videos/video/${req.file.filename}`
        };
        next();
    };
};

// Every file type a lesson material may be, by extension (browsers often send Office, design and installer files as
// application/octet-stream, so the extension decides). The stored Content-Type always comes from this table.
// kind: how the classroom shows it. software = an installer students run on their own device (see mayUploadSoftware).
export const MATERIAL_TYPES = {
    ".pdf": { mime: "application/pdf", kind: "document" },
    ".doc": { mime: "application/msword", kind: "document" },
    ".docx": { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", kind: "document" },
    ".ppt": { mime: "application/vnd.ms-powerpoint", kind: "document" },
    ".pptx": { mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", kind: "document" },
    ".xls": { mime: "application/vnd.ms-excel", kind: "document" },
    ".xlsx": { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", kind: "document" },
    ".odt": { mime: "application/vnd.oasis.opendocument.text", kind: "document" },
    ".odp": { mime: "application/vnd.oasis.opendocument.presentation", kind: "document" },
    ".ods": { mime: "application/vnd.oasis.opendocument.spreadsheet", kind: "document" },
    ".txt": { mime: "text/plain; charset=utf-8", kind: "document" },
    ".csv": { mime: "text/csv; charset=utf-8", kind: "document" },
    ".jpg": { mime: "image/jpeg", kind: "image" },
    ".jpeg": { mime: "image/jpeg", kind: "image" },
    ".png": { mime: "image/png", kind: "image" },
    ".webp": { mime: "image/webp", kind: "image" },
    ".gif": { mime: "image/gif", kind: "image" },
    ".zip": { mime: "application/zip", kind: "archive" },
    ".rar": { mime: "application/vnd.rar", kind: "archive" },
    ".7z": { mime: "application/x-7z-compressed", kind: "archive" },
    ".psd": { mime: "image/vnd.adobe.photoshop", kind: "design" },
    ".ai": { mime: "application/postscript", kind: "design" },
    ".fig": { mime: "application/octet-stream", kind: "design" },
    ".xd": { mime: "application/octet-stream", kind: "design" },
    ".mp3": { mime: "audio/mpeg", kind: "audio" },
    ".exe": { mime: "application/vnd.microsoft.portable-executable", kind: "software" },
    ".msi": { mime: "application/x-msi", kind: "software" },
    ".dmg": { mime: "application/x-apple-diskimage", kind: "software" },
    ".pkg": { mime: "application/octet-stream", kind: "software" },
    ".apk": { mime: "application/vnd.android.package-archive", kind: "software" },
    ".deb": { mime: "application/vnd.debian.binary-package", kind: "software" },
    ".appimage": { mime: "application/octet-stream", kind: "software" }
};
export const MATERIAL_KINDS = ["document", "image", "archive", "design", "audio", "software"];
// A material's saved name: random UUID + one of the extensions above
export const MATERIAL_RE = new RegExp(`^[a-f0-9-]{36}\\.(${Object.keys(MATERIAL_TYPES).map((e) => e.slice(1)).join("|")})$`);
// Size limit for one material, in MB (installers can be several GB). MATERIAL_LIMIT_MB in .env, default 4 GB.
export const MATERIAL_LIMIT_MB = Math.max(1, Number(process.env.MATERIAL_LIMIT_MB) || 4096);
// Who may upload installers (a program runs with full access on the student's computer): admins, and teachers unless an
// admin has turned it off for them (Admin → Teacher videos → Program installers; utils/videoAccess.js)
export const mayUploadSoftware = (account) => account?.role === "admin" || (account?.role === "teacher" && account.teacher?.videoAccess?.programs !== false);

export const materialType = (originalName = "") => {
    const ext = path.extname(String(originalName)).toLowerCase();
    return MATERIAL_TYPES[ext] ? { ext, ...MATERIAL_TYPES[ext] } : null;
};

const sha256Of = async (file) => {
    const hash = crypto.createHash("sha256");
    await pipeline(fs.createReadStream(file), hash);
    return hash.digest("hex");
};

const materialMulter = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, MATERIAL_DIR),
        filename: (req, file, cb) => cb(null, crypto.randomUUID() + materialType(file.originalname).ext)
    }),
    limits: { fileSize: MATERIAL_LIMIT_MB * MB, files: 1 },
    fileFilter: (req, file, cb) => {
        const type = materialType(file.originalname);
        if (!type) return cb(new Error("This file type cannot be added to a lesson"));
        if (type.kind === "software" && !mayUploadSoftware(req.account)) return cb(new Error("An admin has turned off program uploads for your account. Add the official download link instead."));
        cb(null, true);
    }
});

const sizeLabel = (mb) => (mb >= 1024 ? `${+(mb / 1024).toFixed(1)} GB` : `${mb} MB`);

// One material in the "file" field (videos go through videoUpload). Sets req.lessonFile = { filename, originalName, mimeType, size, kind, sha256 }.
// The SHA-256 lets students check that a downloaded installer is exactly the file the academy uploaded.
export const lessonUpload = (req, res, next) => {
    materialMulter.single("file")(req, res, async (error) => {
        if (error) {
            if (req.file) fs.promises.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ success: false, message: error.code === "LIMIT_FILE_SIZE" ? `Each file must be ${sizeLabel(MATERIAL_LIMIT_MB)} or smaller` : error.message });
        }
        if (!req.file) return res.status(400).json({ success: false, message: "Choose a file to upload" });
        try {
            const type = materialType(req.file.originalname);
            if (!await contentMatches(req.file.path, type.mime, type.ext)) {
                fs.promises.unlink(req.file.path).catch(() => {});
                return res.status(400).json({ success: false, message: notReal(`"${req.file.originalname.slice(0, 80)}"`, type.mime) });
            }
            const problem = await uploadProblem({ path: req.file.path, size: req.file.size, ext: type.ext, label: `"${req.file.originalname.slice(0, 80)}"` },
                { contentChecked: ["image", "document"].includes(type.kind) && !RISKY_EXTENSIONS.has(type.ext) });
            if (problem) {
                fs.promises.unlink(req.file.path).catch(() => {});
                return res.status(400).json({ success: false, message: problem });
            }
            req.lessonFile = {
                filename: req.file.filename, originalName: req.file.originalname.slice(0, 200), mimeType: type.mime, size: req.file.size,
                kind: type.kind, sha256: await sha256Of(req.file.path)
            };
            next();
        } catch (failure) {
            fs.promises.unlink(req.file.path).catch(() => {});
            next(failure);
        }
    });
};

// Shape stored on the user document
export const describeFile = (file) => file && {
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size
};
