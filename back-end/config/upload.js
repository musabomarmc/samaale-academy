import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const UPLOAD_ROOT = path.join(here, "..", "uploads");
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

export const removeUploadedFiles = (files = {}) => {
    for (const list of Object.values(files)) {
        for (const file of list) fs.promises.unlink(file.path).catch(() => {});
    }
};

// Parses multipart sign-up data and enforces per-field size limits, answering with JSON on errors
export const signupUpload = (req, res, next) => {
    const fields = Object.entries(FILE_RULES).map(([name, rule]) => ({ name, maxCount: rule.maxCount }));

    upload.fields(fields)(req, res, (error) => {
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
        if (error) {
            if (req.file) fs.promises.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ success: false, message: error.code === "LIMIT_FILE_SIZE" ? "Pictures must be 6MB or smaller" : error.message });
        }
        if (!req.file) return res.status(400).json({ success: false, message: "Choose a picture to upload" });
        req.courseImage = req.file.filename;
        next();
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
        req.videoFile = {
            filename: req.file.filename, originalName: req.file.originalname.slice(0, 200), mimeType: videoMime(req.file), size: req.file.size,
            url: folder === "online" ? `/api/online/files/${req.file.filename}` : `/api/course-videos/video/${req.file.filename}`
        };
        next();
    });
};

const LESSON_TYPES = {
    "application/pdf": { ext: ".pdf", kind: "document" },
    "application/msword": { ext: ".doc", kind: "document" },
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { ext: ".docx", kind: "document" },
    "application/vnd.ms-powerpoint": { ext: ".ppt", kind: "document" },
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": { ext: ".pptx", kind: "document" },
    "application/vnd.ms-excel": { ext: ".xls", kind: "document" },
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { ext: ".xlsx", kind: "document" }
};
// Some browsers send Office files as application/octet-stream: fall back to the extension
const BY_EXTENSION = Object.fromEntries(Object.entries(LESSON_TYPES).map(([mime, t]) => [t.ext, mime]));
export const LESSON_LIMITS = { document: 25 }; // MB

const lessonType = (file) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mime = LESSON_TYPES[file.mimetype] ? file.mimetype : BY_EXTENSION[ext];
    return mime ? { mime, ...LESSON_TYPES[mime] } : null;
};

const lessonStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, LESSON_DIR),
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + lessonType(file).ext)
});

const lessonMulter = multer({
    storage: lessonStorage,
    limits: { fileSize: LESSON_LIMITS.document * MB, files: 1 },
    fileFilter: (req, file, cb) => (lessonType(file) ? cb(null, true) : cb(new Error("Upload a PDF, Word, PowerPoint or Excel file")))
});

// One material in the "file" field, up to 25MB (videos go through videoUpload). Sets req.lessonFile = { ...describeFile, kind }.
export const lessonUpload = (req, res, next) => {
    lessonMulter.single("file")(req, res, (error) => {
        if (error) {
            if (req.file) fs.promises.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ success: false, message: error.code === "LIMIT_FILE_SIZE" ? `Documents must be ${LESSON_LIMITS.document}MB or smaller` : error.message });
        }
        if (!req.file) return res.status(400).json({ success: false, message: "Choose a file to upload" });
        const type = lessonType(req.file);
        req.lessonFile = { filename: req.file.filename, originalName: req.file.originalname.slice(0, 200), mimeType: type.mime, size: req.file.size, kind: type.kind };
        next();
    });
};

// Shape stored on the user document
export const describeFile = (file) => file && {
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size
};
