// Role-based access control (RBAC): what each role may do. Super admins change it under Admin → Roles & permissions;
// the choices are stored in the database (utils/rbac.js) and enforced on the server:
//   admins    by area (requireArea, config/adminAccess.js): Standard and Elevated admins get the areas ticked for them;
//             Super Admins always have everything (so nobody can lock the academy out)
//   teachers and students    by permission (allow() in utils/rbac.js on their routes)

// Admin areas, with what each one opens
export const AREA_INFO = {
    dashboard: { label: "Dashboard", text: "The admin dashboard and its numbers" },
    approvals: { label: "Approvals", text: "Approve or reject teacher sign-ups" },
    users: { label: "Users", text: "Search users, suspend them and change their role" },
    inbox: { label: "Inbox", text: "Messages from the contact form" },
    courses: { label: "Courses", text: "Online and self-paced courses, lessons, live classes, categories" },
    applications: { label: "Applications", text: "Online course applications" },
    students: { label: "Students", text: "Student profiles, enrollments and attendance" },
    accountability: { label: "Accountability", text: "Warnings and notes for students and teachers" },
    reports: { label: "Reports", text: "Attendance and progress reports" },
    payments: { label: "Payments", text: "Check plan and course payments" },
    fees: { label: "Course fees", text: "Monthly fees of online courses" },
    teachers: { label: "Teachers", text: "Add teachers, assign courses, teacher pages" },
    payroll: { label: "Teacher salaries", text: "Monthly salaries of online teachers" },
    ads: { label: "Advertising", text: "Ads shown on the website" },
    discounts: { label: "Discount codes", text: "Create and change discount codes" },
    finance: { label: "Finance", text: "Income, expenses and the books" },
    refunds: { label: "Refunds", text: "Give money back for a payment" },
    legal: { label: "Legal pages", text: "Privacy policy and terms of use" },
    settings: { label: "Settings", text: "Online program and platform settings" },
    invites: { label: "Invitations", text: "Invite new admins" },
    loginLogs: { label: "Sign-in log", text: "Who signed in to the admin area" },
    admins: { label: "Admins & permissions", text: "Admin accounts, access levels and this page", locked: true }
};

// Teacher and student permissions (key → what it allows)
export const ROLE_PERMISSIONS = {
    teacherOnline: {
        label: "Online teacher",
        permissions: {
            lessons: { label: "Lessons & videos", text: "Add, edit and upload lessons, quizzes and assignments" },
            grading: { label: "Grade assignments", text: "Mark students' submitted work" },
            live: { label: "Live classes", text: "Schedule and run live classes" },
            attendance: { label: "Attendance", text: "Mark and see attendance" },
            students: { label: "Students", text: "See their students and export the list" },
            messageStudents: { label: "Message students", text: "Send messages to their students" },
            completeStudents: { label: "Mark courses completed", text: "Mark a student's course as completed" },
            notes: { label: "Accountability notes", text: "Write notes and warnings for students" },
            forum: { label: "Course forum", text: "Read, post and moderate in their courses' forum" },
            reports: { label: "Reports", text: "See and export their reports" }
        }
    },
    teacherOffline: {
        label: "Offline teacher",
        permissions: {
            createCourses: { label: "Create self-paced courses", text: "Create and edit their courses and send them for approval" },
            uploadVideos: { label: "Upload videos", text: "Upload lesson videos (an admin approves them)" },
            students: { label: "Learners", text: "See the self-paced learners" }
        }
    },
    student: {
        label: "Student",
        permissions: {
            applyOnline: { label: "Apply for online courses", text: "Apply and join live online courses" },
            liveClasses: { label: "Join live classes", text: "Join their courses' live classes" },
            forum: { label: "Course forum", text: "Read and post in their courses' forum" },
            rateCourses: { label: "Rate courses", text: "Give feedback and stars to their courses" },
            buyCourses: { label: "Buy courses and plans", text: "Pay for plans and self-paced courses" },
            assistant: { label: "Samaale AI", text: "Ask the AI assistant" }
        }
    }
};

export const PERMISSION_GROUPS = Object.keys(ROLE_PERMISSIONS);
