import { Router } from 'express';

import { my_progress, complete_lesson, uncomplete_lesson, set_last_lesson, validateTarget } from "../controllers/progress.controller.js";
import { verifyToken } from "../middleware/auth.middleware.js";
const router = Router();

router.use((req, res, next) => {
    req.body ??= {};
    next();
});
router.use(verifyToken);

router.get("/", my_progress);
router.post("/:course/lessons/:lessonId", validateTarget, complete_lesson);
router.delete("/:course/lessons/:lessonId", validateTarget, uncomplete_lesson);
router.put("/:course/last", validateTarget, set_last_lesson);

export default router;
