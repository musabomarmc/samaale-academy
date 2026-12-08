import userTable from "../models/auth.model.js"
import inviteTable from "../models/invite.model.js";
import loginLogTable from "../models/loginLog.model.js";
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import crypto from "crypto";
import fs from "fs";
import path from "path";
import progressTable from "../models/progress.model.js";
import subscriptionTable from "../models/subscription.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import videoViewTable from "../models/videoView.model.js";
import certificateTable from "../models/certificate.model.js";
import sessionTable from "../models/session.model.js";
import notificationTable from "../models/notification.model.js";
import applicationTable from "../models/application.model.js";
import onlineCourseTable from "../models/onlineCourse.model.js";
import { pushSubscriptionTable } from "../utils/push.js";
import { createSession, revokeSessions, maxDevices, describeDevice } from "../utils/sessions.js";
import { removeUploadedFiles, AVATAR_DIR, DOCUMENT_DIR } from "../config/upload.js";
import { issueOtp, checkOtp, OtpError, OTP_COOLDOWN_SECONDS } from "../utils/otp.js";
import { VALIDATORS, checkEmail, PASSWORD_MIN, passwordProblem, BCRYPT_ROUNDS } from "../utils/signupValidation.js";
import { signedInAccount, readToken, JWT_OPTIONS } from "../middleware/auth.middleware.js";
import { lockedMinutes, recordLoginFailure, clearLoginFailures, firstInWindow } from "../middleware/security.js";
import passwordResetTable from "../models/passwordReset.model.js";
import otpTable from "../models/otp.model.js";
import transporter, { emailConfigured } from "../config/email.js";
import {
    TEACHING_LANGUAGES, TEACHING_SUBJECTS, ADMIN_OFFICES, ACCESS_LEVELS, SECURITY_QUESTIONS, emailDomainFor
} from "../config/academics.js";
import { serverError } from "../utils/http.js";
import { adminAreasOf } from "../config/adminAccess.js";
import { permissionsOf } from "../utils/rbac.js";
import { videoAccessOf } from "../utils/videoAccess.js";
import { audit, securityAlert } from "../utils/audit.js";
import { inform } from "../utils/notify.js";

const SIGNUP_ROLES = ["student", "teacher", "admin"];
// Teachers do not sign up on the website: the academy registers them (Online → Teachers)
const SELF_SIGNUP_ROLES = ["student", "admin"];
const TEACHERS_BY_ACADEMY = "Teacher accounts are created by Samaale Academy. If you would like to teach with us, please contact us.";

const ALREADY_SIGNED_IN = (role) => `You are signed in with a ${role} account. Sign out first if you need to create a different account.`;
const TOKEN_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days
const REMEMBER_AGE = 30 * 24 * 60 * 60 * 1000; // 30 days

const cookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: TOKEN_AGE
};

// "Remember me" keeps the cookie for 30 days; otherwise it is a browser-session cookie (token valid 1 day).
// Each sign-in is a device session; beyond maxDevices() the least recently used device is signed out.
const startSession = async (req, res, user, remember) => {
    // A device (browser + system) this account has not used lately: the owner is told (email + notification)
    const device = describeDevice(req.headers["user-agent"]);
    const [known, usedBefore] = await Promise.all([sessionTable.exists({ user: user._id, device }), sessionTable.exists({ user: user._id })]);
    const sid = await createSession(req, user, remember ? REMEMBER_AGE : 24 * 60 * 60 * 1000);
    audit(req, "auth.sign_in", { actor: user, target: user, details: { device } });
    if (!known && usedBefore) notifyNewDevice(req, user, device);
    if (req.lang && user.language !== req.lang) await userTable.updateOne({ _id: user._id }, { language: req.lang });
    const token = jwt.sign({ id: user._id.toString(), sid }, process.env.JWT_SECRET, { expiresIn: remember ? "30d" : "1d", algorithm: "HS256" });
    // The token lives only in this httpOnly cookie: page scripts (and so XSS) can never read it
    res.cookie("access_token", token, { ...cookieOptions, maxAge: remember ? REMEMBER_AGE : undefined });
};

// "New sign-in to your account": email and in-app notification, a security log entry, and an alert for admin accounts
const notifyNewDevice = (req, user, device) => {
    audit(req, "auth.new_device", { actor: user, target: user, result: "info", details: { device } });
    if (user.role === "admin") securityAlert(`new-device:${user._id}`, `admin account ${user.email} signed in on a new device (${device}, address ${req.ip})`);
    const when = new Date().toUTCString();
    inform(user._id, { type: "account", title: "New sign-in to your account", body: `${device} · ${when}. If this was not you, change your password and sign out the other devices in Settings.`, link: "/settings" });
    if (!emailConfigured()) return;
    transporter.sendMail({
        from: process.env.EMAIL,
        to: user.email,
        subject: "New sign-in to your Samaale Academy account",
        text: [
            `Hello ${user.firstName || ""},`.trim(),
            "",
            "Your Samaale Academy account was just signed in on a device it has not used recently:",
            `Device: ${device}`,
            `Address: ${req.ip}`,
            `Time: ${when}`,
            "",
            "If this was you, there is nothing to do.",
            "If it was not you, change your password now (Settings → Security), sign out the other devices there, and contact us.",
            "",
            "Samaale Academy"
        ].join("\n")
    }).catch((error) => console.error("Could not send new-device notice:", error.message));
};

// Admins always sign in with a second step (a code emailed to them); other people when they switched it on
export const twoFactorOn = (user) => user?.role === "admin" || user?.security?.twoFactor === true;

// Remove secrets before sending a user to the client
// (resetCode / resetCodeExpires: fields of the old reset flow that older user documents may still hold)
export const publicUser = (user) => {
    const { password, resetCode, resetCodeExpires, ...rest } = user.toObject();
    if (rest.admin) delete rest.admin.securityAnswer;
    // the parts of the admin area this admin may open (the website hides the rest; the server enforces it)
    if (rest.role === "admin") rest.adminAreas = adminAreasOf(user);
    // what a teacher or student may do (Admin → Roles & permissions; the server enforces it too)
    else rest.permissions = permissionsOf(user);
    // which lesson videos a teacher may add (Admin → Teacher videos)
    if (rest.role === "teacher") rest.videoAccess = videoAccessOf(user);
    return rest;
};


