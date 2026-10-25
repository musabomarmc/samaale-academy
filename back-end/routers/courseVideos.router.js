import { Router } from "express";
import { lessons_with_video, stream_course_video, list_course_videos, upload_course_video, review_course_video, delete_course_video } from "../controllers/courseVideos.controller.js";
import { verifyToken, requireRoles, requireProgram } from "../middleware/auth.middleware.js";
import { videoUpload } from "../config/upload.js";

// Mounted at /api/course-videos — videos for the self-paced courses' lessons (uploaded by teachers, approved by admins)
const router = Router();

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

const staff = [verifyToken, requireRoles("admin", "teacher"), requireProgram("offline")];
const admins = [verifyToken, requireRoles("admin")];

router.get("/video/:filename", [verifyToken, requireRoles("admin", "teacher", "student"), requireProgram("offline")], stream_course_video);
router.get("/lessons/:course", lessons_with_video);
router.get("/manage", staff, list_course_videos);
router.post("/upload", staff, videoUpload("courses"), upload_course_video);
router.patch("/:id/review", admins, review_course_video);
router.delete("/:id", staff, delete_course_video);

export default router;
