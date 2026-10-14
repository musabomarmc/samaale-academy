import { Router } from 'express';

import { list_pending, review_user, get_document, create_invite, list_login_logs, get_stats, list_users, set_user_status } from "../controllers/admin.controller.js";
import { list_messages, mark_message } from "../controllers/contact.controller.js";
import { list_payments, review_payment } from "../controllers/subscription.controller.js";
import { get_legal_admin, update_legal } from "../controllers/legal.controller.js";
import { admin_list, admin_create, admin_update, admin_delete } from "../controllers/ads.controller.js";
import { finance_report, finance_create, finance_update, finance_delete, finance_audit, finance_set_balance } from "../controllers/finance.controller.js";
import { verifyToken, requireAdmin, requireSuperAdmin } from "../middleware/auth.middleware.js";
const router = Router();

router.use((req, res, next) => {
    req.body ??= {};
    next();
});
router.use(verifyToken, requireAdmin);

router.get("/pending", list_pending);
router.patch("/users/:id/review", review_user);
router.get("/documents/:filename", get_document);
router.get("/stats", get_stats);
router.get("/users", list_users);
router.patch("/users/:id/status", set_user_status);
router.get("/messages", list_messages);
router.patch("/messages/:id", mark_message);
router.get("/payments", list_payments);
router.patch("/payments/:id", review_payment);
router.get("/finance", finance_report);
router.get("/finance/audit", finance_audit);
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

router.post("/invites", requireSuperAdmin, create_invite);
router.get("/login-logs", requireSuperAdmin, list_login_logs);

export default router;
