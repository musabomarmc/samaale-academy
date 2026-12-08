import { Router } from "express";
import { allow } from "../utils/rbac.js";
import { mayUploadVideo } from "../utils/videoAccess.js";
import {
    list_courses, get_course, public_catalog, apply, my_applications, withdraw_application,
    manage_list, manage_get, manage_teachers, manage_create, manage_update, manage_publish, manage_cancel, manage_delete, manage_catalog, manage_review, upload_course_image,
    list_applications, review_application, export_applications, application_document, dashboard
} from "../controllers/online.controller.js";
import {
    list_students, export_students, student_profile, update_student, set_student_status, message_student,
    remove_enrollment, move_enrollment, complete_enrollment,
    attendance_roster, save_attendance, unlock_attendance, attendance_sessions, attendance_report, my_attendance
} from "../controllers/onlinePeople.controller.js";
import {
    list_teachers, create_teacher, teacher_profile, update_teacher, assign_courses, set_teacher_status, remove_teacher, delete_teacher, message_teacher,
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
    my_fee, submit_fee, cancel_fee, start_fee_card, verify_fee_card, list_fees, review_fee, record_fee, waive_fee, export_fees, refund_fee
} from "../controllers/onlineFees.controller.js";
import {
    list_student_accountability, list_teacher_accountability, my_accountability, list_notes, add_note, acknowledge_note, delete_note
} from "../controllers/onlineAccountability.controller.js";
import {
    list_live_classes, save_lesson_live, cancel_lesson_live, delete_lesson_live, live_class_joined, join_live_class
} from "../controllers/onlineLive.controller.js";
import { loadOnlineSettings } from "../utils/onlineSettings.js";
import { forum_courses, list_topics, create_topic, get_topic, reply_topic, edit_post, remove_post, moderate_topic } from "../controllers/onlineForum.controller.js";
import { rateLimit, byAddress } from "../middleware/security.js";
import { verifyToken, requireRoles, requireProgram, requireArea, requireRecentAuth } from "../middleware/auth.middleware.js";
import { audited } from "../utils/audit.js";

// Exports of personal data, deletions and settings: the password typed in the last few minutes, and a security log entry
const sensitive = (type, options) => [requireRecentAuth, audited(type, undefined, options)];
const exported = (type) => [requireRecentAuth, audited(type, (req) => ({ filter: Object.keys(req.query || {}).join(",") || "all" }))];
import { signupUpload, lessonUpload, courseImageUpload, videoUpload } from "../config/upload.js";
import { get_plan, save_plan, tick_topic, skip_day } from "../controllers/coursePlan.controller.js";
import { list_quizzes, get_quiz, create_quiz, update_quiz, delete_quiz, control_quiz, quiz_results, quiz_live, answer_quiz } from "../controllers/quizzes.controller.js";
import { list_assignments, get_assignment, create_assignment, update_assignment, delete_assignment, set_assignment_status, assignment_results, my_assignment, start_assignment, save_answers, submit_assignment as hand_in_assignment, classroom_assessments } from "../controllers/assignments.controller.js";
import { changesQueue } from "../utils/liveUpdates.js";

// Mounted at /api/online — the Online program (courses, applications, course fees, students, attendance, lessons, teachers and salaries)
const router = Router();

// Settings are cached in memory; load them once the database is reachable (queries wait for the connection)
loadOnlineSettings().catch((error) => console.error("Could not load online settings:", error.message));

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

const staff = [verifyToken, requireRoles("admin", "teacher"), requireProgram("online")];
// Admin-only routes also check the admin's access level for that part (config/adminAccess.js)
const adminsFor = (area) => [verifyToken, requireRoles("admin"), requireArea(area)];
const students = [verifyToken, requireRoles("student")];
const teachers = [verifyToken, requireRoles("teacher"), requireProgram("online")];

// Anyone: available courses
router.get("/catalog", public_catalog);
router.get("/courses", list_courses);
router.get("/courses/:slug", get_course);

