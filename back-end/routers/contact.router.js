import { Router } from 'express';

import { send_message } from "../controllers/contact.controller.js";
import { textFields } from "../middleware/security.js";
const router = Router();

router.use((req, res, next) => {
    req.body ??= {};
    next();
});

router.post("/", textFields("name", "email", "phone", "subject", "message", "topic"), send_message);

export default router;
