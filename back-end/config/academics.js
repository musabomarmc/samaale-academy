// Reference data shared by the sign-up forms (served to the front-end via GET /api/auth/config)

export const FACULTIES = {
    "Computing & Information Technology": ["Computer Science", "Software Engineering", "Information Systems", "Cybersecurity"],
    "Engineering": ["Civil Engineering", "Electrical Engineering", "Mechanical Engineering"],
    "Business & Economics": ["Accounting", "Business Administration", "Economics", "Finance"],
    "Health Sciences": ["Medicine", "Nursing", "Public Health", "Pharmacy"],
    "Education": ["Early Childhood Education", "Curriculum & Instruction", "Educational Leadership"],
    "Social Sciences & Humanities": ["Law", "Languages", "Political Science", "Sociology"]
};

export const GENDERS = ["Male", "Female"];
export const ACADEMIC_YEARS = ["Year 1", "Year 2", "Year 3", "Year 4", "Year 5"];
export const SEMESTERS = ["Semester 1", "Semester 2"];
export const ACADEMIC_TITLES = ["Professor", "Associate Professor", "Assistant Professor", "Senior Lecturer", "Lecturer", "Teaching Assistant"];
export const DEGREES = ["Bachelor", "Master", "PhD", "Postdoc"];
export const TEACHING_LANGUAGES = ["Somali", "English", "Arabic", "French", "Swahili"];
// Subjects an instructor can apply to teach
export const TEACHING_SUBJECTS = [
    "JavaScript", "React.js", "React Native", "Node.js", "Python", "HTML & CSS", "Responsive design",
    "UI/UX design", "Databases", "Git & GitHub", "Data analysis", "Cybersecurity"
];
export const TEACHING_MODES = ["On-campus", "Hybrid", "Online"];
export const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const TIME_SLOTS = ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00"];
// Teams an academy staff member (admin) can belong to
export const ADMIN_OFFICES = ["Operations", "Learner Support", "Content & Curriculum", "Technology", "Finance", "Marketing"];
export const ACCESS_LEVELS = ["standard", "elevated", "super_admin"];
export const SECURITY_QUESTIONS = [
    "What was the name of your first school?",
    "What is your mother's maiden name?",
    "In which city were you born?",
    "What was the name of your first pet?"
];

// Empty domain = any email is accepted for that role
export const emailDomainFor = (role) =>
    (process.env[`${role.toUpperCase()}_EMAIL_DOMAIN`] || "").trim().toLowerCase().replace(/^@/, "");

// Ids of the self-paced courses learners can take. Filled while the server runs with the courses published in
// Offline → Courses (utils/selfPacedCourses.js); every check that uses it (progress, plans, trial, purchases,
// certificates) follows automatically.
export const COURSE_IDS = [];
