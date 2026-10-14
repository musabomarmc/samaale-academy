import Anthropic from "@anthropic-ai/sdk";
import jwt from "jsonwebtoken";
import userTable from "../models/auth.model.js";
import sessionTable from "../models/session.model.js";
import subscriptionTable from "../models/subscription.model.js";
import progressTable from "../models/progress.model.js";
import { ASSISTANT_MODEL, systemPrompt, userContext } from "../config/assistant.js";
import { planById, COURSE_NAMES } from "../config/plans.js";

// One shared client; it reads ANTHROPIC_API_KEY from the environment.
// Tests can swap it with setAssistantClient().
let client = null;
const getClient = () => {
    if (!client && process.env.ANTHROPIC_API_KEY) client = new Anthropic();
    return client;
};
export const setAssistantClient = (replacement) => { client = replacement; };

const MAX_MESSAGE_CHARS = 2000;
const MAX_TURNS = 20;
const LIMITS = { signedIn: 40, anonymous: 15 }; // messages per hour
const usage = new Map(); // key → timestamps of recent messages

const allow = (key, limit) => {
    const hourAgo = Date.now() - 60 * 60 * 1000;
    const recent = (usage.get(key) || []).filter((t) => t > hourAgo);
    if (recent.length >= limit) {
        usage.set(key, recent);
        return false;
    }
    recent.push(Date.now());
    usage.set(key, recent);
    return true;
};

const readCookie = (req, name) =>
    req.headers.cookie?.split(";").map((c) => c.trim().split("=")).find(([key]) => key === name)?.[1];

// The chat works signed out too; when signed in, the assistant knows who it is helping
const currentUser = async (req) => {
    try {
        const token = readCookie(req, "access_token");
        if (!token) return null;
        const payload = jwt.verify(decodeURIComponent(token), process.env.JWT_SECRET);
        const session = payload.sid && await sessionTable.findOne({ sid: payload.sid, user: payload.id, revokedAt: null });
        if (!session) return null;
        return await userTable.findById(payload.id, "fullName firstName role status");
    } catch {
        return null;
    }
};

const contextFor = async (user) => {
    if (!user) return userContext({});
    const now = new Date();
    const [sub, progress] = await Promise.all([
        subscriptionTable.findOne({ user: user._id, status: "active", startsAt: { $lte: now }, expiresAt: { $gt: now } }).sort({ expiresAt: -1 }),
        progressTable.find({ user: user._id }, "course")
    ]);
    return userContext({
        user,
        planName: sub && planById(sub.plan)?.name,
        planEndsAt: sub?.expiresAt,
        coursesStarted: progress.map((p) => COURSE_NAMES[p.course] || p.course)
    });
};

// Only plain text turns, alternating, starting and ending with the user
const cleanHistory = (messages) => {
    if (!Array.isArray(messages)) return null;
    const turns = messages
        .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.trim())
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, MAX_MESSAGE_CHARS) }))
        .slice(-MAX_TURNS);
    while (turns.length && turns[0].role !== "user") turns.shift();
    if (!turns.length || turns[turns.length - 1].role !== "user") return null;
    return turns;
};

const send = (res, event) => res.write(`data: ${JSON.stringify(event)}\n\n`);

// POST /api/assistant/chat  { messages: [{ role, content }] } → Server-Sent Events: {text} … {done} | {error}
export const chat = async (req, res) => {
    const messages = cleanHistory(req.body.messages);
    if (!messages) {
        return res.status(400).json({ success: false, message: "Send at least one message" });
    }
    if (req.body.messages.at(-1)?.content?.length > MAX_MESSAGE_CHARS) {
        return res.status(400).json({ success: false, message: `Messages can be up to ${MAX_MESSAGE_CHARS} characters` });
    }

    const anthropic = getClient();
    if (!anthropic) {
        return res.status(503).json({ success: false, code: "ASSISTANT_OFFLINE", message: "The AI assistant isn't set up yet. Please contact us on WhatsApp in the meantime." });
    }

    const user = await currentUser(req);
    const key = user ? `user:${user._id}` : `ip:${req.ip}`;
    if (!allow(key, user ? LIMITS.signedIn : LIMITS.anonymous)) {
        return res.status(429).json({
            success: false,
            message: user ? "You've sent a lot of messages this hour. Please try again a little later." : "Please sign in to keep chatting, or try again in an hour."
        });
    }

    res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no"
    });

    // Stop generating (and paying for tokens) if the visitor closes the chat
    const controller = new AbortController();
    res.on("close", () => { if (!res.writableEnded) controller.abort(); });

    try {
        const stream = anthropic.beta.messages.stream({
            model: ASSISTANT_MODEL,
            max_tokens: 4000,
            output_config: { effort: "low" }, // chat: quick, concise answers
            // If the model declines, Anthropic re-runs the request on its recommended fallback model
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            system: [
                { type: "text", text: systemPrompt(), cache_control: { type: "ephemeral" } },
                { type: "text", text: await contextFor(user) }
            ],
            messages
        }, { signal: controller.signal });

        stream.on("text", (text) => send(res, { text }));
        const final = await stream.finalMessage();

        if (final.stop_reason === "refusal") {
            send(res, { error: "Sorry, I can't help with that. Try asking another way, or contact us on WhatsApp." });
        } else {
            send(res, { done: true, truncated: final.stop_reason === "max_tokens" });
        }
    } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Assistant error:", error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error.message);
        const message = error instanceof Anthropic.RateLimitError || error instanceof Anthropic.InternalServerError
            ? "The assistant is busy right now. Please try again in a moment."
            : error instanceof Anthropic.AuthenticationError
                ? "The AI assistant isn't set up correctly. Please contact us on WhatsApp."
                : "Something went wrong. Please try again.";
        send(res, { error: message });
    }
    res.end();
};
