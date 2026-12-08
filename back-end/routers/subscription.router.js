import { Router } from 'express';
import { allow } from "../utils/rbac.js";
import userTable from "../models/auth.model.js";

import {
    my_subscription, start_trial, add_trial_course, request_plan, cancel_request, check_access, my_certificates, issue_certificate,
    start_card_payment, verify_card_payment
} from "../controllers/subscription.controller.js";
import { request_purchase, claim_free_course, cancel_purchase, start_purchase_card, verify_purchase_card } from "../controllers/coursePurchase.controller.js";
import { my_recommendations } from "../controllers/recommendations.controller.js";
import { check_discount } from "../controllers/billingAdmin.controller.js";
import { rateLimit, byAddress } from "../middleware/security.js";
import { verifyToken } from "../middleware/auth.middleware.js";
import { changesQueue } from "../utils/liveUpdates.js";

// Mounted at /api (all routes need a signed-in user)
const router = Router();

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

router.get("/subscription/me", verifyToken, my_subscription);
// Admin → Roles & permissions: may students pay for plans and courses? (verifyToken sets req.user, not req.account)
const buyers = async (req, res, next) => {
    const account = await userTable.findById(req.user?.id, "role teacher.program").lean().catch(() => null);
    return allow("student.buyCourses")({ account }, res, next);
};

router.post("/subscription/trial", verifyToken, start_trial);
router.post("/subscription/trial/course", verifyToken, add_trial_course);
router.post("/subscription/request", changesQueue, verifyToken, buyers, request_plan);
router.delete("/subscription/request/:id", changesQueue, verifyToken, cancel_request);
router.post("/subscription/card", verifyToken, buyers, start_card_payment);
router.post("/subscription/card/verify", changesQueue, verifyToken, verify_card_payment);
router.post("/subscription/access", verifyToken, check_access);

// Single self-paced courses, bought for life
router.post("/purchases/request", changesQueue, verifyToken, buyers, request_purchase);
router.post("/purchases/free", verifyToken, buyers, claim_free_course);
router.delete("/purchases/:id", changesQueue, verifyToken, cancel_purchase);
router.post("/purchases/card", verifyToken, buyers, start_purchase_card);
router.post("/purchases/card/verify", changesQueue, verifyToken, verify_purchase_card);

router.get("/recommendations", verifyToken, my_recommendations);
// Discount code preview at checkout (limited, so codes cannot be guessed by trying many)
router.post("/discounts/check", verifyToken, rateLimit("discount-check", { max: 20, windowMinutes: 15, key: byAddress }), check_discount);

router.get("/certificates", verifyToken, my_certificates);
router.post("/certificates/:course", verifyToken, issue_certificate);

export default router;