// Students
router.post("/courses/:id/apply", changesQueue, students, allow("student.applyOnline"), signupUpload, apply);
router.get("/my-applications", students, my_applications);
router.delete("/my-applications/:id", changesQueue, students, withdraw_application);
router.get("/my-attendance", students, my_attendance);
router.get("/classroom", students, my_classroom);
router.get("/classroom/:courseId", students, classroom_course);
router.put("/classroom/:courseId/feedback", students, allow("student.rateCourses"), rate_course);
router.post("/classroom/live/:id/join", students, allow("student.liveClasses"), join_live_class);
router.post("/classroom/lessons/:id/open", students, open_lesson);
router.post("/classroom/lessons/:id/complete", students, complete_lesson);
router.post("/classroom/lessons/:id/quiz", students, submit_quiz);
router.post("/classroom/lessons/:id/submit", students, submit_assignment);

// Course fees: students pay after approval; admins confirm, record cash, waive and export
router.post("/fees/card/verify", changesQueue, students, verify_fee_card);
router.get("/fees/export.csv", adminsFor("fees"), exported("export.fees"), export_fees);
router.get("/fees", adminsFor("fees"), list_fees);
router.patch("/fees/:id", changesQueue, adminsFor("fees"), review_fee);
router.post("/fees/:id/record", changesQueue, adminsFor("fees"), record_fee);
router.post("/fees/:id/waive", changesQueue, adminsFor("fees"), waive_fee);
router.post("/fees/:id/refund", changesQueue, adminsFor("refunds"), sensitive("admin.fee_refund", { userTarget: false }), refund_fee);
router.get("/fees/:id", students, my_fee);
router.post("/fees/:id/pay", changesQueue, students, submit_fee);
router.delete("/fees/:id/pay", changesQueue, students, cancel_fee);
router.post("/fees/:id/card", students, start_fee_card);

// Uploaded lesson files (videos and documents) for the course's staff and students
router.get("/files/:filename", [verifyToken, requireRoles("admin", "teacher", "student")], lesson_file);

// Admins and teachers
router.get("/dashboard", staff, dashboard);
router.get("/manage/catalog", staff, manage_catalog);
router.post("/manage/course-image", adminsFor("courses"), courseImageUpload, upload_course_image);
router.get("/manage/courses", staff, manage_list);
// Only admins create courses; teachers teach the courses an admin assigns them
router.post("/manage/courses", changesQueue, adminsFor("courses"), manage_create);
router.get("/manage/teachers", adminsFor("courses"), manage_teachers);
// The course editor is for admins only; teachers use the course list above in Lessons, Students, Attendance and Reports
router.get("/manage/courses/:id", adminsFor("courses"), manage_get);
router.put("/manage/courses/:id", changesQueue, adminsFor("courses"), manage_update);
router.patch("/manage/courses/:id/publish", changesQueue, adminsFor("courses"), manage_publish);
router.patch("/manage/courses/:id/cancel", changesQueue, adminsFor("courses"), manage_cancel);
router.patch("/manage/courses/:id/review", changesQueue, adminsFor("courses"), manage_review);
router.delete("/manage/courses/:id", changesQueue, adminsFor("courses"), sensitive("admin.online_course_delete", { userTarget: false }), manage_delete);

// Admins: applications
router.get("/applications", adminsFor("applications"), list_applications);
router.get("/applications/export.csv", adminsFor("applications"), exported("export.applications"), export_applications);
router.patch("/applications/:id", changesQueue, adminsFor("applications"), review_application);
router.get("/applications/:id/documents/:filename", adminsFor("applications"), application_document);

// Live classes (admins and the course's teachers)
router.get("/live", staff, allow("teacherOnline.live"), list_live_classes);
// A live class is part of a lesson: scheduled, changed, cancelled and removed from its lesson
router.put("/lessons/:id/live", staff, allow("teacherOnline.live"), save_lesson_live);
router.post("/lessons/:id/live/cancel", staff, allow("teacherOnline.live"), cancel_lesson_live);
router.delete("/lessons/:id/live", staff, allow("teacherOnline.live"), delete_lesson_live);
router.get("/live/:id/joined", staff, live_class_joined);

