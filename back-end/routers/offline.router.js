import { Router } from "express";
import {
    public_courses, public_course, manage_courses, manage_course, create_course, update_course, submit_course, review_course, publish_course, delete_course, offline_report
} from "../controllers/offline.controller.js";
import {
    list_offline_teachers, create_offline_teacher, update_offline_teacher, set_offline_teacher_status, list_offline_students, offline_student_profile, create_offline_student
} from "../controllers/offlinePeople.controller.js";
import { get_built_in_meta, save_built_in_meta, list_built_in_meta } from "../controllers/builtInCourseMeta.controller.js";
import { verifyToken, requireRoles, requireProgram } from "../middleware/auth.middleware.js";
import { loadSelfPacedCourses } from "../utils/selfPacedCourses.js";
import { courseImageUpload } from "../config/upload.js";
import { upload_course_image } from "../controllers/online.controller.js";

// Mounted at /api/offline — the self-paced courses: the catalog of created courses, their management and the report
const router = Router();

// The published courses join the shared course lists once the database is reachable (queries wait for the connection)
loadSelfPacedCourses().catch((error) => console.error("Could not load self-paced courses:", error.message));

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

const staff = [verifyToken, requireRoles("admin", "teacher"), requireProgram("offline")];
const admins = [verifyToken, requireRoles("admin")];

// Anyone
router.get("/courses", public_courses);
router.get("/courses/:slug", public_course);

// Teachers and admins
router.get("/students", staff, list_offline_students);
router.get("/students/:id", staff, offline_student_profile);
router.get("/manage/report", staff, offline_report);
router.get("/manage/courses", staff, manage_courses);
router.post("/manage/course-image", staff, courseImageUpload, upload_course_image);
router.post("/manage/courses", staff, create_course);
router.get("/manage/courses/:id", staff, manage_course);
router.put("/manage/courses/:id", staff, update_course);
router.post("/manage/courses/:id/submit", staff, submit_course);
router.delete("/manage/courses/:id", staff, delete_course);

// Admins
router.get("/teachers", admins, list_offline_teachers);
router.post("/teachers", admins, create_offline_teacher);
router.patch("/teachers/:id", admins, update_offline_teacher);
router.patch("/teachers/:id/status", admins, set_offline_teacher_status);
router.post("/students", admins, create_offline_student);
router.patch("/manage/courses/:id/review", admins, review_course);
router.patch("/manage/courses/:id/publish", admins, publish_course);

// Built-in course metadata (admins only) — edit sections/lessons for React.js, React Native, Node.js, JavaScript
router.get("/manage/built-in", admins, list_built_in_meta);
router.get("/manage/built-in/:courseId", staff, get_built_in_meta);
router.put("/manage/built-in/:courseId", admins, save_built_in_meta);

export default router;
