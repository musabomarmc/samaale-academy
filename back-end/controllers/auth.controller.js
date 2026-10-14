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
import { createSession, revokeSessions, maxDevices } from "../utils/sessions.js";
import { removeUploadedFiles, AVATAR_DIR, DOCUMENT_DIR } from "../config/upload.js";
import { issueOtp, checkOtp, OtpError, OTP_COOLDOWN_SECONDS } from "../utils/otp.js";
import { VALIDATORS, checkEmail, PASSWORD_MIN } from "../utils/signupValidation.js";
import { signedInAccount } from "../middleware/auth.middleware.js";
import transporter from "../config/email.js";
import {
    TEACHING_LANGUAGES, TEACHING_SUBJECTS, ADMIN_OFFICES, ACCESS_LEVELS, SECURITY_QUESTIONS, emailDomainFor
} from "../config/academics.js";
import { serverError } from "../utils/http.js";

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
    const sid = await createSession(req, user, remember ? REMEMBER_AGE : 24 * 60 * 60 * 1000);
    if (req.lang && user.language !== req.lang) await userTable.updateOne({ _id: user._id }, { language: req.lang });
    const token = jwt.sign({ id: user._id.toString(), sid }, process.env.JWT_SECRET, { expiresIn: remember ? "30d" : "1d" });
    res.cookie("access_token", token, { ...cookieOptions, maxAge: remember ? REMEMBER_AGE : undefined });
    return token;
};

// Remove secrets before sending a user to the client
export const publicUser = (user) => {
    const { password, resetCode, resetCodeExpires, ...rest } = user.toObject();
    if (rest.admin) delete rest.admin.securityAnswer;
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
        securityAnswer: await bcrypt.hash(data.securityAnswer.trim().toLowerCase(), 10),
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
            password: await bcrypt.hash(data.password, 10),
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

const INVALID_LOGIN = "Incorrect email/username or password";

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

        await issueOtp(user.email, "login");
        return res.json(sent);
    } catch (error) {
        return otpFailure(res, error);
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

    try {
        const user = await findByEmailOrUsername(identifier);
        const isAdminAttempt = role === "admin" || user?.role === "admin";
        // Admin attempts are written to the audit log before answering
        const fail = async (status, message, reason, extra = {}) => {
            if (isAdminAttempt) await logAdminAttempt(req, { user, identifier, success: false, reason });
            return res.status(status).json({ success: false, message, ...extra });
        };

        // Older accounts (customer / employee) are not tied to the role toggle
        const roleMismatch = role && SIGNUP_ROLES.includes(user?.role) && user.role !== role;
        if (!user || roleMismatch) return fail(401, INVALID_LOGIN, user ? "wrong_role" : "unknown_user");

        if (otp) {
            if (user.role === "admin") return fail(400, "Admins must sign in with password + 2FA", "otp_mode");
            const otpError = await checkOtp(user.email, "login", otp);
            if (otpError) return fail(401, otpError, "bad_otp");
        } else if (!await bcrypt.compare(password, user.password)) {
            return fail(401, INVALID_LOGIN, "bad_password");
        }

        const block = accountBlock(user);
        if (block) return fail(block.status, block.message, block.code.toLowerCase(), { code: block.code });

        if (user.role === "admin") {
            await issueOtp(user.email, "two_factor");
            await logAdminAttempt(req, { user, identifier, success: true, reason: "password_ok_2fa_sent" });
            const twoFactorToken = jwt.sign(
                { id: user._id.toString(), purpose: "2fa", remember: !!remember },
                process.env.JWT_SECRET,
                { expiresIn: "10m" }
            );
            return res.status(200).json({
                success: true,
                twoFactorRequired: true,
                twoFactorToken,
                message: "Enter the 6-digit code we sent to your email address"
            });
        }

        const token = await startSession(req, res, user, remember);
        return res.status(200).json({
            success: true,
            message: "Sign in successful",
            data: publicUser(user),
            token
        });

    } catch (error) {
        return otpFailure(res, error);
    }
};

