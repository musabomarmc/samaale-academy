import crypto from "crypto";
import otpTable from "../models/otp.model.js";
import transporter, { emailConfigured } from "../config/email.js";
import userTable from "../models/auth.model.js";
import { requestLanguage } from "./i18n.js";

export const OTP_COOLDOWN_SECONDS = 60;
const OTP_TTL = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

const SUBJECTS = {
    signup: "Verify your email address",
    login: "Your sign-in code",
    two_factor: "Your admin verification code",
    reset: "Password reset verification code"
};

const hash = (code) => crypto.createHash("sha256").update(String(code)).digest("hex");

export class OtpError extends Error {
    constructor(status, message, retryAfter) {
        super(message);
        this.status = status;
        this.retryAfter = retryAfter;
    }
}

// Creates a new 6-digit code (at most one per email/purpose every 60s) and emails it
export const issueOtp = async (email, purpose) => {
    email = email.toLowerCase();
    const existing = await otpTable.findOne({ email, purpose });
    if (existing) {
        const waited = (Date.now() - existing.lastSentAt.getTime()) / 1000;
        if (waited < OTP_COOLDOWN_SECONDS) {
            const retryAfter = Math.ceil(OTP_COOLDOWN_SECONDS - waited);
            throw new OtpError(429, `Please wait ${retryAfter}s before requesting a new code`, retryAfter);
        }
    }

    // The code is emailed in the language of the page the person is using
    const lang = requestLanguage();
    if (lang) await userTable.updateOne({ email }, { language: lang });

    const code = crypto.randomInt(100000, 1000000).toString();
    const now = new Date();

    await otpTable.findOneAndUpdate(
        { email, purpose },
        { codeHash: hash(code), attempts: 0, lastSentAt: now, expiresAt: new Date(now.getTime() + OTP_TTL) },
        { upsert: true }
    );

    if (!emailConfigured()) {
        // Development without an email account: show the code in the server console so sign-up and sign-in can
        // be tested. In production the server does not start without email settings (config/env.js).
        if (process.env.NODE_ENV !== "production") {
            console.warn(`[dev] Email is not set up; ${purpose} code for ${email}: ${code}`);
            return;
        }
        throw new Error("Email is not configured");
    }

    await transporter.sendMail({
        from: process.env.EMAIL,
        to: email,
        subject: SUBJECTS[purpose],
        text: [
            "Hello,",
            "",
            `Your verification code is: ${code}`,
            "",
            "This code will expire in 10 minutes. Never share it with anyone.",
            "",
            "If you did not request this code, you can safely ignore this email.",
            "",
            "Thank you,",
            "Samaale Academy"
        ].join("\n")
    });
};

// Returns null when the code is valid, otherwise an error message.
// consume: false lets a sign-up form check the code before the final submit.
export const checkOtp = async (email, purpose, code, { consume = true } = {}) => {
    const otp = await otpTable.findOne({ email: email.toLowerCase(), purpose });

    if (!otp || otp.expiresAt < new Date()) return "Invalid or expired code";
    if (otp.attempts >= MAX_ATTEMPTS) return "Too many wrong attempts. Please request a new code";

    const matches = crypto.timingSafeEqual(Buffer.from(otp.codeHash), Buffer.from(hash(code)));
    if (!matches) {
        otp.attempts += 1;
        await otp.save();
        return "Invalid or expired code";
    }

    if (consume) await otp.deleteOne();
    return null;
};