// Students (admins: everyone; teachers: students in their courses)
router.get("/students", staff, allow("teacherOnline.students"), list_students);
router.get("/students/export.csv", staff, allow("teacherOnline.students"), exported("export.students"), export_students);
router.get("/students/:id", staff, allow("teacherOnline.students"), student_profile);
router.patch("/students/:id", adminsFor("students"), update_student);
router.patch("/students/:id/status", adminsFor("students"), set_student_status);
router.post("/students/:id/message", staff, allow("teacherOnline.messageStudents"), message_student);
router.post("/enrollments/:id/remove", adminsFor("students"), audited("admin.enrollment_remove", undefined, { userTarget: false }), remove_enrollment);
router.post("/enrollments/:id/move", adminsFor("students"), move_enrollment);
router.post("/enrollments/:id/complete", staff, allow("teacherOnline.completeStudents"), complete_enrollment);

// Attendance (admins and the course's teachers)
router.get("/attendance/roster", staff, allow("teacherOnline.attendance"), attendance_roster);
router.put("/attendance", staff, allow("teacherOnline.attendance"), save_attendance);
router.post("/attendance/:id/unlock", adminsFor("students"), unlock_attendance);
router.get("/attendance/sessions", staff, attendance_sessions);
router.get("/attendance/report", staff, attendance_report);

// Lessons & videos (admins and the course's teachers)
// Quizzes (live, synchronized) and assignments (each student at their own pace): their own activities in a course
const everyone = [verifyToken, requireRoles("student", "teacher", "admin"), requireProgram("online")];
router.get("/quizzes", staff, list_quizzes);
router.post("/quizzes", staff, create_quiz);
router.get("/quizzes/:id/live", everyone, quiz_live);
router.post("/quizzes/:id/answer", students, answer_quiz);
router.get("/quizzes/:id/results", staff, quiz_results);
router.post("/quizzes/:id/control", staff, control_quiz);
router.get("/quizzes/:id", staff, get_quiz);
router.put("/quizzes/:id", staff, update_quiz);
router.delete("/quizzes/:id", staff, delete_quiz);
router.get("/assignments", staff, list_assignments);
router.post("/assignments", staff, create_assignment);
router.get("/assignments/:id/me", students, my_assignment);
router.post("/assignments/:id/start", students, start_assignment);
router.put("/assignments/:id/answers", students, save_answers);
router.post("/assignments/:id/submit", students, hand_in_assignment);
router.get("/assignments/:id/results", staff, assignment_results);
router.post("/assignments/:id/status", staff, set_assignment_status);
router.get("/assignments/:id", staff, get_assignment);
router.put("/assignments/:id", staff, update_assignment);
router.delete("/assignments/:id", staff, delete_assignment);
router.get("/classroom/:courseId/assessments", students, classroom_assessments);

// The course plan: topics ticked after each class (the course's teachers and admins)
router.get("/teach/:id/plan", staff, get_plan);
router.put("/teach/:id/plan", staff, save_plan);
router.post("/teach/:id/plan/skip", staff, skip_day);
router.patch("/teach/:id/plan/:topicId", staff, tick_topic);

router.get("/lessons", staff, list_lessons);
router.post("/lessons", staff, allow("teacherOnline.lessons"), create_lesson);
router.post("/lessons/reorder", staff, allow("teacherOnline.lessons"), reorder_lessons);
router.post("/lessons/upload", staff, allow("teacherOnline.lessons"), lessonUpload, upload_lesson_file);
router.post("/lessons/upload-video", staff, allow("teacherOnline.lessons"), mayUploadVideo, videoUpload("online"), upload_lesson_video);
router.put("/lessons/:id", staff, allow("teacherOnline.lessons"), update_lesson);
router.patch("/lessons/:id/visibility", staff, allow("teacherOnline.lessons"), set_lesson_visibility);
router.delete("/lessons/:id", staff, allow("teacherOnline.lessons"), delete_lesson);
router.get("/lessons/:id/progress", staff, lesson_progress);
router.patch("/lessons/:id/submissions/:student", staff, allow("teacherOnline.grading"), grade_submission);