const readTwoFactorUser = async (twoFactorToken) => {
    const payload = jwt.verify(twoFactorToken || "", process.env.JWT_SECRET);
    if (payload.purpose !== "2fa") throw new Error("Wrong token");
    const user = await userTable.findById(payload.id);
    if (!user || user.role !== "admin" || accountBlock(user)) throw new Error("Not allowed");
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
        await logAdminAttempt(req, { user, identifier: user.email, success: !otpError, reason: otpError ? "bad_2fa_code" : "signed_in" });
        if (otpError) return res.status(401).json({ success: false, message: otpError });

        const token = await startSession(req, res, user, remember);
        return res.status(200).json({
            success: true,
            message: "Sign in successful",
            data: publicUser(user),
            token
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
    // End this device's session (the cookie may already be expired or missing)
    try {
        const token = req.headers.cookie?.split(";").map((c) => c.trim().split("=")).find(([k]) => k === "access_token")?.[1];
        const payload = token && jwt.verify(decodeURIComponent(token), process.env.JWT_SECRET);
        if (payload?.sid) await revokeSessions({ sid: payload.sid }, "signed_out");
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
        return res.json({ success: true, message: "Device signed out" });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/auth/sessions — sign out every other device
export const remove_other_sessions = async (req, res) => {
    try {
        const result = await revokeSessions({ user: req.user.id, sid: { $ne: req.sessionId } }, "removed");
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

// PATCH /api/auth/update_account/:id
export const update_account = async (req, res) => {
    const body = req.body;
    try {
        const user = await userTable.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        for (const field of PROFILE_FIELDS) {
            if (body[field] !== undefined) user[field] = text(body[field]);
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
                if (body.teacher[field] !== undefined) user.teacher[field] = text(body.teacher[field]);
            }
            if (body.teacher.courses !== undefined) user.teacher.courses = list(body.teacher.courses);
            if (body.teacher.languages !== undefined) user.teacher.languages = list(body.teacher.languages);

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
            return res.status(400).json({ success: false, message: "Your current password is incorrect" });
        }

        const min = PASSWORD_MIN[user.role] || 8;
        if (!newPassword || newPassword.length < min) {
            return res.status(400).json({ success: false, message: `New password must be at least ${min} characters` });
        }
        if (user.role === "student" && !(/[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword))) {
            return res.status(400).json({ success: false, message: "New password must include an uppercase letter and a number" });
        }
        if (await bcrypt.compare(newPassword, user.password)) {
            return res.status(400).json({ success: false, message: "New password must be different from the current one" });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();
        await revokeSessions({ user: user._id, sid: { $ne: req.sessionId } }, "password_changed");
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
    const photo = req.files?.profilePhoto?.[0];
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

        await Promise.all([
            user.deleteOne(),
            progressTable.deleteMany({ user: user._id }),
            subscriptionTable.deleteMany({ user: user._id }),
            coursePurchaseTable.deleteMany({ user: user._id }),
            videoViewTable.deleteMany({ user: user._id }),
            certificateTable.deleteMany({ user: user._id }),
            sessionTable.deleteMany({ user: user._id })
        ]);
        removeAvatarFile(user.avatar);
        const docs = [user.student?.idDocument, ...Object.values(user.teacher?.documents?.toObject?.() || {}).flat()].filter((d) => d?.filename);
        for (const doc of docs) fs.promises.unlink(path.join(DOCUMENT_DIR, path.basename(doc.filename))).catch(() => {});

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

// ---------- Password reset (uses the same hashed, rate-limited codes as sign-up) ----------

const RESET_SENT = { success: true, message: "If an account uses this email, a verification code has been sent." };

// POST /api/auth/forgot-password  { email }
export const forgot_password = async (req, res) => {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) {
        return res.status(400).json({ success: false, message: "Email is required." });
    }

    try {
        const user = await userTable.findOne({ email }, "_id");
        // Same reply whether or not the email is registered, so accounts cannot be discovered
        if (user) await issueOtp(email, "reset");
        return res.json(RESET_SENT);
    } catch (error) {
        return otpFailure(res, error);
    }
};

// POST /api/auth/verify-code  { email, code } — checks the code without using it up
export const verify_code = async (req, res) => {
    const { email, code } = req.body;
    if (!email || !code) {
        return res.status(400).json({ success: false, message: "Email and code are required." });
    }

    try {
        const error = await checkOtp(email.trim(), "reset", code, { consume: false });
        if (error) return res.status(400).json({ success: false, message: error });
        return res.json({ success: true, message: "Code verified." });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/auth/reset-password  { email, code, password }
export const reset_password = async (req, res) => {
    const { code, password } = req.body;
    const email = req.body.email?.trim().toLowerCase();
    if (!email || !code || !password) {
        return res.status(400).json({ success: false, message: "Email, code and new password are required." });
    }

    try {
        const user = await userTable.findOne({ email });
        if (!user) return res.status(400).json({ success: false, message: "Invalid or expired code" });

        const min = PASSWORD_MIN[user.role] || 8;
        if (password.length < min) {
            return res.status(400).json({ success: false, message: `Password must be at least ${min} characters` });
        }
        if (user.role === "student" && !(/[A-Z]/.test(password) && /[0-9]/.test(password))) {
            return res.status(400).json({ success: false, message: "Password must include an uppercase letter and a number" });
        }

        const error = await checkOtp(email, "reset", code);
        if (error) return res.status(400).json({ success: false, message: error });

        user.password = await bcrypt.hash(password, 10);
        await user.save();
        await revokeSessions({ user: user._id }, "password_changed");
        return res.json({ success: true, message: "Password updated successfully." });
    } catch (error) {
        return serverError(res, error);
    }
};
