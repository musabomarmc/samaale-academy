import { Router } from 'express';

import { list_instructors } from "../controllers/public.controller.js";
import { list_plans, verify_certificate } from "../controllers/subscription.controller.js";
import { get_legal } from "../controllers/legal.controller.js";
import { list_ads, count_view, count_click } from "../controllers/ads.controller.js";
import { site_settings } from "../controllers/onlineInsights.controller.js";
const router = Router();

router.get("/instructors", list_instructors);
router.get("/plans", list_plans);
router.get("/site", site_settings);
router.get("/certificates/:code", verify_certificate);
router.get("/legal/:slug", get_legal);
router.get("/ads", list_ads);
router.post("/ads/:id/view", count_view);
router.post("/ads/:id/click", count_click);

export default router;
