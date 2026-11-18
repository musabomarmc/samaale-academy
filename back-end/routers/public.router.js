import { Router } from 'express';

import { list_instructors } from "../controllers/public.controller.js";
import { list_plans, verify_certificate } from "../controllers/subscription.controller.js";
import { get_legal } from "../controllers/legal.controller.js";
import { list_ads, count_view, count_click } from "../controllers/ads.controller.js";
import { rateLimit, byAddress } from "../middleware/security.js";
import { site_settings } from "../controllers/onlineInsights.controller.js";
import { contact_page } from "../controllers/contact.controller.js";
const router = Router();

router.get("/instructors", list_instructors);
router.get("/plans", list_plans);
router.get("/site", site_settings);
router.get("/contact", contact_page);
router.get("/certificates/:code", verify_certificate);
router.get("/legal/:slug", get_legal);
router.get("/ads", list_ads);
// Counted per visitor address, so one visitor cannot inflate an ad's numbers
const adCounts = rateLimit("ad-counts", { max: 120, windowMinutes: 15, key: byAddress });
router.post("/ads/:id/view", adCounts, count_view);
router.post("/ads/:id/click", adCounts, count_click);

export default router;
