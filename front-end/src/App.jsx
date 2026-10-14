import { lazy, Suspense, useEffect, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom"
import { Loader2 } from "lucide-react";

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import RouteTitle from "./components/RouteTitle.jsx";
import AssistantWidget from "./components/assistant/AssistantWidget.jsx";
import MainLayout from "./components/MainLayout.jsx"
import { useApi } from "./context/api.context.jsx";
import { useIdleSignOut } from "./utils/siteSettings.js";
import GuestRoute from "./components/GuestRoute.jsx";
import { loadCustomCourses, onCoursesChange } from "./pages/Courses/courses.js";
import { dashboardPath } from "./utils/roles.js";

// Pages load on demand so the first visit only downloads what it needs
const AcademyHome = lazy(() => import("./pages/Courses/Home.jsx"));
const CoursesCatalog = lazy(() => import("./pages/public/CoursesCatalog.jsx"));
const Instructors = lazy(() => import("./pages/public/Instructors.jsx"));
const About = lazy(() => import("./pages/public/About.jsx"));
const Pricing = lazy(() => import("./pages/public/Pricing.jsx"));

// authentication
const SignIn = lazy(() => import("./pages/authentication/Sign_in.jsx"));
const SignUp = lazy(() => import("./pages/authentication/Sign_up.jsx"));
const ForgetPassword = lazy(() => import("./pages/authentication/ForgetPassword.jsx"));
const EditProfile = lazy(() => import("./pages/authentication/EditProfile.jsx"));
const Unauthorized = lazy(() => import("./pages/authentication/Unauthorized.jsx"));

// dashboards
const StudentDashboard = lazy(() => import("./pages/dashboard/StudentDashboard.jsx"));
const TeacherDashboard = lazy(() => import("./pages/dashboard/TeacherDashboard.jsx"));
const AdminDashboard = lazy(() => import("./pages/dashboard/AdminDashboard.jsx"));
const AdminUsers = lazy(() => import("./pages/dashboard/AdminUsers.jsx"));
const MyCourses = lazy(() => import("./pages/dashboard/MyCourses.jsx"));
const Approvals = lazy(() => import("./pages/admin/Approvals.jsx"));
const LegalEditor = lazy(() => import("./pages/admin/LegalEditor.jsx"));
const AdminAds = lazy(() => import("./pages/admin/Ads.jsx"));
// Online program
const OnlineHome = lazy(() => import("./pages/online/OnlineHome.jsx"));
const AvailableCourses = lazy(() => import("./pages/online/AvailableCourses.jsx"));
const OnlineCourseDetail = lazy(() => import("./pages/online/OnlineCourseDetail.jsx"));
const MyApplications = lazy(() => import("./pages/online/MyApplications.jsx"));
const OnlineMyReport = lazy(() => import("./pages/online/MyReport.jsx"));
const OnlineDashboard = lazy(() => import("./pages/online/OnlineDashboard.jsx"));
const ManageCourses = lazy(() => import("./pages/online/ManageCourses.jsx"));
const CourseEditor = lazy(() => import("./pages/online/CourseEditor.jsx"));
const OnlineApplications = lazy(() => import("./pages/online/Applications.jsx"));
const OnlineStudents = lazy(() => import("./pages/online/Students.jsx"));
const OnlineStudentProfile = lazy(() => import("./pages/online/StudentProfile.jsx"));
const OnlineAttendance = lazy(() => import("./pages/online/Attendance.jsx"));
const LiveClasses = lazy(() => import("./pages/online/LiveClasses.jsx"));
const LiveRoom = lazy(() => import("./pages/online/LiveRoom.jsx"));
const Accountability = lazy(() => import("./pages/online/Accountability.jsx"));
const OfflineStudents = lazy(() => import("./pages/offline/OfflineStudents.jsx"));
const OfflineTeachers = lazy(() => import("./pages/offline/OfflineTeachers.jsx"));
const OnlineTeachers = lazy(() => import("./pages/online/Teachers.jsx"));
const OnlineTeacherProfile = lazy(() => import("./pages/online/TeacherProfile.jsx"));
const OnlineTeacherPayments = lazy(() => import("./pages/online/TeacherPayments.jsx"));
const OnlineMyPayments = lazy(() => import("./pages/online/MyPayments.jsx"));
const OnlineLessons = lazy(() => import("./pages/online/Lessons.jsx"));
const CourseVideos = lazy(() => import("./pages/offline/CourseVideos.jsx"));
const OfflineDashboard = lazy(() => import("./pages/offline/OfflineDashboard.jsx"));
const OfflineCourses = lazy(() => import("./pages/offline/OfflineCourses.jsx"));
const OfflineCourseEditor = lazy(() => import("./pages/offline/OfflineCourseEditor.jsx"));
const CustomCoursePlayer = lazy(() => import("./pages/Courses/shared/CustomCoursePlayer.jsx"));
const OnlineClassroom = lazy(() => import("./pages/online/Classroom.jsx"));
const OnlineClassroomCourse = lazy(() => import("./pages/online/ClassroomCourse.jsx"));
const OnlineReports = lazy(() => import("./pages/online/Reports.jsx"));
const OnlineSettings = lazy(() => import("./pages/online/OnlineSettings.jsx"));
const OnlineCourseFees = lazy(() => import("./pages/online/CourseFees.jsx"));
const OnlinePayFee = lazy(() => import("./pages/online/PayCourseFee.jsx"));
const Notifications = lazy(() => import("./pages/Notifications.jsx"));
const AdminPayments = lazy(() => import("./pages/dashboard/AdminPayments.jsx"));
const AdminFinanceReport = lazy(() => import("./pages/dashboard/AdminFinanceReport.jsx"));

// plans & certificates
const Checkout = lazy(() => import("./pages/billing/Checkout.jsx"));
const CardReturn = lazy(() => import("./pages/billing/CardReturn.jsx"));
const MyPlan = lazy(() => import("./pages/billing/MyPlan.jsx"));
const Certificate = lazy(() => import("./pages/billing/Certificate.jsx"));
const VerifyCertificate = lazy(() => import("./pages/public/VerifyCertificate.jsx"));

const NeedHelp = lazy(() => import("./pages/need-help/NeedHelp.jsx"));
const ContactPage = lazy(() => import("./pages/need-help/ContactPage.jsx"));
const Settings = lazy(() => import("./pages/settings/Settings.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy.jsx"));
const TermsOfUse = lazy(() => import("./pages/TermsOfUse.jsx"));

// courses: a video player page + a full-page presentation for each course
const ReactCoursePlayer = lazy(() => import("./pages/Courses/React js Course/ReactCoursePlayer.jsx"));
const ReactCoursePresentation = lazy(() => import("./pages/Courses/React js Course/React-course-presentation.jsx"));
const JavaScriptCoursePlayer = lazy(() => import("./pages/Courses/JavaScript course/JavaScriptCoursePlayer.jsx"));
const JavaScriptCoursePresentation = lazy(() => import("./pages/Courses/JavaScript course/JavaScript-course-presentation.jsx"));
const NodejsCoursePlayer = lazy(() => import("./pages/Courses/Nodejs course/NodejsCoursePlayer.jsx"));
const NodejsCoursePresentation = lazy(() => import("./pages/Courses/Nodejs course/Nodejs-course.jsx"));
const ReactNativeCoursePlayer = lazy(() => import("./pages/Courses/React Native course/ReactNativeCoursePlayer.jsx"));
const ReactNativeCoursePresentation = lazy(() => import("./pages/Courses/React Native course/React-Native-course.jsx"));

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
                        <Route path="/online/pay/:applicationId" element={<OnlinePayFee />} />
                    </Route>
                </Route>

                {/* Online program: accountability, for students, teachers and admins */}
                <Route element={<ProtectedRoute requiredRoles={["student", "teacher", "admin"]} program="online" />}>
                    <Route element={<MainLayout />}>
                        <Route path="/online/accountability" element={<Accountability />} />
                    </Route>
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
                        <Route path="/online/manage/new" element={<CourseEditor />} />
                        <Route path="/online/manage/:id" element={<CourseEditor key="edit" />} />
                        <Route path="/online/students" element={<OnlineStudents />} />
                        <Route path="/online/students/:id" element={<OnlineStudentProfile />} />
                        <Route path="/online/attendance" element={<OnlineAttendance />} />
                        <Route path="/online/lessons" element={<OnlineLessons />} />
                        <Route path="/online/live" element={<LiveClasses />} />
                        <Route path="/online/course-videos" element={<Navigate to="/offline/videos" replace />} />
                        <Route path="/online/reports" element={<OnlineReports />} />
                    </Route>
                </Route>
                <Route element={<ProtectedRoute requiredRoles={["admin"]} />}>
                    <Route element={<MainLayout />}>
                        <Route path="/online/applications" element={<OnlineApplications />} />
                        <Route path="/online/teachers" element={<OnlineTeachers />} />
                        <Route path="/offline/teachers" element={<OfflineTeachers />} />
                        <Route path="/online/teachers/:id" element={<OnlineTeacherProfile />} />
                        <Route path="/online/payments" element={<OnlineTeacherPayments />} />
                        <Route path="/online/settings" element={<OnlineSettings />} />
                        <Route path="/online/fees" element={<OnlineCourseFees />} />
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
                        <Route path="/profile" element={<Settings key="profile" initialTab="profile" />} />
                        <Route path="/settings/devices" element={<Settings key="devices" initialTab="devices" />} />
                        <Route path="/edit-user" element={<EditProfile />} />
                    </Route>

                    {/* Printable certificate (no navbar/footer) */}
                    <Route path="/certificates/:course" element={<Certificate />} />

                    {/* Courses have their own full-screen layout */}
                    <Route path="/reactjs-course" element={<ReactCoursePlayer />} />
                    <Route path="/reactjs-course/presentation/*" element={<ReactCoursePresentation />} />
                    <Route path="/javascript-course" element={<JavaScriptCoursePlayer />} />
                    <Route path="/javascript-course/presentation/*" element={<JavaScriptCoursePresentation />} />
                    <Route path="/nodejs-course" element={<NodejsCoursePlayer />} />
                    <Route path="/nodejs-course/presentation/*" element={<NodejsCoursePresentation />} />
                    <Route path="/react-native-course" element={<ReactNativeCoursePlayer />} />
                    <Route path="/react-native-course/presentation/*" element={<ReactNativeCoursePresentation />} />
                    {/* courses created in Offline → Courses */}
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
                        <Route path="/admin/users" element={<AdminUsers />} />
                        <Route path="/admin/approvals" element={<Approvals />} />
                        <Route path="/admin/payments" element={<AdminPayments />} />
                        <Route path="/admin/finance" element={<AdminFinanceReport />} />
                        <Route path="/admin/legal" element={<LegalEditor />} />
                        <Route path="/admin/ads" element={<AdminAds />} />
                    </Route>
                </Route>

                <Route path="/unauthorized" element={<Unauthorized />} />
                <Route path="*" element={<NotFound />} />
            </Routes>
        </Suspense>
        {/* Samaale AI chat, available on every page */}
        {/* (not in the live room: its chat and Send button sit where the assistant button is) */}
        {!/^\/online\/live\/[^/]+\/room/.test(pathname) && <AssistantWidget />}
        </ErrorBoundary>
    )
}

export default App
