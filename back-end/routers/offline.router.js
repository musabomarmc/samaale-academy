import { Router } from "express";
import {
    public_courses, public_course, upload_course_material, course_material, manage_courses, manage_course, create_course, update_course, submit_course, review_course, publish_course, delete_course, offline_report, course_learners, list_categories, create_category, update_category, delete_category
} from "../controllers/offline.controller.js";
import {
    list_offline_teachers, create_offline_teacher, offline_teacher_photo, update_offline_teacher, set_offline_teacher_status, list_offline_students, offline_student_profile, create_offline_student
} from "../controllers/offlinePeople.controller.js";
import { verifyToken, requireRoles, requireProgram, requireArea, requireRecentAuth } from "../middleware/auth.middleware.js";
import { audited } from "../utils/audit.js";
import { loadSelfPacedCourses } from "../utils/selfPacedCourses.js";
import { allow } from "../utils/rbac.js";
import { courseImageUpload, lessonUpload, signupUpload } from "../config/upload.js";
import { upload_course_image } from "../controllers/online.controller.js";
import { changesQueue } from "../utils/liveUpdates.js";

// Mounted at /api/offline — the self-paced courses: the catalog of created courses, their management and the report
const router = Router();

// The published courses join the shared course lists once the database is reachable (queries wait for the connection)
loadSelfPacedCourses().catch((error) => console.error("Could not load self-paced courses:", error.message));

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

const staff = [verifyToken, requireRoles("admin", "teacher"), requireProgram("offline")];
// Admin-only routes also check the admin's access level for that part (config/adminAccess.js)
const adminsFor = (area) => [verifyToken, requireRoles("admin"), requireArea(area)];

// Anyone
router.get("/courses", public_courses);
router.get("/categories", list_categories);
router.get("/courses/:slug", public_course);
// a lesson file (documents, pictures, programs…): staff, and learners who may open the course
// Opening a lesson file: every teacher and admin, and learners allowed into the course (course_material decides)
router.get("/files/:filename", [verifyToken, requireRoles("admin", "teacher", "student")], course_material);

// Teachers and admins
router.get("/students", staff, allow("teacherOffline.students"), list_offline_students);
router.get("/students/:id", staff, offline_student_profile);
router.get("/manage/report", staff, offline_report);
router.get("/manage/courses", staff, manage_courses);
router.post("/manage/materials", staff, allow("teacherOffline.createCourses"), lessonUpload, upload_course_material);
router.post("/manage/course-image", staff, allow("teacherOffline.createCourses"), courseImageUpload, upload_course_image);
router.post("/manage/courses", staff, allow("teacherOffline.createCourses"), create_course);
router.post("/manage/categories", adminsFor("courses"), create_category);
router.put("/manage/categories/:id", adminsFor("courses"), update_category);
router.delete("/manage/categories/:id", adminsFor("courses"), delete_category);
router.get("/manage/courses/:id/learners", adminsFor("courses"), course_learners);
router.get("/manage/courses/:id", staff, manage_course);
router.put("/manage/courses/:id", staff, allow("teacherOffline.createCourses"), update_course);
router.post("/manage/courses/:id/submit", changesQueue, staff, allow("teacherOffline.createCourses"), submit_course);
router.delete("/manage/courses/:id", changesQueue, staff, requireRecentAuth, audited("course.offline_delete", (req) => ({ confirmedLearners: req.body?.confirmLearners === true }), { userTarget: false }), delete_course);

// Admins
router.get("/teachers", adminsFor("teachers"), list_offline_teachers);
router.post("/teachers", adminsFor("teachers"), audited("admin.teacher_create"), create_offline_teacher);
router.post("/teachers/:id/photo", adminsFor("teachers"), signupUpload, offline_teacher_photo);
router.patch("/teachers/:id", adminsFor("teachers"), update_offline_teacher);
router.patch("/teachers/:id/status", adminsFor("teachers"), requireRecentAuth, audited("admin.user_status"), set_offline_teacher_status);
router.post("/students", adminsFor("students"), audited("admin.student_create"), create_offline_student);
router.patch("/manage/courses/:id/review", changesQueue, adminsFor("courses"), review_course);
router.patch("/manage/courses/:id/publish", changesQueue, adminsFor("courses"), publish_course);


export default router;
