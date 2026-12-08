import { Router } from "express";
import { allow } from "../utils/rbac.js";
import { mayUploadVideo } from "../utils/videoAccess.js";
import { lessons_with_video, stream_course_video, list_course_videos, upload_course_video, review_course_video, delete_course_video } from "../controllers/courseVideos.controller.js";
import { verifyToken, requireRoles, requireProgram, requireArea } from "../middleware/auth.middleware.js";
import { changesQueue } from "../utils/liveUpdates.js";
import { videoUpload } from "../config/upload.js";

// Mounted at /api/course-videos — videos for the self-paced courses' lessons (uploaded by teachers, approved by admins)
const router = Router();

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

const staff = [verifyToken, requireRoles("admin", "teacher"), requireProgram("offline")];
// Admin-only routes also check the admin's access level for that part (config/adminAccess.js)
const adminsFor = (area) => [verifyToken, requireRoles("admin"), requireArea(area)];

// Watching: every teacher (online or offline) and admin may watch approved videos; stream_course_video decides per video
router.get("/video/:filename", [verifyToken, requireRoles("admin", "teacher", "student")], stream_course_video);
router.get("/lessons/:course", lessons_with_video);
router.get("/manage", staff, list_course_videos);
router.post("/upload", changesQueue, staff, allow("teacherOffline.uploadVideos"), mayUploadVideo, videoUpload("courses"), upload_course_video);
router.patch("/:id/review", changesQueue, adminsFor("courses"), review_course_video);
router.delete("/:id", changesQueue, staff, delete_course_video);

export default router;
