import { Router } from 'express';

import {
    sign_up, sign_in, sign_out, update_account, delete_account, forgot_password, verify_code, reset_password,
    auth_config, send_signup_otp, verify_signup_otp, verify_invite, send_login_otp, verify_two_factor, resend_two_factor,
    me, change_password, update_avatar, list_sessions, remove_session, remove_other_sessions
} from "../controllers/auth.controller.js"
import { verifyToken, isAccountOwner } from "../middleware/auth.middleware.js";
import { signupUpload } from "../config/upload.js";
import { rateLimit, byAddress, textFields } from "../middleware/security.js";
const router = Router();

// Express 5 leaves req.body undefined when no JSON body is sent
router.use((req, res, next) => {
    req.body ??= {};
    next();
});
router.use(textFields("email", "identifier", "username", "role", "code", "otp", "password", "currentPassword", "newPassword", "twoFactorToken", "inviteCode"));

// Limits on repeated attempts (password guessing, sending many codes, guessing invitation codes)
const sendCode = rateLimit("send-code", { max: 5, windowMinutes: 15 });
const checkCode = rateLimit("check-code", { max: 15, windowMinutes: 15 });
const signInLimits = [
    rateLimit("sign-in", { max: 10, windowMinutes: 15 }),
    rateLimit("sign-in-address", { max: 100, windowMinutes: 15, key: byAddress })
];

router.get("/config", auth_config)

// Sign up (multipart: JSON "data" field + files)
router.post("/sign_up", rateLimit("sign-up", { max: 30, windowMinutes: 60, key: byAddress }), signupUpload, sign_up)
router.post("/signup-otp", sendCode, send_signup_otp)
router.post("/signup-otp/verify", checkCode, verify_signup_otp)
router.post("/admin-invite/verify", rateLimit("invite", { max: 10, windowMinutes: 15, key: byAddress }), verify_invite)

// Sign in
router.post("/sign_in", signInLimits, sign_in)
router.post("/login-otp", sendCode, send_login_otp)
router.post("/two-factor/verify", checkCode, verify_two_factor)
router.post("/two-factor/resend", sendCode, resend_two_factor)
router.post("/sign_out", sign_out)

// Own account
router.get("/me", verifyToken, me)
router.get("/sessions", verifyToken, list_sessions)
router.delete("/sessions", verifyToken, remove_other_sessions)
router.delete("/sessions/:id", verifyToken, remove_session)
router.patch("/update_account/:id", verifyToken, isAccountOwner, update_account)
router.patch("/password", verifyToken, change_password)
router.post("/avatar", verifyToken, signupUpload, update_avatar)
router.delete("/delete_account/:id", verifyToken, isAccountOwner, delete_account)

router.post("/forgot-password", sendCode, forgot_password);

router.post("/verify-code", checkCode, verify_code);

router.post("/reset-password", checkCode, reset_password);

export default router;