// Teachers (admins)
router.get("/teachers", adminsFor("teachers"), list_teachers);
router.post("/teachers", adminsFor("teachers"), audited("admin.teacher_create"), create_teacher);
router.get("/teachers/:id", adminsFor("teachers"), teacher_profile);
router.patch("/teachers/:id", adminsFor("teachers"), update_teacher);
router.put("/teachers/:id/courses", adminsFor("teachers"), assign_courses);
router.patch("/teachers/:id/status", adminsFor("teachers"), sensitive("admin.user_status"), set_teacher_status);
router.post("/teachers/:id/remove", adminsFor("teachers"), sensitive("admin.teacher_remove"), remove_teacher);
router.delete("/teachers/:id", adminsFor("teachers"), sensitive("admin.teacher_delete"), delete_teacher);
router.post("/teachers/:id/message", adminsFor("teachers"), message_teacher);

// Teacher salaries (admins) and a teacher's own payments
router.get("/teacher-payments", adminsFor("payroll"), list_teacher_payments);
router.get("/teacher-payments/export.csv", adminsFor("payroll"), exported("export.teacher_payments"), export_teacher_payments);
router.put("/teacher-payments", adminsFor("payroll"), audited("admin.payroll_save"), save_teacher_payment);
router.post("/teacher-payments/generate", adminsFor("payroll"), audited("admin.payroll_generate"), generate_payroll);
router.delete("/teacher-payments/:id", adminsFor("payroll"), sensitive("admin.payroll_delete", { userTarget: false }), delete_teacher_payment);
router.get("/my-payments", teachers, my_payments);

// Accountability: staff follow students, admins follow online teachers, everyone sees their own file
router.get("/accountability/students", staff, list_student_accountability);
router.get("/accountability/teachers", adminsFor("teachers"), list_teacher_accountability);
router.get("/accountability/me", [verifyToken, requireRoles("student", "teacher")], my_accountability);
router.get("/accountability/notes", staff, list_notes);
router.post("/accountability/notes", staff, allow("teacherOnline.notes"), add_note);
router.post("/accountability/notes/:id/acknowledge", [verifyToken, requireRoles("student", "teacher")], acknowledge_note);
router.delete("/accountability/notes/:id", adminsFor("accountability"), audited("admin.note_delete", undefined, { userTarget: false }), delete_note);

// Course forum: the course's students (enrolled, fee paid), its teachers and admins (checked per course in the controller)
const forumMembers = [verifyToken, requireRoles("admin", "teacher", "student"), requireProgram("online"), allow("teacherOnline.forum", "student.forum")];
const forumPosting = rateLimit("forum-post", { max: 30, windowMinutes: 15, key: byAddress });
router.get("/forum", forumMembers, forum_courses);
router.get("/forum/topics/:id", forumMembers, get_topic);
router.post("/forum/topics/:id/replies", forumMembers, forumPosting, reply_topic);
router.patch("/forum/topics/:id", forumMembers, moderate_topic);
router.patch("/forum/posts/:id", forumMembers, edit_post);
router.delete("/forum/posts/:id", forumMembers, remove_post);
router.get("/forum/:courseId", forumMembers, list_topics);
router.post("/forum/:courseId", forumMembers, forumPosting, create_topic);

// Notifications (everyone signed in)
router.get("/notifications", verifyToken, list_notifications);
router.post("/notifications/read-all", verifyToken, read_all_notifications);
router.patch("/notifications/:id/read", verifyToken, read_notification);
router.delete("/notifications/:id", verifyToken, delete_notification);

// Settings (teachers read the attendance rules; admins change them) and reports
router.get("/settings", staff, get_settings);
router.put("/settings", adminsFor("settings"), sensitive("admin.settings"), update_settings);
router.get("/my-report", students, get_my_report);
router.get("/reports", staff, allow("teacherOnline.reports"), get_report);
router.get("/reports/export.csv", staff, allow("teacherOnline.reports"), exported("export.report"), export_report);

export default router;
