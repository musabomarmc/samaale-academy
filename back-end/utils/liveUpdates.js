import crypto from "crypto";
import userTable from "../models/auth.model.js";
import { serverError } from "../utils/http.js";

// "Did anything change for me?": open pages ask GET /api/updates every few seconds and reload their data when the
// answer is different, so an approval shows up without refreshing. The answer is only a counter, never data: each page
// then loads what its own route allows.
// A short question instead of a permanent connection (SSE, WebSocket): nginx allows 20 open connections per address, and
// many students share one address (mobile networks, schools).
// Kept in memory: the server runs as one process (ecosystem.config.cjs). After a restart every open page reloads once.
const BOOT = crypto.randomBytes(4).toString("hex");
const people = new Map();   // user id → counter
let staff = 0;              // the queues and course lists of admins and teachers

export const signalUsers = (ids) => {
    for (const id of ids) people.set(String(id), (people.get(String(id)) || 0) + 1);
};

// On routes that send, withdraw or decide a request: after it succeeds, staff pages and the sender's other tabs reload
export const changesQueue = (req, res, next) => {
    res.on("finish", () => {
        if (res.statusCode >= 400) return;
        staff += 1;
        if (req.user?.id) signalUsers([req.user.id]);
    });
    next();
};

// GET /api/updates (signed in)
export const get_updates = async (req, res) => {
    try {
        const user = await userTable.findById(req.user.id, "role").lean();
        const isStaff = ["admin", "teacher"].includes(user?.role);
        res.set("Cache-Control", "no-store");
        return res.json({ success: true, version: `${BOOT}.${people.get(String(req.user.id)) || 0}.${isStaff ? staff : 0}` });
    } catch (error) {
        return serverError(res, error);
    }
};
