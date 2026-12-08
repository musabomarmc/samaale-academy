import { Router } from 'express';

import { list_pending, review_user, get_document, create_invite, list_login_logs, get_stats, list_users, set_user_status, set_user_role, set_access_level, get_rbac, update_rbac, list_teacher_videos, set_teacher_video_access } from "../controllers/admin.controller.js";
import { list_messages, mark_message, get_contact_page, update_contact_page } from "../controllers/contact.controller.js";
import { list_payments, review_payment } from "../controllers/subscription.controller.js";
import { get_legal_admin, update_legal } from "../controllers/legal.controller.js";
import { admin_list, admin_create, admin_update, admin_delete } from "../controllers/ads.controller.js";
import { list_discounts, create_discount, update_discount, delete_discount, refund_payment } from "../controllers/billingAdmin.controller.js";
import { finance_report, finance_create, finance_update, finance_delete, finance_audit, finance_set_balance, finance_find_students, finance_student_statement } from "../controllers/finance.controller.js";
import { security_overview, security_events, revoke_user_sessions, user_sessions } from "../controllers/security.controller.js";
import { verifyToken, requireAdmin, requireSuperAdmin, requireArea, requireRecentAuth } from "../middleware/auth.middleware.js";
import { loadRbac } from "../utils/rbac.js";
import { audited } from "../utils/audit.js";
import { changesQueue } from "../utils/liveUpdates.js";
const router = Router();

// Risky actions: the password typed in the last few minutes (requireRecentAuth), and a security log entry with the
// result (audited). "sensitive(type, details)" puts both on a route.
const sensitive = (type, details, options) => [requireRecentAuth, audited(type, details, options)];
const pick = (...keys) => (req) => Object.fromEntries(keys.filter((k) => req.body?.[k] !== undefined).map((k) => [k, typeof req.body[k] === "object" ? "[changed]" : req.body[k]]));

// The saved roles and permissions apply as soon as the database is reachable (queries wait for the connection)
loadRbac().catch((error) => console.error("Could not load roles and permissions:", error.message));

router.use((req, res, next) => {
    req.body ??= {};
    next();
});
// Every admin route: a signed-in, active admin…
router.use(verifyToken, requireAdmin);
// …whose access level includes the part being used (config/adminAccess.js)
router.use("/finance", requireArea("finance"));
router.use("/legal", requireArea("legal"));
router.use("/ads", requireArea("ads"));
router.use("/payments", requireArea("payments"));
router.use("/discounts", requireArea("discounts"));
router.use("/messages", requireArea("inbox"));

router.get("/pending", requireArea("approvals"), list_pending);
router.patch("/users/:id/review", changesQueue, requireArea("approvals"), audited("admin.user_review", pick("decision", "status")), review_user);
router.get("/documents/:filename", requireArea("approvals"), audited("admin.view_document", (req) => ({ file: String(req.params.filename).slice(0, 60) })), get_document);
router.get("/stats", requireArea("dashboard"), get_stats);
router.get("/users", requireArea("users"), list_users);
router.patch("/users/:id/status", changesQueue, requireArea("users"), sensitive("admin.user_status", pick("status")), set_user_status);
router.patch("/users/:id/role", changesQueue, requireArea("users"), sensitive("admin.user_role", pick("role", "program", "accessLevel")), set_user_role);
router.patch("/users/:id/access-level", requireArea("admins"), requireSuperAdmin, sensitive("admin.access_level", pick("accessLevel")), set_access_level);
router.get("/users/:id/sessions", requireArea("users"), user_sessions);
router.post("/users/:id/sessions/revoke", requireArea("users"), sensitive("admin.user_sessions_revoked"), revoke_user_sessions);
router.get("/rbac", requireArea("admins"), requireSuperAdmin, get_rbac);
router.put("/rbac", requireArea("admins"), requireSuperAdmin, sensitive("admin.permissions", () => ({ roles: "changed" })), update_rbac);
router.get("/teacher-videos", requireArea("teachers"), list_teacher_videos);
router.patch("/teacher-videos/:id", requireArea("teachers"), audited("admin.teacher_video_access", pick("upload", "link", "programs")), set_teacher_video_access);
router.get("/contact-page", requireArea("settings"), get_contact_page);
router.put("/contact-page", requireArea("settings"), audited("admin.contact_page"), update_contact_page);
router.get("/messages", list_messages);
router.patch("/messages/:id", mark_message);
router.get("/payments", list_payments);
router.patch("/payments/:id", changesQueue, audited("admin.payment_review", pick("decision", "status"), { userTarget: false }), review_payment);
router.patch("/payments/:id/refund", changesQueue, requireArea("refunds"), sensitive("admin.payment_refund", undefined, { userTarget: false }), refund_payment);

router.get("/discounts", list_discounts);
router.post("/discounts", audited("admin.discount_create"), create_discount);
router.patch("/discounts/:id", audited("admin.discount_update", undefined, { userTarget: false }), update_discount);
router.delete("/discounts/:id", audited("admin.discount_delete", undefined, { userTarget: false }), delete_discount);
router.get("/finance", finance_report);
router.get("/finance/audit", finance_audit);
router.get("/finance/students", finance_find_students);
router.get("/finance/students/:id", finance_student_statement);
router.put("/finance/balance", sensitive("admin.finance_balance"), finance_set_balance);
router.post("/finance/transactions", audited("admin.finance_create"), finance_create);
router.put("/finance/transactions/:id", audited("admin.finance_update", undefined, { userTarget: false }), finance_update);
router.delete("/finance/transactions/:id", sensitive("admin.finance_delete", undefined, { userTarget: false }), finance_delete);
router.get("/legal/:slug", get_legal_admin);
router.put("/legal/:slug", audited("admin.legal_update", (req) => ({ page: String(req.params.slug).slice(0, 40) })), update_legal);

router.get("/ads", admin_list);
router.post("/ads", audited("admin.ad_create"), admin_create);
router.patch("/ads/:id", audited("admin.ad_update", undefined, { userTarget: false }), admin_update);
router.delete("/ads/:id", audited("admin.ad_delete", undefined, { userTarget: false }), admin_delete);

router.post("/invites", requireArea("invites"), requireSuperAdmin, sensitive("admin.invite_create", pick("accessLevel")), create_invite);
router.get("/login-logs", requireArea("loginLogs"), requireSuperAdmin, list_login_logs);
// Admin → Security (super admins): the security log and its overview
router.get("/security", requireArea("loginLogs"), requireSuperAdmin, security_overview);
router.get("/security/events", requireArea("loginLogs"), requireSuperAdmin, security_events);

export default router;
