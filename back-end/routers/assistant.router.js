import { Router } from 'express';

import { chat } from "../controllers/assistant.controller.js";
import { signedInAccount } from "../middleware/auth.middleware.js";
import { allow } from "../utils/rbac.js";
const router = Router();

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

// Students only when their role has Samaale AI (Admin → Roles & permissions)
const assistantAllowed = async (req, res, next) => {
    const account = await signedInAccount(req);
    return allow("student.assistant")({ account }, res, next);
};

// Open to everyone; signed-in users get personalised help and a higher hourly limit
router.post("/chat", assistantAllowed, chat);

export default router;
