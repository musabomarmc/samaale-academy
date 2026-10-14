import { Router } from 'express';

import { chat } from "../controllers/assistant.controller.js";
const router = Router();

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

// Open to everyone; signed-in users get personalised help and a higher hourly limit
router.post("/chat", chat);

export default router;
