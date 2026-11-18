import { Router } from 'express';

import { list_pending, review_user, get_document, create_invite, list_login_logs, get_stats, list_users, set_user_status, set_user_role, set_access_level, get_rbac, update_rbac, list_teacher_videos, set_teacher_video_access } from "../controllers/admin.controller.js";
import { list_messages, mark_message, get_contact_page, update_contact_page } from "../controllers/contact.controller.js";
import { list_payments, review_payment } from "../controllers/subscription.controller.js";
import { get_legal_admin, update_legal } from "../controllers/legal.controller.js";
import { admin_list, admin_create, admin_update, admin_delete } from "../controllers/ads.controller.js";
import { list_discounts, create_discount, update_discount, delete_discount, refund_payment } from "../controllers/billingAdmin.controller.js";
import { finance_report, finance_create, finance_update, finance_delete, finance_audit, finance_set_balance, finance_find_students, finance_student_statement } from "../controllers/finance.controller.js";
import { verifyToken, requireAdmin, requireSuperAdmin, requireArea } from "../middleware/auth.middleware.js";
import { loadRbac } from "../utils/rbac.js";
const router = Router();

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
router.patch("/users/:id/review", requireArea("approvals"), review_user);
router.get("/documents/:filename", requireArea("approvals"), get_document);
router.get("/stats", requireArea("dashboard"), get_stats);
router.get("/users", requireArea("users"), list_users);
router.patch("/users/:id/status", requireArea("users"), set_user_status);
router.patch("/users/:id/role", requireArea("users"), set_user_role);
router.patch("/users/:id/access-level", requireArea("admins"), requireSuperAdmin, set_access_level);
router.get("/rbac", requireArea("admins"), requireSuperAdmin, get_rbac);
router.put("/rbac", requireArea("admins"), requireSuperAdmin, update_rbac);
router.get("/teacher-videos", requireArea("teachers"), list_teacher_videos);
router.patch("/teacher-videos/:id", requireArea("teachers"), set_teacher_video_access);
router.get("/contact-page", requireArea("settings"), get_contact_page);
router.put("/contact-page", requireArea("settings"), update_contact_page);
router.get("/messages", list_messages);
router.patch("/messages/:id", mark_message);
router.get("/payments", list_payments);
router.patch("/payments/:id", review_payment);
router.patch("/payments/:id/refund", requireArea("refunds"), refund_payment);

router.get("/discounts", list_discounts);
router.post("/discounts", create_discount);
router.patch("/discounts/:id", update_discount);
router.delete("/discounts/:id", delete_discount);
router.get("/finance", finance_report);
router.get("/finance/audit", finance_audit);
router.get("/finance/students", finance_find_students);
router.get("/finance/students/:id", finance_student_statement);
router.put("/finance/balance", finance_set_balance);
router.post("/finance/transactions", finance_create);
router.put("/finance/transactions/:id", finance_update);
router.delete("/finance/transactions/:id", finance_delete);
router.get("/legal/:slug", get_legal_admin);
router.put("/legal/:slug", update_legal);

router.get("/ads", admin_list);
router.post("/ads", admin_create);
router.patch("/ads/:id", admin_update);
router.delete("/ads/:id", admin_delete);

router.post("/invites", requireArea("invites"), requireSuperAdmin, create_invite);
router.get("/login-logs", requireArea("loginLogs"), requireSuperAdmin, list_login_logs);

export default router;
