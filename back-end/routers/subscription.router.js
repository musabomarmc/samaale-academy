import { Router } from 'express';

import {
    my_subscription, start_trial, add_trial_course, request_plan, cancel_request, check_access, my_certificates, issue_certificate,
    start_card_payment, verify_card_payment
} from "../controllers/subscription.controller.js";
import { request_purchase, claim_free_course, cancel_purchase, start_purchase_card, verify_purchase_card } from "../controllers/coursePurchase.controller.js";
import { my_recommendations } from "../controllers/recommendations.controller.js";
import { verifyToken } from "../middleware/auth.middleware.js";

// Mounted at /api (all routes need a signed-in user)
const router = Router();

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

router.get("/subscription/me", verifyToken, my_subscription);
router.post("/subscription/trial", verifyToken, start_trial);
router.post("/subscription/trial/course", verifyToken, add_trial_course);
router.post("/subscription/request", verifyToken, request_plan);
router.delete("/subscription/request/:id", verifyToken, cancel_request);
router.post("/subscription/card", verifyToken, start_card_payment);
router.post("/subscription/card/verify", verifyToken, verify_card_payment);
router.post("/subscription/access", verifyToken, check_access);

// Single self-paced courses, bought for life
router.post("/purchases/request", verifyToken, request_purchase);
router.post("/purchases/free", verifyToken, claim_free_course);
router.delete("/purchases/:id", verifyToken, cancel_purchase);
router.post("/purchases/card", verifyToken, start_purchase_card);
router.post("/purchases/card/verify", verifyToken, verify_purchase_card);

router.get("/recommendations", verifyToken, my_recommendations);

router.get("/certificates", verifyToken, my_certificates);
router.post("/certificates/:course", verifyToken, issue_certificate);

export default router;