const otpFailure = (res, error) => {
    if (error instanceof OtpError) {
        return res.status(error.status).json({
            success: false,
            message: error.message,
            retryAfter: error.retryAfter
        });
    }
    return serverError(res, error);
};

// Reference data for the sign-up forms
export const auth_config = (req, res) => {
    res.json({
        success: true,
        data: {
            emailDomains: Object.fromEntries(SIGNUP_ROLES.map((role) => [role, emailDomainFor(role)])),
            passwordMin: PASSWORD_MIN,
            otpCooldownSeconds: OTP_COOLDOWN_SECONDS,
            teachingLanguages: TEACHING_LANGUAGES,
            teachingSubjects: TEACHING_SUBJECTS,
            adminOffices: ADMIN_OFFICES,
            accessLevels: ACCESS_LEVELS,
            securityQuestions: SECURITY_QUESTIONS
        }
    });
};

// ---------- Sign up ----------

// Step "Verification": email a 6-digit code to a student/teacher who is signing up
export const send_signup_otp = async (req, res) => {
    const { role, username } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    if (role === "teacher") return res.status(403).json({ success: false, message: TEACHERS_BY_ACADEMY });
    if (role !== "student") {
        return res.status(400).json({ success: false, message: "Role must be student" });
    }
    const account = await signedInAccount(req);
    if (account) return res.status(403).json({ success: false, code: "ALREADY_SIGNED_IN", message: ALREADY_SIGNED_IN(account.role) });
    const emailError = checkEmail(email, role);
    if (emailError) return res.status(400).json({ success: false, message: emailError });

    try {
        if (await userTable.exists({ email })) {
            return res.status(409).json({ success: false, message: "Email already exists" });
        }
        if (username && await userTable.exists({ username: username.trim().toLowerCase() })) {
            return res.status(409).json({ success: false, message: "Username is already taken" });
        }

        await issueOtp(email, "signup");
        return res.json({ success: true, message: `Verification code sent to ${email}` });
    } catch (error) {
        return otpFailure(res, error);
    }
};

// Checks the code without using it up, so the form can move on; sign_up checks it again
export const verify_signup_otp = async (req, res) => {
    const { email, code } = req.body;
    if (!email || !code) {
        return res.status(400).json({ success: false, message: "Email and code are required" });
    }

    try {
        const error = await checkOtp(email.trim(), "signup", code, { consume: false });
        if (error) return res.status(400).json({ success: false, message: error });
        return res.json({ success: true, message: "Email verified" });
    } catch (error) {
        return serverError(res, error);
    }
};

const envInviteCodes = () =>
    (process.env.ADMIN_INVITE_CODES || "").split(",").map((code) => code.trim().toUpperCase()).filter(Boolean);

// Codes come from the admin_invites collection, or from ADMIN_INVITE_CODES in .env to bootstrap the first admins
const findUsableInvite = async (rawCode = "") => {
    const code = rawCode.trim().toUpperCase();
    let invite = await inviteTable.findOne({ code });

    if (!invite && envInviteCodes().includes(code)) {
        invite = await inviteTable.create({ code }).catch(() => inviteTable.findOne({ code }));
    }

    if (!invite || invite.usedAt || (invite.expiresAt && invite.expiresAt < new Date())) return null;
    return invite;
};

// Admin step 1: check the invitation code before showing the rest of the form
export const verify_invite = async (req, res) => {
    const code = req.body.code?.trim() || "";
    if (!/^ADM-/i.test(code)) {
        return res.status(400).json({ success: false, message: "Invitation code must start with ADM-" });
    }

    try {
        const invite = await findUsableInvite(code);
        if (!invite) {
            return res.status(400).json({ success: false, message: "Invalid, expired or already used invitation code" });
        }
        return res.json({ success: true, message: "Invitation code verified" });
    } catch (error) {
        return serverError(res, error);
    }
};

const text = (value) => (typeof value === "string" && value.trim() ? value.trim() : undefined);
const number = (value) => (value === "" || value === undefined || value === null ? undefined : Number(value));
const list = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : undefined);

// e.g. STU-2026-483920 (retries until the number is not taken)
export const generateId = async (prefix, field) => {
    for (;;) {
        const id = `${prefix}-${new Date().getFullYear()}-${crypto.randomInt(100000, 1000000)}`;
        if (!await userTable.exists({ [field]: id })) return id;
    }
};

const CONSENT_KEYS = ["terms", "privacy", "dataProcessing", "backgroundCheck", "auditPolicy", "accuracy"];

const buildStudent = (data) => ({
    emailVerified: true,
    status: "active",
    student: {
        interest: text(data.interest)
    }
});

// A unique username from the email address, e.g. "amina.yusuf" or "amina.yusuf4821"
const usernameFrom = async (email) => {
    const base = email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 24).padEnd(4, "0");
    let candidate = base;
    while (await userTable.exists({ username: candidate })) candidate = `${base}${crypto.randomInt(100, 10000)}`;
    return candidate;
};

const buildAdmin = async (data) => ({
    status: "pending",
    admin: {
        office: data.office,
        position: text(data.position),
        governmentIdNumber: text(data.governmentIdNumber),
        requestedAccessLevel: data.requestedAccessLevel,
        twoFactorEnabled: true,
        securityQuestion: data.securityQuestion,
        // Answers are compared case-insensitively, so normalise before hashing
        securityAnswer: await bcrypt.hash(data.securityAnswer.trim().toLowerCase(), BCRYPT_ROUNDS),
        backupEmail: data.backupEmail.trim().toLowerCase(),
        inviteCode: data.inviteCode.trim().toUpperCase()
    }
});

const SIGNUP_MESSAGES = {
    student: "Your account is ready. Sign in to begin your free 7-day trial.",
    admin: "Request submitted. A super admin must activate your account before you can sign in."
};

