import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useT } from "../i18n/online.js";

// Browser-tab title for each page (first matching prefix wins)
const TITLES = [
    ["/courses", "Courses"],
    ["/instructors", "Instructors"],
    ["/about", "About us"],
    ["/pricing", "Pricing"],
    ["/checkout", "Checkout"],
    ["/my-plan", "My plan"],
    ["/certificates", "Certificate"],
    ["/verify", "Verify a certificate"],
    ["/admin/payments", "Payments"],
    ["/admin/legal", "Legal pages"],
    ["/online/dashboard", "Online dashboard"],
    ["/online/reports", "Reports"],
    ["/online/settings", "Online settings"],
    ["/notifications", "Notifications"],
    ["/online/teachers", "Online teachers"],
    ["/online/payments", "Teacher salaries"],
    ["/online/my-payments", "My payments"],
    ["/online/lessons", "Lessons & videos"],
    ["/offline/videos", "Course videos"],
    ["/offline/courses/new", "Create a new course"],
    ["/offline/courses", "Self-paced courses"],
    ["/offline/dashboard", "Report"],
    ["/learn", "Self-paced courses"],
    ["/online/classroom", "My classroom"],
    ["/online/students", "Online students"],
    ["/online/attendance", "Attendance"],
    ["/online/manage", "Online courses"],
    ["/online/applications", "Online applications"],
    ["/online/my-applications", "My applications"],
    ["/online/courses", "Available online courses"],
    ["/contact", "Contact"],
    ["/sign-in", "Sign in"],
    ["/sign-up", "Create account"],
    ["/forget-password", "Reset password"],
    ["/student/dashboard", "Dashboard"],
    ["/teacher/dashboard", "Teacher Hub"],
    ["/admin/dashboard", "Admin dashboard"],
    ["/admin/users", "Users"],
    ["/admin/approvals", "Approvals"],
    ["/my-courses", "My learning"],
    ["/profile", "Profile"],
    ["/settings", "Settings"],
    ["/edit-user", "Edit profile"],
    ["/reactjs-course", "React.js course"],
    ["/javascript-course", "JavaScript course"],
    ["/nodejs-course", "Node.js course"],
    ["/react-native-course", "React Native course"],
    ["/need-help", "Help center"],
    ["/privacy-policy", "Privacy policy"],
    ["/terms-of-use", "Terms of use"]
];

const RouteTitle = () => {
    const t = useT();
    const { pathname } = useLocation();
    useEffect(() => {
        const match = TITLES.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`));
        document.title = match ? `${t(match[1])} · Samaale Academy` : `Samaale Academy — ${t("Learn to code")}`;
    }, [pathname, t]);
    return null;
};

export default RouteTitle;
