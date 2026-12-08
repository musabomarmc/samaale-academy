import { Router } from 'express';

import {
    sign_up, sign_in, sign_out, update_account, delete_account, forgot_password, check_reset_token, reset_password,
    auth_config, send_signup_otp, verify_signup_otp, verify_invite, send_login_otp, verify_two_factor, resend_two_factor,
    me, change_password, update_avatar, list_sessions, remove_session, remove_other_sessions, confirm_password, set_two_factor, set_public_profile, approval_status
} from "../controllers/auth.controller.js"
import { verifyToken, isAccountOwner } from "../middleware/auth.middleware.js";
import { signupUpload } from "../config/upload.js";
import { rateLimit, byAddress, textFields } from "../middleware/security.js";
import { audited } from "../utils/audit.js";
import { changesQueue } from "../utils/liveUpdates.js";
const router = Router();

// Express 5 leaves req.body undefined when no JSON body is sent
router.use((req, res, next) => {
    req.body ??= {};
    next();
});
router.use(textFields("email", "identifier", "username", "role", "code", "otp", "password", "confirmPassword", "currentPassword", "newPassword", "twoFactorToken", "inviteCode", "token"));

// Limits on repeated attempts (password guessing, sending many codes, guessing invitation codes)
// Codes by email: 5 per address + email, and at most 60 an hour from one address in all, so nobody can use the site to
// flood many inboxes (generous: students on one mobile network often share an address)
const sendCode = [
    rateLimit("send-code", { max: 5, windowMinutes: 15 }),
    rateLimit("send-code-address", { max: 60, windowMinutes: 60, key: byAddress })
];
const checkCode = rateLimit("check-code", { max: 15, windowMinutes: 15 });
const signInLimits = [
    rateLimit("sign-in", { max: 10, windowMinutes: 15 }),
    rateLimit("sign-in-address", { max: 100, windowMinutes: 15, key: byAddress })
];

router.get("/config", auth_config)

// Sign up (multipart: JSON "data" field + files)
router.post("/sign_up", changesQueue, rateLimit("sign-up", { max: 30, windowMinutes: 60, key: byAddress }), signupUpload, sign_up)
router.post("/signup-otp", sendCode, send_signup_otp)
router.post("/signup-otp/verify", checkCode, verify_signup_otp)
router.post("/admin-invite/verify", rateLimit("invite", { max: 10, windowMinutes: 15, key: byAddress }), verify_invite)

// Sign in
router.post("/sign_in", signInLimits, sign_in)
router.post("/login-otp", sendCode, send_login_otp)
router.post("/two-factor/verify", checkCode, verify_two_factor)
router.post("/two-factor/resend", sendCode, resend_two_factor)
// A request waiting for an admin: the page that shows "Request received" asks with the token it was given
router.post("/approval-status", approval_status)
router.post("/sign_out", sign_out)

// Own account
router.get("/me", verifyToken, me)
router.get("/sessions", verifyToken, list_sessions)
router.delete("/sessions", verifyToken, remove_other_sessions)
router.delete("/sessions/:id", verifyToken, remove_session)
router.patch("/update_account/:id", verifyToken, isAccountOwner, update_account)
router.patch("/password", verifyToken, rateLimit("change-password", { max: 10, windowMinutes: 15, key: byAddress }), change_password)
// "Confirm it's you" before a risky action, and the optional emailed sign-in code (both check the password)
router.post("/confirm-password", verifyToken, rateLimit("confirm-password", { max: 10, windowMinutes: 15, key: byAddress }), confirm_password)
router.patch("/two-factor", verifyToken, rateLimit("two-factor-change", { max: 10, windowMinutes: 15, key: byAddress }), set_two_factor)
router.patch("/public-profile", verifyToken, rateLimit("public-profile", { max: 20, windowMinutes: 15, key: byAddress }), set_public_profile)
router.post("/avatar", verifyToken, signupUpload, update_avatar)
router.delete("/delete_account/:id", verifyToken, isAccountOwner, rateLimit("delete-account", { max: 10, windowMinutes: 15, key: byAddress }), audited("auth.account_delete"), delete_account)

// Forgot password: an emailed one-time link (see the controller). Limited per address + email, and per address.
router.post("/forgot-password", [
    rateLimit("forgot-password", { max: 5, windowMinutes: 15 }),
    rateLimit("forgot-password-address", { max: 20, windowMinutes: 60, key: byAddress })
], forgot_password);
const resetLimit = rateLimit("reset-password", { max: 20, windowMinutes: 15, key: byAddress });
router.post("/reset-password/check", resetLimit, check_reset_token);
router.post("/reset-password", resetLimit, reset_password);

export default router;
