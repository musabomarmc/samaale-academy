import contactTable from "../models/contact.model.js";
import transporter from "../config/email.js";
import { serverError } from "../utils/http.js";
import { signedInAccount } from "../middleware/auth.middleware.js";
import { loadContactPage, saveContactPage, readContactPage, publicContactPage } from "../utils/contactPage.js";

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const MAX_PER_HOUR = 5;

// POST /api/contact  { email, subject, message }
export const send_message = async (req, res) => {
    const email = req.body.email?.trim().toLowerCase() || "";
    const subject = req.body.subject?.trim() || "";
    const message = req.body.message?.trim() || "";

    if (!EMAIL_RE.test(email)) return res.status(400).json({ success: false, message: "Please enter a valid email address" });
    if (subject.length < 3 || subject.length > 150) return res.status(400).json({ success: false, message: "Subject must be 3–150 characters" });
    if (message.length < 10 || message.length > 5000) return res.status(400).json({ success: false, message: "Message must be 10–5000 characters" });

    try {
        const recent = await contactTable.countDocuments({ ip: req.ip, createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) } });
        if (recent >= MAX_PER_HOUR) {
            return res.status(429).json({ success: false, message: "You've sent several messages recently. Please try again in an hour, or reach us on WhatsApp." });
        }

        // Link the message to the account when the sender is signed in
        // (a signed-out, expired or revoked session sends anonymously)
        const userId = (await signedInAccount(req))?.id ?? null;

        await contactTable.create({ email, subject, message, user: userId, ip: req.ip });

        transporter.sendMail({
            from: process.env.EMAIL,
            to: process.env.CONTACT_EMAIL || process.env.EMAIL,
            replyTo: email,
            subject: `[Contact] ${subject}`,
            text: `From: ${email}\n\n${message}`
        }).catch((error) => console.error("Could not forward contact message:", error.message));

        return res.status(201).json({ success: true, message: "Thanks! Your message has been sent. We'll reply by email." });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/admin/messages?unread=1
export const list_messages = async (req, res) => {
    try {
        const filter = req.query.unread ? { read: false } : {};
        const [messages, unread] = await Promise.all([
            contactTable.find(filter).sort({ createdAt: -1 }).limit(50),
            contactTable.countDocuments({ read: false })
        ]);
        return res.json({ success: true, data: messages, unread });
    } catch (error) {
        return serverError(res, error);
    }
};

// PATCH /api/admin/messages/:id  { read }
export const mark_message = async (req, res) => {
    try {
        const message = await contactTable.findByIdAndUpdate(req.params.id, { read: req.body.read !== false }, { returnDocument: "after" });
        if (!message) return res.status(404).json({ success: false, message: "Message not found" });
        return res.json({ success: true, data: message });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- the Contact page (/contact) ----------

// GET /api/public/contact — what the Contact page shows (only the parts that are switched on)
export const contact_page = async (req, res) => {
    try {
        return res.json({ success: true, data: publicContactPage(await loadContactPage()) });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/admin/contact-page — everything, for the admin editor
export const get_contact_page = async (req, res) => {
    try {
        const page = await loadContactPage();
        return res.json({ success: true, data: page, preview: publicContactPage(page) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/admin/contact-page
export const update_contact_page = async (req, res) => {
    const { value, error } = readContactPage(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        const page = await saveContactPage(value, req.account._id);
        return res.json({ success: true, message: "Contact page saved", data: page, preview: publicContactPage(page) });
    } catch (error) {
        return serverError(res, error);
    }
};