// Expects multipart/form-data: a JSON "data" field plus the uploaded files
export const sign_up = async (req, res) => {
    const files = req.files || {};
    const fail = (status, message) => {
        removeUploadedFiles(files);
        return res.status(status).json({ success: false, message });
    };

    let data;
    try {
        data = JSON.parse(req.body.data ?? "{}");
    } catch {
        return fail(400, "Invalid sign-up data");
    }

    const { role } = data;
    if (role === "teacher") return fail(403, TEACHERS_BY_ACADEMY);
    if (!SELF_SIGNUP_ROLES.includes(role)) {
        return fail(400, `Role must be one of: ${SELF_SIGNUP_ROLES.join(", ")}`);
    }

    const account = await signedInAccount(req);
    if (account) return fail(403, ALREADY_SIGNED_IN(account.role));

    const firstFiles = Object.fromEntries(Object.entries(files).map(([field, list]) => [field, list[0]]));
    const validationError = VALIDATORS[role](data, firstFiles);
    if (validationError) return fail(400, validationError);
    // Only the profile photo is kept from a sign-up: any other file sent is removed straight away
    const { profilePhoto, ...unused } = files;
    removeUploadedFiles(unused);
    for (const field of Object.keys(unused)) delete files[field];

    const email = data.email.trim().toLowerCase();
    let username = text(data.username)?.toLowerCase();
    let invite = null;

    try {
        if (!username) username = await usernameFrom(email);
        const taken = await userTable.findOne({ $or: [{ email }, ...(username ? [{ username }] : [])] });
        if (taken) return fail(409, taken.email === email ? "Email already exists" : "Username is already taken");

        if (role === "student" && text(data.studentId) && await userTable.exists({ "student.studentId": text(data.studentId) })) {
            return fail(409, "This Student ID is already registered");
        }

        if (role === "admin") {
            const usable = await findUsableInvite(data.inviteCode);
            // Claim atomically so one code cannot create two accounts
            invite = usable && await inviteTable.findOneAndUpdate(
                { _id: usable._id, usedAt: null },
                { usedAt: new Date(), usedByEmail: email },
                { returnDocument: "after" }
            );
            if (!invite) return fail(400, "Invalid, expired or already used invitation code");
        } else {
            const otpError = await checkOtp(email, "signup", data.otp);
            if (otpError) return fail(400, otpError);
        }

        const [firstName, ...otherNames] = data.fullName.trim().split(/\s+/);
        const now = new Date();
        const photo = files.profilePhoto?.[0];

        const roleFields = role === "student" ? buildStudent(data)
            : await buildAdmin(data);

        const newUser = new userTable({
            language: req.lang || undefined,
            fullName: data.fullName.trim(),
            firstName,
            lastName: otherNames.join(" "),
            username,
            email,
            password: await bcrypt.hash(data.password, BCRYPT_ROUNDS),
            role,
            avatar: photo ? `/uploads/avatars/${photo.filename}` : undefined,
            dateOfBirth: text(data.dateOfBirth),
            gender: text(data.gender),
            nationality: text(data.nationality),
            maritalStatus: text(data.maritalStatus),
            phone: text(data.phone),
            altPhone: text(data.altPhone),
            address: text(data.address),
            city: text(data.city),
            country: text(data.country),
            consents: Object.fromEntries(CONSENT_KEYS.filter((key) => data.consents?.[key] === true).map((key) => [key, now])),
            ...roleFields
        });

        const savedUser = await newUser.save();


        return res.status(201).json({
            success: true,
            message: SIGNUP_MESSAGES[role],
            status: savedUser.status,
            ...(savedUser.status === "pending" && { approvalToken: approvalToken(savedUser) }),
            data: publicUser(savedUser)
        });

    } catch (error) {
        removeUploadedFiles(files);
        // Give the invitation code back if the account could not be created
        if (invite) await inviteTable.updateOne({ _id: invite._id }, { usedAt: null, usedByEmail: null }).catch(() => {});
        return serverError(res, error);
    }
};

// ---------- Sign in ----------

const logAdminAttempt = (req, { user, identifier, success, reason }) =>
    loginLogTable.create({
        user: user?._id ?? null,
        identifier,
        role: "admin",
        ip: req.ip,
        userAgent: req.headers["user-agent"],
        success,
        reason
    }).catch((error) => console.error("Could not write login log:", error.message));

const findByEmailOrUsername = (identifier) =>
    userTable.findOne({ $or: [{ email: identifier }, { username: identifier }] });

// One answer for an unknown account, a wrong password and the wrong role, so accounts cannot be discovered
const INVALID_LOGIN = "Invalid email or password";
const INVALID_CODE = "Invalid or expired code";
// Compared against when the account does not exist, so a wrong email takes as long as a wrong password
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString("hex"), BCRYPT_ROUNDS);

// Sign-in screen, OTP mode: email a one-time code to the account's address
export const send_login_otp = async (req, res) => {
    const identifier = (req.body.identifier ?? req.body.email ?? "").trim().toLowerCase();
    if (!identifier) {
        return res.status(400).json({ success: false, message: "Email or username is required" });
    }
    if (req.body.role === "admin") {
        return res.status(400).json({ success: false, message: "Admins must sign in with password + 2FA" });
    }

    try {
        const user = await findByEmailOrUsername(identifier);
        // Same answer whether or not the account exists, so emails cannot be probed
        const sent = { success: true, message: "If that account exists, a 6-digit code has been sent to its email" };

        if (!user || user.role === "admin" || (req.body.role && SIGNUP_ROLES.includes(user.role) && user.role !== req.body.role)) {
            return res.json(sent);
        }

        try {
            await issueOtp(user.email, "login");
        } catch (error) {
            // "wait 60s before a new code" only happens for real accounts: answer the same way
            if (!(error instanceof OtpError)) throw error;
        }
        return res.json(sent);
    } catch (error) {
        return otpFailure(res, error);
    }
};

// Someone waiting for approval cannot sign in yet, so their page gets a token that can only ask "am I approved?"
const approvalToken = (user) => jwt.sign({ id: user._id.toString(), purpose: "approval" }, process.env.JWT_SECRET, { expiresIn: "7d", algorithm: "HS256" });

