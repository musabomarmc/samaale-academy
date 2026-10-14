import { Router } from "express";
import {
    list_courses, get_course, public_catalog, apply, my_applications, withdraw_application,
    manage_list, manage_get, manage_teachers, manage_create, manage_update, manage_publish, manage_delete, manage_catalog, manage_review, upload_course_image,
    list_applications, review_application, export_applications, application_document, dashboard
} from "../controllers/online.controller.js";
import {
    list_students, export_students, student_profile, update_student, set_student_status, message_student,
    remove_enrollment, move_enrollment, complete_enrollment,
    attendance_roster, save_attendance, unlock_attendance, attendance_sessions, attendance_report, my_attendance
} from "../controllers/onlinePeople.controller.js";
import {
    list_teachers, create_teacher, teacher_profile, update_teacher, assign_courses, set_teacher_status, remove_teacher, message_teacher,
    list_teacher_payments, save_teacher_payment, generate_payroll, delete_teacher_payment, export_teacher_payments, my_payments
} from "../controllers/onlineTeachers.controller.js";
import {
    list_lessons, create_lesson, update_lesson, set_lesson_visibility, reorder_lessons, delete_lesson, lesson_progress, grade_submission, upload_lesson_file, upload_lesson_video, lesson_file,
    my_classroom, classroom_course, open_lesson, complete_lesson, submit_quiz, submit_assignment, rate_course
} from "../controllers/onlineLessons.controller.js";
import {
    list_notifications, read_notification, read_all_notifications, delete_notification, get_settings, update_settings, get_report, get_my_report, export_report
} from "../controllers/onlineInsights.controller.js";
import {
    my_fee, submit_fee, cancel_fee, start_fee_card, verify_fee_card, list_fees, review_fee, record_fee, waive_fee, export_fees
} from "../controllers/onlineFees.controller.js";
import {
    list_student_accountability, list_teacher_accountability, my_accountability, list_notes, add_note, acknowledge_note, delete_note
} from "../controllers/onlineAccountability.controller.js";
import {
    list_live_classes, create_live_class, update_live_class, cancel_live_class, delete_live_class, live_class_joined, join_live_class
} from "../controllers/onlineLive.controller.js";
import { loadOnlineSettings } from "../utils/onlineSettings.js";
import { verifyToken, requireRoles, requireProgram } from "../middleware/auth.middleware.js";
import { signupUpload, lessonUpload, courseImageUpload, videoUpload } from "../config/upload.js";

// Mounted at /api/online — the Online program (courses, applications, course fees, students, attendance, lessons, teachers and salaries)
const router = Router();

// Settings are cached in memory; load them once the database is reachable (queries wait for the connection)
loadOnlineSettings().catch((error) => console.error("Could not load online settings:", error.message));

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

const staff = [verifyToken, requireRoles("admin", "teacher"), requireProgram("online")];
const admins = [verifyToken, requireRoles("admin")];
const students = [verifyToken, requireRoles("student")];
const teachers = [verifyToken, requireRoles("teacher"), requireProgram("online")];

// Anyone: available courses
router.get("/catalog", public_catalog);
router.get("/courses", list_courses);
router.get("/courses/:slug", get_course);

// Students
router.post("/courses/:id/apply", students, signupUpload, apply);
router.get("/my-applications", students, my_applications);
router.delete("/my-applications/:id", students, withdraw_application);
router.get("/my-attendance", students, my_attendance);
router.get("/classroom", students, my_classroom);
router.get("/classroom/:courseId", students, classroom_course);
router.put("/classroom/:courseId/feedback", students, rate_course);
router.post("/classroom/live/:id/join", students, join_live_class);
router.post("/classroom/lessons/:id/open", students, open_lesson);
router.post("/classroom/lessons/:id/complete", students, complete_lesson);
router.post("/classroom/lessons/:id/quiz", students, submit_quiz);
router.post("/classroom/lessons/:id/submit", students, submit_assignment);

// Course fees: students pay after approval; admins confirm, record cash, waive and export
router.post("/fees/card/verify", students, verify_fee_card);
router.get("/fees/export.csv", admins, export_fees);
router.get("/fees", admins, list_fees);
router.patch("/fees/:id", admins, review_fee);
router.post("/fees/:id/record", admins, record_fee);
router.post("/fees/:id/waive", admins, waive_fee);
router.get("/fees/:id", students, my_fee);
router.post("/fees/:id/pay", students, submit_fee);
router.delete("/fees/:id/pay", students, cancel_fee);
router.post("/fees/:id/card", students, start_fee_card);

// Uploaded lesson files (videos and documents) for the course's staff and students
router.get("/files/:filename", [verifyToken, requireRoles("admin", "teacher", "student")], lesson_file);

