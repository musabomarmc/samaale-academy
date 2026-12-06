import { lazy, Suspense, useEffect, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom"
import { Loader2 } from "lucide-react";

import ProtectedRoute, { AdminArea } from "./components/ProtectedRoute.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import { ConfirmHost } from "./components/ConfirmDialog.jsx";
import { PasswordPromptHost } from "./components/PasswordPrompt.jsx";
import RouteTitle from "./components/RouteTitle.jsx";
import AppUpdate from "./components/AppUpdate.jsx";
import AssistantWidget from "./components/assistant/AssistantWidget.jsx";
import MainLayout from "./components/MainLayout.jsx"
import { useApi } from "./context/api.context.jsx";
import { useIdleSignOut } from "./utils/siteSettings.js";
import GuestRoute from "./components/GuestRoute.jsx";
import { loadCustomCourses, onCoursesChange } from "./offline/courses.js";
import { dashboardPath, can } from "./utils/roles.js";

// Pages load on demand so the first visit only downloads what it needs
const AcademyHome = lazy(() => import("./public/Home.jsx"));
const CoursesCatalog = lazy(() => import("./public/CoursesCatalog.jsx"));
const Instructors = lazy(() => import("./public/Instructors.jsx"));
const About = lazy(() => import("./public/About.jsx"));
const Pricing = lazy(() => import("./public/Pricing.jsx"));
const GetApp = lazy(() => import("./public/GetApp.jsx"));

// authentication
const SignIn = lazy(() => import("./authentication/Sign_in.jsx"));
const SignUp = lazy(() => import("./authentication/Sign_up.jsx"));
const ForgetPassword = lazy(() => import("./authentication/ForgetPassword.jsx"));
const ResetPassword = lazy(() => import("./authentication/ResetPassword.jsx"));
const EditProfile = lazy(() => import("./authentication/EditProfile.jsx"));
const Unauthorized = lazy(() => import("./authentication/Unauthorized.jsx"));

// dashboards
const StudentDashboard = lazy(() => import("./offline/StudentDashboard.jsx"));
const TeacherDashboard = lazy(() => import("./offline/TeacherDashboard.jsx"));
const AdminDashboard = lazy(() => import("./admin/AdminDashboard.jsx"));
const AdminUsers = lazy(() => import("./admin/AdminUsers.jsx"));
const RolesPermissions = lazy(() => import("./admin/RolesPermissions.jsx"));
const AdminSecurity = lazy(() => import("./admin/AdminSecurity.jsx"));
const TeacherVideos = lazy(() => import("./admin/TeacherVideos.jsx"));
const ContactPageEditor = lazy(() => import("./admin/ContactPageEditor.jsx"));
const MyCourses = lazy(() => import("./offline/MyCourses.jsx"));
const Approvals = lazy(() => import("./admin/Approvals.jsx"));
const LegalEditor = lazy(() => import("./admin/LegalEditor.jsx"));
const AdminAds = lazy(() => import("./admin/Ads.jsx"));
// Online program
const OnlineHome = lazy(() => import("./online/OnlineHome.jsx"));
const AvailableCourses = lazy(() => import("./online/AvailableCourses.jsx"));
const OnlineCourseDetail = lazy(() => import("./online/OnlineCourseDetail.jsx"));
const MyApplications = lazy(() => import("./online/MyApplications.jsx"));
const OnlineMyReport = lazy(() => import("./online/MyReport.jsx"));
const OnlineDashboard = lazy(() => import("./online/OnlineDashboard.jsx"));
const ManageCourses = lazy(() => import("./online/ManageCourses.jsx"));
const CourseEditor = lazy(() => import("./online/CourseEditor.jsx"));
const OnlineApplications = lazy(() => import("./online/Applications.jsx"));
const OnlineStudents = lazy(() => import("./online/Students.jsx"));
const OnlineStudentProfile = lazy(() => import("./online/StudentProfile.jsx"));
const OnlineAttendance = lazy(() => import("./online/Attendance.jsx"));
const LiveRoom = lazy(() => import("./online/LiveRoom.jsx"));
const Accountability = lazy(() => import("./online/Accountability.jsx"));
const OfflineStudents = lazy(() => import("./offline/OfflineStudents.jsx"));
const OfflineTeachers = lazy(() => import("./offline/OfflineTeachers.jsx"));
const OnlineTeachers = lazy(() => import("./online/Teachers.jsx"));
const OnlineTeacherProfile = lazy(() => import("./online/TeacherProfile.jsx"));
const OnlineTeacherPayments = lazy(() => import("./online/TeacherPayments.jsx"));
const OnlineMyPayments = lazy(() => import("./online/MyPayments.jsx"));
const OnlineLessons = lazy(() => import("./online/Lessons.jsx"));
const StaffQuizzes = lazy(() => import("./online/assess/StaffQuizzes.jsx"));
const QuizControl = lazy(() => import("./online/assess/QuizControl.jsx"));
const StaffAssignments = lazy(() => import("./online/assess/StaffAssignments.jsx"));
const QuizRoom = lazy(() => import("./online/assess/QuizRoom.jsx"));
const AssignmentRoom = lazy(() => import("./online/assess/AssignmentRoom.jsx"));
const TeachCourse = lazy(() => import("./online/TeachCourse.jsx"));
const CourseVideos = lazy(() => import("./offline/CourseVideos.jsx"));
const OfflineDashboard = lazy(() => import("./offline/OfflineDashboard.jsx"));
const OfflineCourses = lazy(() => import("./offline/OfflineCourses.jsx"));
const OfflineCourseEditor = lazy(() => import("./offline/OfflineCourseEditor.jsx"));
const CustomCoursePlayer = lazy(() => import("./offline/shared/CustomCoursePlayer.jsx"));
const OnlineClassroom = lazy(() => import("./online/Classroom.jsx"));
const OnlineClassroomCourse = lazy(() => import("./online/ClassroomCourse.jsx"));
const OnlineReports = lazy(() => import("./online/Reports.jsx"));
const OnlineSettings = lazy(() => import("./online/OnlineSettings.jsx"));
const OnlineCourseFees = lazy(() => import("./online/CourseFees.jsx"));
const OnlinePayFee = lazy(() => import("./online/PayCourseFee.jsx"));
const Notifications = lazy(() => import("./online/Notifications.jsx"));
const Forum = lazy(() => import("./online/Forum.jsx"));
const AdminPayments = lazy(() => import("./admin/AdminPayments.jsx"));
const AdminFinanceReport = lazy(() => import("./admin/AdminFinanceReport.jsx"));

// plans & certificates
const Checkout = lazy(() => import("./billing/Checkout.jsx"));
const CardReturn = lazy(() => import("./billing/CardReturn.jsx"));
const MyPlan = lazy(() => import("./billing/MyPlan.jsx"));
const Certificate = lazy(() => import("./billing/Certificate.jsx"));
const VerifyCertificate = lazy(() => import("./public/VerifyCertificate.jsx"));

const NeedHelp = lazy(() => import("./need-help/NeedHelp.jsx"));
const ContactPage = lazy(() => import("./need-help/ContactPage.jsx"));
const Settings = lazy(() => import("./settings/Settings.jsx"));
const ProfilePage = lazy(() => import("./settings/ProfilePage.jsx"));
const NotFound = lazy(() => import("./public/NotFound.jsx"));
const PrivacyPolicy = lazy(() => import("./legal/PrivacyPolicy.jsx"));
const TermsOfUse = lazy(() => import("./legal/TermsOfUse.jsx"));

// courses: a video player page + a full-page presentation for each course

const PageLoader = () => (
    <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
    </div>
);

// /dashboard sends each role to its own dashboard
const DashboardRedirect = () => {
    const { user } = useApi();
    return <Navigate to={dashboardPath(user)} replace />;
};

const App = () => {
    const { pathname } = useLocation();
    const { user, signedOutAt, forgetSignOut, Logout } = useApi();
    // Courses created in Offline → Courses join the catalog once loaded; every page re-renders with them
    const [, setCatalogVersion] = useState(0);
    useEffect(() => {
        const stop = onCoursesChange(() => setCatalogVersion((v) => v + 1));
        loadCustomCourses();
        return stop;
    }, []);
    // Settings → auto sign-out after a while without activity
    useIdleSignOut(Boolean(user), () => Logout(false));

    // The sign-out marker only matters for the page the user signed out on
    useEffect(() => {
        if (signedOutAt && pathname !== signedOutAt) forgetSignOut();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    return (
        <ErrorBoundary>
        <RouteTitle />
        <Suspense fallback={<PageLoader />}>
            <Routes>
                {/* Public, full-screen pages */}
                <Route element={<GuestRoute />}>
                    <Route path="/sign-up" element={<SignUp />} />
                    <Route path="/sign-in" element={<SignIn />} />
                </Route>
                <Route path="/forget-password" element={<ForgetPassword />} />
                <Route path="/forgot-password" element={<Navigate to="/forget-password" replace />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/need-help" element={<NeedHelp />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/terms-of-use" element={<TermsOfUse />} />

                {/* Public pages with the site navbar and footer */}
                <Route element={<MainLayout />}>
                    <Route path="/" element={<AcademyHome />} />
                    <Route path="/courses" element={<CoursesCatalog />} />
                    <Route path="/courses/:category" element={<CoursesCatalog />} />
                    <Route path="/instructors" element={<Instructors />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/pricing" element={<Pricing />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/app" element={<GetApp />} />
                    <Route path="/verify" element={<VerifyCertificate />} />
                    <Route path="/verify/:code" element={<VerifyCertificate />} />
                    <Route path="/online" element={<OnlineHome />} />
                    <Route path="/online/courses" element={<AvailableCourses />} />
                    <Route path="/online/courses/:slug" element={<OnlineCourseDetail />} />
                </Route>

                {/* Online program: students */}
                <Route element={<ProtectedRoute requiredRoles={["student"]} />}>
                    <Route element={<MainLayout />}>
                        <Route path="/online/my-applications" element={<MyApplications />} />
                        <Route path="/online/my-report" element={<OnlineMyReport />} />
                        <Route path="/online/classroom" element={<OnlineClassroom />} />
                        <Route path="/online/classroom/:courseId" element={<OnlineClassroomCourse />} />
                        <Route path="/online/assignment/:id" element={<AssignmentRoom />} />
                        <Route path="/online/pay/:applicationId" element={<OnlinePayFee />} />
                    </Route>
                </Route>

                {/* Online program: accountability and the course forum, for students, teachers and admins */}
                <Route element={<ProtectedRoute requiredRoles={["student", "teacher", "admin"]} program="online" />}>
                    <Route element={<MainLayout />}>
                        <Route path="/online/accountability" element={<Accountability />} />
                        <Route path="/online/forum" element={<Forum />} />
                        <Route path="/online/forum/:courseId" element={<Forum />} />
                        <Route path="/online/forum/:courseId/:topicId" element={<Forum />} />
                    </Route>
                </Route>

                {/* The quiz room is full screen too (students) */}
                <Route element={<ProtectedRoute requiredRoles={["student"]} />}>
                    <Route path="/online/quiz/:id" element={<QuizRoom />} />
                </Route>

                {/* The live room is full screen (no navbar): students, online teachers and admins */}
                <Route element={<ProtectedRoute requiredRoles={["student", "teacher", "admin"]} program="online" />}>
                    <Route path="/online/live/:id/room" element={<LiveRoom />} />
                </Route>

                {/* Offline side (self-paced courses): admins and offline teachers */}
                <Route element={<ProtectedRoute requiredRoles={["admin", "teacher"]} program="offline" />}>
                    <Route element={<MainLayout />}>
                        <Route path="/offline/dashboard" element={<OfflineDashboard />} />
                        <Route path="/offline/courses" element={<OfflineCourses />} />
                        <Route path="/offline/courses/new" element={<OfflineCourseEditor />} />
                        <Route path="/offline/courses/:id" element={<OfflineCourseEditor key="edit" />} />
                        <Route path="/offline/videos" element={<CourseVideos />} />
                        <Route path="/offline/students" element={<OfflineStudents />} />
                    </Route>
                </Route>

                {/* Online program: admins and online teachers */}
                <Route element={<ProtectedRoute requiredRoles={["admin", "teacher"]} program="online" />}>
                    <Route element={<MainLayout />}>
                        <Route path="/online/dashboard" element={<OnlineDashboard />} />
                        <Route path="/online/manage" element={<ManageCourses />} />
                        <Route path="/online/teach/:courseId" element={<TeachCourse />} />
                        <Route path="/online/manage/new" element={<AdminArea area="courses"><CourseEditor /></AdminArea>} />
                        <Route path="/online/manage/:id" element={<AdminArea area="courses"><CourseEditor key="edit" /></AdminArea>} />
                        <Route path="/online/students" element={<OnlineStudents />} />
                        <Route path="/online/students/:id" element={<OnlineStudentProfile />} />
                        <Route path="/online/attendance" element={<OnlineAttendance />} />
                        <Route path="/online/lessons" element={<OnlineLessons />} />
                        <Route path="/online/quizzes" element={<StaffQuizzes />} />
                        <Route path="/online/quizzes/:id/run" element={<QuizControl />} />
                        <Route path="/online/assignments" element={<StaffAssignments />} />
                        {/* live classes are part of lessons now: the old page goes to the lessons */}
                        <Route path="/online/live" element={<Navigate to="/online/lessons" replace />} />
                        <Route path="/online/course-videos" element={<Navigate to="/offline/videos" replace />} />
                        <Route path="/online/reports" element={<OnlineReports />} />
                    </Route>
                </Route>
                <Route element={<ProtectedRoute requiredRoles={["admin"]} />}>
                    <Route element={<MainLayout />}>
                        <Route path="/online/applications" element={<AdminArea area="applications"><OnlineApplications /></AdminArea>} />
                        <Route path="/online/teachers" element={<AdminArea area="teachers"><OnlineTeachers /></AdminArea>} />
                        <Route path="/offline/teachers" element={<AdminArea area="teachers"><OfflineTeachers /></AdminArea>} />
                        <Route path="/online/teachers/:id" element={<AdminArea area="teachers"><OnlineTeacherProfile /></AdminArea>} />
                        <Route path="/online/payments" element={<AdminArea area="payroll"><OnlineTeacherPayments /></AdminArea>} />
                        <Route path="/online/settings" element={<AdminArea area="settings"><OnlineSettings /></AdminArea>} />
                        <Route path="/online/fees" element={<AdminArea area="fees"><OnlineCourseFees /></AdminArea>} />
                    </Route>
                </Route>
                <Route element={<ProtectedRoute requiredRoles={["teacher"]} program="online" />}>
                    <Route element={<MainLayout />}>
                        <Route path="/online/my-payments" element={<OnlineMyPayments />} />
                    </Route>
                </Route>

                {/* Signed-in users */}
                <Route element={<ProtectedRoute />}>
                    <Route element={<MainLayout />}>
                        <Route path="/dashboard" element={<DashboardRedirect />} />
                        <Route path="/notifications" element={<Notifications />} />
                        <Route path="/my-courses" element={<MyCourses />} />
                        <Route path="/my-plan" element={<MyPlan />} />
                        <Route path="/checkout/card-return" element={<CardReturn />} />
                        <Route path="/checkout/course/:courseId" element={<Checkout />} />
                        <Route path="/checkout/:planId" element={<Checkout />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="/profile" element={<ProfilePage />} />
                        <Route path="/settings/devices" element={<Settings key="devices" initialTab="devices" />} />
                        <Route path="/edit-user" element={<EditProfile />} />
                    </Route>

                    {/* Printable certificate (no navbar/footer) */}
                    <Route path="/certificates/:course" element={<Certificate />} />

                    {/* Courses have their own full-screen layout: the courses created in Offline → Courses */}
                    <Route path="/learn/:slug" element={<CustomCoursePlayer />} />
                </Route>

                <Route element={<ProtectedRoute requiredRoles={["student"]} />}>
                    <Route element={<MainLayout />}>
                        <Route path="/student/dashboard" element={<StudentDashboard />} />
                    </Route>
                </Route>

                <Route element={<ProtectedRoute requiredRoles={["teacher"]} />}>
                    <Route element={<MainLayout />}>
                        <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
                    </Route>
                </Route>

                <Route element={<ProtectedRoute requiredRoles={["admin"]} />}>
                    <Route element={<MainLayout />}>
                        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                        <Route path="/admin/dashboard" element={<AdminDashboard />} />
                        <Route path="/admin/users" element={<AdminArea area="users"><AdminUsers /></AdminArea>} />
                        <Route path="/admin/roles" element={<AdminArea area="admins"><RolesPermissions /></AdminArea>} />
                        <Route path="/admin/security" element={<AdminArea area="loginLogs"><AdminSecurity /></AdminArea>} />
                        <Route path="/admin/teacher-videos" element={<AdminArea area="teachers"><TeacherVideos /></AdminArea>} />
                        <Route path="/admin/contact-page" element={<AdminArea area="settings"><ContactPageEditor /></AdminArea>} />
                        <Route path="/admin/approvals" element={<AdminArea area="approvals"><Approvals /></AdminArea>} />
                        <Route path="/admin/payments" element={<AdminArea area="payments"><AdminPayments /></AdminArea>} />
                        <Route path="/admin/finance" element={<AdminArea area="finance"><AdminFinanceReport /></AdminArea>} />
                        <Route path="/admin/legal" element={<AdminArea area="legal"><LegalEditor /></AdminArea>} />
                        <Route path="/admin/ads" element={<AdminArea area="ads"><AdminAds /></AdminArea>} />
                    </Route>
                </Route>

                <Route path="/unauthorized" element={<Unauthorized />} />
                <Route path="*" element={<NotFound />} />
            </Routes>
        </Suspense>
        {/* Samaale AI chat, available on every page */}
        {/* (not in the live room: its chat and Send button sit where the assistant button is) */}
        {!/^\/online\/live\/[^/]+\/room/.test(pathname) && can(user, "assistant") && <AssistantWidget />}
        {/* The site's confirmation box (components/ConfirmDialog.jsx) */}
        <ConfirmHost />
        <AppUpdate />
        <PasswordPromptHost />
        </ErrorBoundary>
    )
}

export default App