// POST /api/auth/approval-status  { token } → { approval: "pending" | "active" | "rejected" }
export const approval_status = async (req, res) => {
    let payload;
    try {
        payload = jwt.verify(req.body.token || "", process.env.JWT_SECRET, JWT_OPTIONS);
        if (payload.purpose !== "approval") throw new Error("Wrong token");
    } catch {
        return res.status(400).json({ success: false, message: "Invalid or expired code" });
    }
    try {
        const user = await userTable.findById(payload.id, "status").lean();
        return res.json({ success: true, approval: ["pending", "active"].includes(user?.status) ? user.status : "rejected" });
    } catch (error) {
        return serverError(res, error);
    }
};

// Returns why this account may not sign in yet (per-role rules), or null
const accountBlock = (user) => {
    if (user.status === "suspended") {
        return { status: 403, code: "SUSPENDED", message: "This account has been suspended. Please contact support." };
    }
    if (user.status === "rejected") {
        return { status: 403, code: "REJECTED", message: "Your application was not approved. Please contact the administration." };
    }
    if (user.role === "student" && user.emailVerified === false) {
        return { status: 403, code: "EMAIL_NOT_VERIFIED", message: "Please verify your email address before signing in." };
    }
    if (user.role === "teacher" && user.status === "pending") {
        return { status: 403, code: "PENDING_APPROVAL", message: "Your teacher account is pending admin approval (usually 3–5 business days)." };
    }
    if (user.role === "admin" && user.status !== "active") {
        return { status: 403, code: "NOT_ACTIVE", message: "Your admin account has not been activated by a super admin yet." };
    }
    if (user.role === "admin" && !user.admin?.twoFactorEnabled) {
        return { status: 403, code: "TWO_FACTOR_REQUIRED", message: "Two-factor authentication must be enabled for admin accounts." };
    }
    return null;
};

// Body: { identifier (email or username), password | otp, role, remember }
export const sign_in = async (req, res) => {
    const { password, otp, role, remember } = req.body;
    const identifier = (req.body.identifier ?? req.body.email ?? "").trim().toLowerCase();

    if (!identifier || (!password && !otp)) {
        return res.status(400).json({
            success: false,
            message: "Email/username and password or code are required"
        });
    }

    // Too many wrong passwords for this account name (from any address): wait, whether or not the account exists
    const locked = await lockedMinutes(identifier);
    if (locked) {
        res.setHeader("Retry-After", String(locked * 60));
        return res.status(429).json({ success: false, message: `Too many attempts. Please try again in ${locked} minutes.` });
    }

    try {
        const user = await findByEmailOrUsername(identifier);
        const isAdminAttempt = role === "admin" || user?.role === "admin";
        // Admin attempts are written to the audit log before answering
        const fail = async (status, message, reason, extra = {}) => {
            if (isAdminAttempt) await logAdminAttempt(req, { user, identifier, success: false, reason });
            audit(req, "auth.sign_in", { result: "failure", actor: user, target: user, identifier, details: { reason } });
            return res.status(status).json({ success: false, message, ...extra });
        };
        const wrong = async (reason) => {
            if (await recordLoginFailure(identifier)) {
                // the account name is now locked for a while (from every address)
                audit(req, "auth.locked", { result: "failure", actor: user, target: user, identifier });
                if (user?.role === "admin") securityAlert(`locked:${user._id}`, `admin account ${user.email} was locked after repeated wrong sign-ins (last address ${req.ip})`);
            }
            return fail(401, otp ? INVALID_CODE : INVALID_LOGIN, reason);
        };

        // Older accounts (customer / employee) are not tied to the role toggle
        const roleMismatch = role && SIGNUP_ROLES.includes(user?.role) && user.role !== role;
        if (!user || roleMismatch) {
            // Same work as a real check, so the answer time does not reveal whether the account exists
            if (!otp) await bcrypt.compare(password, DUMMY_HASH);
            return wrong(user ? "wrong_role" : "unknown_user");
        }

        if (otp) {
            // accounts with a second step sign in with their password (the emailed code is that second step)
            if (twoFactorOn(user)) return wrong("otp_mode");
            const otpError = await checkOtp(user.email, "login", otp);
            if (otpError) return wrong("bad_otp");
        } else if (!await bcrypt.compare(password, user.password)) {
            return wrong("bad_password");
        }
        await clearLoginFailures(identifier);

        // Only shown after the right password: the account's own state (pending, suspended…)
        const block = accountBlock(user);
        if (block) return fail(block.status, block.message, block.code.toLowerCase(), { code: block.code, ...(user.status === "pending" && { approvalToken: approvalToken(user) }) });

        if (twoFactorOn(user)) {
            await issueOtp(user.email, "two_factor").catch((error) => {
                // a code was sent less than a minute ago: the admin can use that one
                if (!(error instanceof OtpError)) throw error;
            });
            if (user.role === "admin") await logAdminAttempt(req, { user, identifier, success: true, reason: "password_ok_2fa_sent" });
            audit(req, "auth.two_factor_sent", { result: "info", actor: user, target: user, identifier });
            const twoFactorToken = jwt.sign(
                { id: user._id.toString(), purpose: "2fa", remember: !!remember },
                process.env.JWT_SECRET,
                { expiresIn: "10m", algorithm: "HS256" }
            );
            return res.status(200).json({
                success: true,
                twoFactorRequired: true,
                twoFactorToken,
                message: "Enter the 6-digit code we sent to your email address"
            });
        }

        await startSession(req, res, user, remember);
        return res.status(200).json({
            success: true,
            message: "Sign in successful",
            data: publicUser(user),
        });

    } catch (error) {
        return otpFailure(res, error);
    }
};

const readTwoFactorUser = async (twoFactorToken) => {
    const payload = jwt.verify(twoFactorToken || "", process.env.JWT_SECRET, JWT_OPTIONS);
    if (payload.purpose !== "2fa") throw new Error("Wrong token");
    const user = await userTable.findById(payload.id);
    if (!user || !twoFactorOn(user) || accountBlock(user)) throw new Error("Not allowed");
    return { user, remember: payload.remember };
};

