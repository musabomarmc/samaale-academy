import {
    COURSE_IDS, ADMIN_OFFICES, ACCESS_LEVELS, SECURITY_QUESTIONS, emailDomainFor
} from "../config/academics.js";

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_RE = /^\+?[0-9\s-]{7,20}$/;

const filled = (value) => typeof value === "string" ? value.trim() !== "" : value !== undefined && value !== null;

export const checkEmail = (email, role) => {
    if (!filled(email) || !EMAIL_RE.test(email)) return "Please enter a valid email address";
    const domain = emailDomainFor(role);
    if (domain && !email.toLowerCase().endsWith(`@${domain}`)) {
        return `${role[0].toUpperCase() + role.slice(1)} email must end with @${domain}`;
    }
    return null;
};

export const PASSWORD_MIN = { student: 8, teacher: 8, admin: 10 };
// bcrypt only reads the first 72 bytes of a password; longer ones are refused instead of silently cut
export const PASSWORD_MAX_BYTES = 72;
// Hashing cost for bcrypt (each +1 doubles the work)
export const BCRYPT_ROUNDS = 12;

const COMMON_PASSWORDS = new Set([
    "password", "password1", "password123", "passw0rd", "12345678", "123456789", "1234567890", "qwerty123",
    "qwertyuiop", "iloveyou", "abc12345", "admin123", "welcome1", "letmein1", "samaale123", "11111111"
]);

// The one password rule for sign-up, password change and password reset. Returns an error message or null.
export const passwordProblem = (password, role = "student") => {
    const min = PASSWORD_MIN[role] || 8;
    if (typeof password !== "string" || password.length < min) return `Password must be at least ${min} characters`;
    if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) return "Password is too long (72 characters at most)";
    if (!(/[A-Za-z]/.test(password) && /[0-9]/.test(password))) return "Password must include at least one letter and one number";
    if (COMMON_PASSWORDS.has(password.toLowerCase())) return "This password is too common. Please choose another one";
    return null;
};

// confirmPassword is optional: the quick student sign-up has a single password field with a "show" toggle
const checkPassword = (data, role) => {
    const { password, confirmPassword } = data;
    const problem = passwordProblem(filled(password) ? password : "", role);
    if (problem) return problem;
    if (confirmPassword !== undefined && password !== confirmPassword) return "Passwords do not match";
    return null;
};

// Runs [condition, message] pairs and returns the first failing message
const firstError = (checks) => {
    for (const check of checks) {
        if (typeof check === "string") return check;
        if (Array.isArray(check) && !check[0]) return check[1];
    }
    return null;
};

const fullName = (data) => [filled(data.fullName) && data.fullName.trim().length >= 3, "Please enter your full name"];
const code = (data) => [/^\d{6}$/.test(data.otp || ""), "Enter the 6-digit code we emailed you"];
const agreed = (data) => [data.consents?.terms && data.consents?.privacy, "Please accept the Terms of Use and Privacy Policy"];

// Learners: a quick sign-up (name, email, password), confirmed with an emailed code
const validateStudent = (data) => firstError([
    fullName(data),
    checkEmail(data.email, "student"),
    checkPassword(data, "student"),
    [!filled(data.phone) || PHONE_RE.test(data.phone), "Phone number is not valid"],
    [!filled(data.interest) || COURSE_IDS.includes(data.interest), "Please choose a course from the list"],
    code(data),
    agreed(data)
]);

const validateAdmin = (data) => firstError([
    [/^ADM-/i.test(data.inviteCode || ""), "Invitation code must start with ADM-"],
    fullName(data),
    checkEmail(data.email, "admin"),
    checkPassword(data, "admin"),
    [!filled(data.phone) || PHONE_RE.test(data.phone), "Phone number is not valid"],
    [ADMIN_OFFICES.includes(data.office), "Team is required"],
    [filled(data.position), "Position is required"],
    [filled(data.governmentIdNumber), "Government ID number is required"],
    [ACCESS_LEVELS.includes(data.requestedAccessLevel), "Requested access level is required"],

    [data.twoFactorEnabled === true, "Two-factor authentication is required for admin accounts"],
    [SECURITY_QUESTIONS.includes(data.securityQuestion), "Security question is required"],
    [filled(data.securityAnswer) && data.securityAnswer.trim().length >= 2, "Security answer is required"],
    [EMAIL_RE.test(data.backupEmail || ""), "Please enter a valid backup email"],
    [(data.backupEmail || "").toLowerCase() !== (data.email || "").toLowerCase(), "Backup email must be different from your work email"],

    [data.consents?.accuracy && data.consents?.auditPolicy, "You must confirm accuracy and accept the audit & compliance policy"]
]);

export const VALIDATORS = {
    student: validateStudent,
    admin: validateAdmin
};