// Admins and teachers
router.get("/dashboard", staff, dashboard);
router.get("/manage/catalog", staff, manage_catalog);
router.post("/manage/course-image", staff, courseImageUpload, upload_course_image);
router.get("/manage/courses", staff, manage_list);
router.post("/manage/courses", staff, manage_create);
router.get("/manage/teachers", admins, manage_teachers);
router.get("/manage/courses/:id", staff, manage_get);
router.put("/manage/courses/:id", staff, manage_update);
router.patch("/manage/courses/:id/publish", admins, manage_publish);
router.patch("/manage/courses/:id/review", admins, manage_review);
router.delete("/manage/courses/:id", admins, manage_delete);

// Admins: applications
router.get("/applications", admins, list_applications);
router.get("/applications/export.csv", admins, export_applications);
router.patch("/applications/:id", admins, review_application);
router.get("/applications/:id/documents/:filename", admins, application_document);

// Live classes (admins and the course's teachers)
router.get("/live", staff, list_live_classes);
router.post("/live", staff, create_live_class);
router.put("/live/:id", staff, update_live_class);
router.post("/live/:id/cancel", staff, cancel_live_class);
router.delete("/live/:id", staff, delete_live_class);
router.get("/live/:id/joined", staff, live_class_joined);

// Students (admins: everyone; teachers: students in their courses)
router.get("/students", staff, list_students);
router.get("/students/export.csv", staff, export_students);
router.get("/students/:id", staff, student_profile);
router.patch("/students/:id", admins, update_student);
router.patch("/students/:id/status", admins, set_student_status);
router.post("/students/:id/message", staff, message_student);
router.post("/enrollments/:id/remove", admins, remove_enrollment);
router.post("/enrollments/:id/move", admins, move_enrollment);
router.post("/enrollments/:id/complete", staff, complete_enrollment);

// Attendance (admins and the course's teachers)
router.get("/attendance/roster", staff, attendance_roster);
router.put("/attendance", staff, save_attendance);
router.post("/attendance/:id/unlock", admins, unlock_attendance);
router.get("/attendance/sessions", staff, attendance_sessions);
router.get("/attendance/report", staff, attendance_report);

// Lessons & videos (admins and the course's teachers)
router.get("/lessons", staff, list_lessons);
router.post("/lessons", staff, create_lesson);
router.post("/lessons/reorder", staff, reorder_lessons);
router.post("/lessons/upload", staff, lessonUpload, upload_lesson_file);
router.post("/lessons/upload-video", staff, videoUpload("online"), upload_lesson_video);
router.put("/lessons/:id", staff, update_lesson);
router.patch("/lessons/:id/visibility", staff, set_lesson_visibility);
router.delete("/lessons/:id", staff, delete_lesson);
router.get("/lessons/:id/progress", staff, lesson_progress);
router.patch("/lessons/:id/submissions/:student", staff, grade_submission);

// Teachers (admins)
router.get("/teachers", admins, list_teachers);
router.post("/teachers", admins, create_teacher);
router.get("/teachers/:id", admins, teacher_profile);
router.patch("/teachers/:id", admins, update_teacher);
router.put("/teachers/:id/courses", admins, assign_courses);
router.patch("/teachers/:id/status", admins, set_teacher_status);
router.post("/teachers/:id/remove", admins, remove_teacher);
router.post("/teachers/:id/message", admins, message_teacher);

// Teacher salaries (admins) and a teacher's own payments
router.get("/teacher-payments", admins, list_teacher_payments);
router.get("/teacher-payments/export.csv", admins, export_teacher_payments);
router.put("/teacher-payments", admins, save_teacher_payment);
router.post("/teacher-payments/generate", admins, generate_payroll);
router.delete("/teacher-payments/:id", admins, delete_teacher_payment);
router.get("/my-payments", teachers, my_payments);

// Accountability: staff follow students, admins follow online teachers, everyone sees their own file
router.get("/accountability/students", staff, list_student_accountability);
router.get("/accountability/teachers", admins, list_teacher_accountability);
router.get("/accountability/me", [verifyToken, requireRoles("student", "teacher")], my_accountability);
router.get("/accountability/notes", staff, list_notes);
router.post("/accountability/notes", staff, add_note);
router.post("/accountability/notes/:id/acknowledge", [verifyToken, requireRoles("student", "teacher")], acknowledge_note);
router.delete("/accountability/notes/:id", admins, delete_note);

// Notifications (everyone signed in)
router.get("/notifications", verifyToken, list_notifications);
router.post("/notifications/read-all", verifyToken, read_all_notifications);
router.patch("/notifications/:id/read", verifyToken, read_notification);
router.delete("/notifications/:id", verifyToken, delete_notification);

// Settings (teachers read the attendance rules; admins change them) and reports
router.get("/settings", staff, get_settings);
router.put("/settings", admins, update_settings);
router.get("/my-report", students, get_my_report);
router.get("/reports", staff, get_report);
router.get("/reports/export.csv", staff, export_report);

export default router;