const SESSION_EXPIRED = { success: false, message: "Your sign-in session expired. Please sign in again." };

// Admin sign-in, second step: { twoFactorToken, code }
export const verify_two_factor = async (req, res) => {
    const { twoFactorToken, code } = req.body;
    if (!twoFactorToken || !code) {
        return res.status(400).json({ success: false, message: "Verification code is required" });
    }

    let session;
    try {
        session = await readTwoFactorUser(twoFactorToken);
    } catch {
        return res.status(401).json(SESSION_EXPIRED);
    }

    try {
        const { user, remember } = session;
        const otpError = await checkOtp(user.email, "two_factor", code);
        if (user.role === "admin") await logAdminAttempt(req, { user, identifier: user.email, success: !otpError, reason: otpError ? "bad_2fa_code" : "signed_in" });
        if (otpError) {
            audit(req, "auth.two_factor", { result: "failure", actor: user, target: user, identifier: user.email });
            return res.status(401).json({ success: false, message: otpError });
        }

        await startSession(req, res, user, remember);
        return res.status(200).json({
            success: true,
            message: "Sign in successful",
            data: publicUser(user),
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// Resends the admin 2FA code during sign-in: { twoFactorToken }
export const resend_two_factor = async (req, res) => {
    let session;
    try {
        session = await readTwoFactorUser(req.body.twoFactorToken);
    } catch {
        return res.status(401).json(SESSION_EXPIRED);
    }

    try {
        await issueOtp(session.user.email, "two_factor");
        return res.json({ success: true, message: "A new code has been sent" });
    } catch (error) {
        return otpFailure(res, error);
    }
};

export const sign_out = async (req, res) => {
    // End this device's session on the server (the cookie may already be expired or missing).
    // An expired token is still read, so its session record is closed too.
    try {
        const token = readToken(req);
        const payload = token && jwt.verify(token, process.env.JWT_SECRET, { ...JWT_OPTIONS, ignoreExpiration: true });
        if (payload?.sid) await revokeSessions({ sid: payload.sid, user: payload.id }, "signed_out");
    } catch { /* already signed out */ }
    res
        .clearCookie("access_token", { ...cookieOptions, maxAge: undefined })
        .status(200)
        .json({
            success: true,
            message: "Signed out"
        });
};

// ---------- Devices ----------

// GET /api/auth/sessions — devices signed in to this account
export const list_sessions = async (req, res) => {
    try {
        const sessions = await sessionTable
            .find({ user: req.user.id, revokedAt: null, expiresAt: { $gt: new Date() } })
            .sort({ lastSeenAt: -1 });
        return res.json({
            success: true,
            limit: maxDevices(),
            data: sessions.map((s) => ({
                id: s.sid,
                device: s.device,
                ip: s.ip,
                signedInAt: s.createdAt,
                lastSeenAt: s.lastSeenAt,
                current: s.sid === req.sessionId
            }))
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/auth/sessions/:id — sign out one device
export const remove_session = async (req, res) => {
    if (req.params.id === req.sessionId) {
        return res.status(400).json({ success: false, message: "Use Sign out to sign out of this device" });
    }
    try {
        const result = await revokeSessions({ user: req.user.id, sid: req.params.id }, "removed");
        if (!result.modifiedCount) return res.status(404).json({ success: false, message: "Device not found" });
        audit(req, "session.revoked", { target: req.user.id, details: { scope: "one" } });
        return res.json({ success: true, message: "Device signed out" });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/auth/sessions — sign out every other device
export const remove_other_sessions = async (req, res) => {
    try {
        const result = await revokeSessions({ user: req.user.id, sid: { $ne: req.sessionId } }, "removed");
        audit(req, "session.revoked", { target: req.user.id, details: { scope: "others", count: result.modifiedCount } });
        return res.json({ success: true, message: result.modifiedCount ? `Signed out ${result.modifiedCount} other device${result.modifiedCount === 1 ? "" : "s"}` : "No other devices were signed in" });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- Own account ----------

// GET /api/auth/me — fresh copy of the signed-in user (the client refreshes its saved copy with this)
export const me = async (req, res) => {
    try {
        const user = await userTable.findById(req.user.id);
        if (!user || ["suspended", "rejected"].includes(user.status)) {
            return res
                .clearCookie("access_token", { ...cookieOptions, maxAge: undefined })
                .status(401)
                .json({ success: false, message: user ? "This account is no longer active" : "Account not found" });
        }
        return res.json({ success: true, data: publicUser(user) });
    } catch (error) {
        return serverError(res, error);
    }
};

const PROFILE_PHONE_RE = /^\+?[0-9\s-]{7,20}$/;
const PROFILE_URL_RE = /^https?:\/\/\S+\.\S+$/;

// Fields people may change themselves. Email, role, IDs and documents are managed by the academy.
const PROFILE_FIELDS = ["fullName", "phone", "altPhone", "address", "city", "country"];
const TEACHER_FIELDS = ["bio", "specialization", "officeNumber", "linkedIn", "website"];
// The longest text each field may hold
const MAX_LENGTH = { fullName: 100, phone: 20, altPhone: 20, address: 200, city: 80, country: 80, bio: 2000, specialization: 120, officeNumber: 40, linkedIn: 300, website: 300 };
const fieldText = (field, value) => text(value)?.slice(0, MAX_LENGTH[field]);

// PATCH /api/auth/update_account/:id
export const update_account = async (req, res) => {
    const body = req.body;
    try {
        const user = await userTable.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        for (const field of PROFILE_FIELDS) {
            if (body[field] !== undefined) user[field] = fieldText(field, body[field]);
        }
        if (body.fullName !== undefined) {
            if (!user.fullName || user.fullName.length < 3) {
                return res.status(400).json({ success: false, message: "Full name must be at least 3 characters" });
            }
            const [firstName, ...otherNames] = user.fullName.split(/\s+/);
            user.firstName = firstName;
            user.lastName = otherNames.join(" ");
        }
        for (const field of ["phone", "altPhone"]) {
            if (user[field] && !PROFILE_PHONE_RE.test(user[field])) {
                return res.status(400).json({ success: false, message: "Please enter a valid phone number" });
            }
        }

        if (user.role === "teacher" && body.teacher) {
            for (const field of TEACHER_FIELDS) {
                if (body.teacher[field] !== undefined) user.teacher[field] = fieldText(field, body.teacher[field]);
            }
            if (body.teacher.courses !== undefined) user.teacher.courses = list(body.teacher.courses)?.slice(0, 30).map((c) => c.slice(0, 80));
            if (body.teacher.languages !== undefined) user.teacher.languages = list(body.teacher.languages)?.slice(0, 20).map((l) => l.slice(0, 40));

            if ((user.teacher.bio || "").length < 30) {
                return res.status(400).json({ success: false, message: "Professional bio must be at least 30 characters" });
            }
            if (!user.teacher.courses?.length) {
                return res.status(400).json({ success: false, message: "Add at least one course you can teach" });
            }
            for (const field of ["linkedIn", "website"]) {
                if (user.teacher[field] && !PROFILE_URL_RE.test(user.teacher[field])) {
                    return res.status(400).json({ success: false, message: "Links must be full URLs starting with https://" });
                }
            }
        }

        await user.save();
        return res.json({
            success: true,
            message: "Profile updated",
            data: publicUser(user)
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/auth/password  { currentPassword, newPassword }
export const change_password = async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    try {
        const user = await userTable.findById(req.user.id);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });

        if (!currentPassword || !await bcrypt.compare(currentPassword, user.password)) {
            audit(req, "auth.password_change", { result: "failure", actor: user, target: user, details: { reason: "wrong_current_password" } });
            return res.status(400).json({ success: false, message: "Your current password is incorrect" });
        }

        const problem = passwordProblem(newPassword, user.role);
        if (problem) return res.status(400).json({ success: false, message: problem });
        if (await bcrypt.compare(newPassword, user.password)) {
            return res.status(400).json({ success: false, message: "New password must be different from the current one" });
        }

        user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
        await user.save();
        await Promise.all([
            revokeSessions({ user: user._id, sid: { $ne: req.sessionId } }, "password_changed"),
            passwordResetTable.deleteMany({ user: user._id })
        ]);
        sendPasswordChangedNotice(user, req);
        audit(req, "auth.password_change", { actor: user, target: user });
        return res.json({ success: true, message: "Password changed. Your other devices were signed out." });
    } catch (error) {
        return serverError(res, error);
    }
};

const removeAvatarFile = (avatar) => {
    if (avatar?.startsWith("/uploads/avatars/")) {
        fs.promises.unlink(path.join(AVATAR_DIR, path.basename(avatar))).catch(() => {});
    }
};

// POST /api/auth/avatar  (multipart, field "profilePhoto")
export const update_avatar = async (req, res) => {
    // only the photo is used: any other file sent with it is removed
    const { profilePhoto, ...unused } = req.files || {};
    removeUploadedFiles(unused);
    req.files = profilePhoto ? { profilePhoto } : {};
    const photo = profilePhoto?.[0];
    if (!photo) {
        removeUploadedFiles(req.files);
        return res.status(400).json({ success: false, message: "Choose a JPG, PNG or WEBP image (max 3MB)" });
    }
    try {
        const user = await userTable.findById(req.user.id);
        if (!user) {
            removeUploadedFiles(req.files);
            return res.status(404).json({ success: false, message: "User not found" });
        }
        const previous = user.avatar;
        user.avatar = `/uploads/avatars/${photo.filename}`;
        await user.save();
        removeAvatarFile(previous);
        return res.json({ success: true, message: "Profile photo updated", data: publicUser(user) });
    } catch (error) {
        removeUploadedFiles(req.files);
        return serverError(res, error);
    }
};

// Deleting an account removes the person: their personal details, photo, documents, sign-in, devices, notifications
// and private learning data. Money already received (paid plans, course purchases, course fees, salaries) stays in
// the academy's books, and records other people rely on (attendance, grades, forum answers) stay too: they now show
// "Deleted user". Open online course places are given up and a teacher leaves their courses.
export const eraseAccount = async (user) => {
    const id = user._id;
    const documents = [user.student?.idDocument, ...Object.values(user.teacher?.documents?.toObject?.() || {}).flat()];
    await Promise.all([
        progressTable.deleteMany({ user: id }),
        videoViewTable.deleteMany({ user: id }),
        certificateTable.deleteMany({ user: id }),
        sessionTable.deleteMany({ user: id }),
        notificationTable.deleteMany({ user: id }),
        pushSubscriptionTable.deleteMany({ user: id }),
        passwordResetTable.deleteMany({ user: id }),
        otpTable.deleteMany({ email: user.email }),
        // unpaid requests go; paid and refunded ones stay for the books
        subscriptionTable.deleteMany({ user: id, status: { $nin: ["active", "refunded"] } }),
        coursePurchaseTable.deleteMany({ user: id, status: { $nin: ["active", "refunded"] } }),
        applicationTable.updateMany({ student: id, status: { $in: ["pending", "approved"] } }, { $set: { status: "withdrawn" } }),
        onlineCourseTable.updateMany({ teachers: id }, { $pull: { teachers: id } })
    ]);
    // the anonymous record: the same id (so the books and class records still point to it), no personal data
    await userTable.collection.replaceOne({ _id: id }, {
        role: user.role,
        status: "deleted",
        fullName: "Deleted user",
        firstName: "Deleted",
        lastName: "user",
        email: `deleted-${id}@deleted.invalid`,
        password: await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 4),
        ...(user.student?.studentId && { student: { studentId: user.student.studentId } }),
        ...(user.teacher && { teacher: { ...(user.teacher.employeeId && { employeeId: user.teacher.employeeId }), ...(user.teacher.program && { program: user.teacher.program }) } }),
        createdAt: user.createdAt,
        deletedAt: new Date(),
        updatedAt: new Date()
    });
    removeAvatarFile(user.avatar);
    for (const doc of documents.filter((d) => d?.filename)) fs.promises.unlink(path.join(DOCUMENT_DIR, path.basename(doc.filename))).catch(() => {});
};

// DELETE /api/auth/delete_account/:id  { password }
export const delete_account = async (req, res) => {
    try {
        const user = await userTable.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        if (!req.body.password || !await bcrypt.compare(req.body.password, user.password)) {
            return res.status(400).json({ success: false, message: "Password is incorrect" });
        }
        if (user.role === "admin" && user.admin?.accessLevel === "super_admin") {
            const others = await userTable.countDocuments({ _id: { $ne: user._id }, role: "admin", status: "active", "admin.accessLevel": "super_admin" });
            if (!others) {
                return res.status(400).json({ success: false, message: "You are the only super admin. Promote another super admin before deleting this account." });
            }
        }

        await eraseAccount(user);

        return res
            .clearCookie("access_token", { ...cookieOptions, maxAge: undefined })
            .status(200)
            .json({
                success: true,
                message: "Account deleted successfully"
            });

    } catch (error) {
        return serverError(res, error);
    }
};


// ---------- Forgot password: emailed one-time reset link ----------
//   POST /forgot-password        { email }            → always the same answer; emails a link if the account exists
//   POST /reset-password/check   { token }            → is the link still valid? (the page checks before showing the form)
//   POST /reset-password         { token, password }  → sets the new password, signs out every device

export const RESET_LINK_MINUTES = 30;
// One new link per account per minute at most (on top of the request limits in auth.router.js)
const RESET_COOLDOWN_MS = 60 * 1000;
const RESET_SENT = { success: true, message: "If an account uses this email, we have sent a link to reset your password. Check your inbox and spam folder." };
const RESET_INVALID = { success: false, code: "RESET_LINK_INVALID", message: "This reset link is invalid or has expired. Please request a new one." };
const PRODUCTION = process.env.NODE_ENV === "production";

const hashToken = (token) => crypto.createHash("sha256").update(String(token)).digest("hex");
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// The site address put in emailed links. Production: always APP_URL, never a request header (a forged Host or
// Origin header must not be able to send people to another site). Development: the local site in use.
const siteUrl = (req) => {
    const origin = req.headers.origin;
    if (!PRODUCTION && origin && LOCAL_ORIGIN.test(origin)) return origin;
    return (process.env.APP_URL || "http://localhost:5173").replace(/\/$/, "");
};

const createResetLink = async (req, user) => {
    // at most one link per account per minute (atomic, so two requests at once cannot both send one)
    if (!await firstInWindow(`reset-link|${user._id}`, RESET_COOLDOWN_MS)) return;

    const token = crypto.randomBytes(32).toString("base64url");
    // Only the newest link works
    await passwordResetTable.deleteMany({ user: user._id });
    await passwordResetTable.create({
        user: user._id,
        tokenHash: hashToken(token),
        ip: req.ip,
        expiresAt: new Date(Date.now() + RESET_LINK_MINUTES * 60 * 1000)
    });
    const link = `${siteUrl(req)}/reset-password?token=${token}`;

    if (!emailConfigured()) {
        // Development without an email account: show the link in the server console so the flow can be tested.
        // Never in production (check-env refuses to start production without email settings).
        if (!PRODUCTION) console.warn(`[dev] Email is not set up; password reset link for ${user.email}: ${link}`);
        return;
    }
    await transporter.sendMail({
        from: process.env.EMAIL,
        to: user.email,
        subject: "Reset your Samaale Academy password",
        text: [
            `Hello ${user.firstName || ""},`.trim(),
            "",
            "We received a request to reset the password of your Samaale Academy account.",
            "Open this link to choose a new password:",
            "",
            link,
            "",
            `The link works once and expires in ${RESET_LINK_MINUTES} minutes.`,
            "",
            "If you did not ask for this, ignore this email: your password stays the same.",
            "",
            "Thank you,",
            "Samaale Academy"
        ].join("\n")
    });
};

// "Your password was changed", so the owner notices if it was not them
const sendPasswordChangedNotice = (user, req) => {
    if (!emailConfigured()) return;
    transporter.sendMail({
        from: process.env.EMAIL,
        to: user.email,
        subject: "Your Samaale Academy password was changed",
        text: [
            `Hello ${user.firstName || ""},`.trim(),
            "",
            `The password of your Samaale Academy account was changed on ${new Date().toUTCString()}.`,
            `Device: ${describeDevice(req.headers["user-agent"])}`,
            "",
            "For your safety, the account was signed out on your other devices.",
            "",
            "If you did not do this, reset your password now with \"Forgot password?\" on the sign-in page, and contact us.",
            "",
            "Samaale Academy"
        ].join("\n")
    }).catch((error) => console.error("Could not send password-changed notice:", error.message));
};

const EMAIL_SHAPE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

// POST /api/auth/forgot-password  { email }
export const forgot_password = async (req, res) => {
    const email = req.body.email?.trim().toLowerCase() || "";
    if (!EMAIL_SHAPE.test(email)) {
        return res.status(400).json({ success: false, message: "Please enter a valid email address" });
    }

    // Answer at once, the same way whether or not the email is registered. The work happens afterwards, so the
    // answer time cannot reveal whether an account exists either.
    res.json(RESET_SENT);
    try {
        const user = await userTable.findOne({ email }, "email firstName role fullName");
        // logged either way, so repeated requests for many addresses show up in the security log
        audit(req, "auth.reset_requested", { result: user ? "info" : "failure", actor: user, target: user, identifier: email });
        if (user) await createResetLink(req, user);
    } catch (error) {
        console.error("Could not send password reset link:", error.message);
    }
};

// The reset request behind a link, with its account, or null
const findReset = async (token) => {
    if (typeof token !== "string" || token.length < 40 || token.length > 100) return null;
    const reset = await passwordResetTable.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
    if (!reset) return null;
    const user = await userTable.findById(reset.user);
    return user ? { reset, user } : null;
};

// POST /api/auth/reset-password/check  { token }
export const check_reset_token = async (req, res) => {
    try {
        const found = await findReset(req.body.token);
        if (!found) return res.status(400).json(RESET_INVALID);
        return res.json({ success: true, passwordMin: PASSWORD_MIN[found.user.role] || 8 });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/auth/reset-password  { token, password, confirmPassword? }
export const reset_password = async (req, res) => {
    const { token, password, confirmPassword } = req.body;
    if (!token || !password) {
        return res.status(400).json({ success: false, message: "Enter and confirm your new password" });
    }
    if (confirmPassword && confirmPassword !== password) {
        return res.status(400).json({ success: false, message: "Passwords do not match" });
    }

    try {
        const found = await findReset(token);
        if (!found) return res.status(400).json(RESET_INVALID);
        const { reset, user } = found;

        // A weak password does not use up the link: the person can try again
        const problem = passwordProblem(password, user.role);
        if (problem) return res.status(400).json({ success: false, message: problem });
        if (await bcrypt.compare(password, user.password)) {
            return res.status(400).json({ success: false, message: "New password must be different from the current one" });
        }

        // Use the link up atomically, so two requests with the same link cannot both succeed
        const claimed = await passwordResetTable.findOneAndDelete({ _id: reset._id, expiresAt: { $gt: new Date() } });
        if (!claimed) return res.status(400).json(RESET_INVALID);

        user.password = await bcrypt.hash(password, BCRYPT_ROUNDS);
        await user.save();
        await Promise.all([
            // every device signs in again with the new password
            revokeSessions({ user: user._id }, "password_changed"),
            passwordResetTable.deleteMany({ user: user._id }),
            // codes emailed before the reset stop working too
            otpTable.deleteMany({ email: user.email })
        ]);
        await clearLoginFailures(user.email);
        if (user.username) await clearLoginFailures(user.username);
        sendPasswordChangedNotice(user, req);
        audit(req, "auth.password_reset", { actor: user, target: user });

        return res
            .clearCookie("access_token", { ...cookieOptions, maxAge: undefined })
            .json({ success: true, message: "Your password has been reset. You can now sign in with your new password." });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- Confirm it is you (before risky actions) ----------

// POST /api/auth/confirm-password  { password } — the password again on this device, so the next REAUTH_MINUTES
// of risky actions (roles, suspensions, exports, deletions, security settings) can go ahead
export const confirm_password = async (req, res) => {
    try {
        const user = await userTable.findById(req.user.id);
        if (!user || accountBlock(user)) return res.status(403).json({ success: false, message: "This account is no longer active" });
        const ok = typeof req.body.password === "string" && await bcrypt.compare(req.body.password, user.password);
        if (!ok) {
            audit(req, "auth.reauth", { result: "failure", actor: user, target: user });
            if (await recordLoginFailure(user.email)) {
                // too many wrong passwords even while signed in: lock the account name and end this device's session
                audit(req, "auth.locked", { result: "failure", actor: user, target: user, identifier: user.email });
                await revokeSessions({ sid: req.sessionId, user: user._id }, "removed");
                if (user.role === "admin") securityAlert(`locked:${user._id}`, `admin account ${user.email} was locked after repeated wrong password confirmations (address ${req.ip})`);
            }
            return res.status(400).json({ success: false, message: "That password is not correct" });
        }
        await sessionTable.updateOne({ sid: req.sessionId, user: user._id }, { reauthAt: new Date() });
        audit(req, "auth.reauth", { actor: user, target: user });
        return res.json({ success: true, message: "Confirmed" });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/auth/two-factor  { enabled, password } — students and teachers switch the emailed sign-in code on or off
// (admins always have it). Needs the password; the owner is told by email.
export const set_two_factor = async (req, res) => {
    const enabled = req.body.enabled === true;
    try {
        const user = await userTable.findById(req.user.id);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        if (user.role === "admin") return res.status(400).json({ success: false, message: "Admins always sign in with a code; it cannot be turned off" });
        if (typeof req.body.password !== "string" || !await bcrypt.compare(req.body.password, user.password)) {
            audit(req, "auth.two_factor_change", { result: "failure", actor: user, target: user });
            return res.status(400).json({ success: false, message: "That password is not correct" });
        }
        user.security = { ...(user.security?.toObject?.() || user.security || {}), twoFactor: enabled };
        await user.save();
        audit(req, "auth.two_factor_change", { actor: user, target: user, details: { enabled } });
        if (emailConfigured()) {
            transporter.sendMail({
                from: process.env.EMAIL, to: user.email,
                subject: enabled ? "2-step sign-in is on for your Samaale Academy account" : "2-step sign-in was turned off for your Samaale Academy account",
                text: [`Hello ${user.firstName || ""},`.trim(), "",
                    enabled ? "From now on, signing in also needs a 6-digit code we email to you." : "Signing in no longer needs an emailed code.",
                    `Device: ${describeDevice(req.headers["user-agent"])} · ${new Date().toUTCString()}`, "",
                    "If you did not do this, change your password now and contact us.", "", "Samaale Academy"].join("\n")
            }).catch((error) => console.error("Could not send 2FA notice:", error.message));
        }
        return res.json({ success: true, message: enabled ? "2-step sign-in is on" : "2-step sign-in is off", data: publicUser(user) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/auth/public-profile  { visible: boolean } — teachers (and admins) choose whether their photo and details
// are shown on the public website: the instructors page, the home page and the course pages
export const set_public_profile = async (req, res) => {
    if (typeof req.body.visible !== "boolean") return res.status(400).json({ success: false, message: "Choose show or hide" });
    try {
        const user = await userTable.findById(req.user.id);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        if (!["teacher", "admin"].includes(user.role)) return res.status(400).json({ success: false, message: "Only teachers have a public profile" });
        user.privacy = { ...(user.privacy?.toObject?.() || user.privacy || {}), publicProfile: req.body.visible };
        await user.save();
        audit(req, "account.public_profile", { actor: user, target: user, details: { visible: req.body.visible } });
        return res.json({
            success: true,
            message: req.body.visible ? "Your profile is shown on the public website" : "Your photo and details are now hidden from the public website",
            data: publicUser(user)
        });
    } catch (error) {
        return serverError(res, error);
    }
};
