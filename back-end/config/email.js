import nodemailer from "nodemailer";
import userTable from "../models/auth.model.js";
import { localizeText, toSomali, requestLanguage } from "../utils/i18n.js";

// Any email provider (Brevo, SendGrid, Mailgun, Amazon SES, Zoho…) through SMTP_HOST / SMTP_PORT / SMTP_USER /
// SMTP_PASS; without SMTP_HOST, Gmail with EMAIL + EMAIL_PASSWORD (an App Password). EMAIL is the sender address.
const SMTP_HOST = process.env.SMTP_HOST?.trim();
const smtp = nodemailer.createTransport(SMTP_HOST
    ? {
        host: SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        // 465 = TLS from the start; 587 = STARTTLS (required, so nothing is ever sent unencrypted)
        secure: Number(process.env.SMTP_PORT) === 465,
        requireTLS: Number(process.env.SMTP_PORT) !== 465,
        auth: { user: process.env.SMTP_USER || process.env.EMAIL, pass: process.env.SMTP_PASS || process.env.EMAIL_PASSWORD }
    }
    : {
        service: "gmail",
        auth: {
            user: process.env.EMAIL,
            pass: process.env.EMAIL_PASSWORD
        }
    });

// True when an email account is set up in .env
export const emailConfigured = () => Boolean(process.env.EMAIL && (SMTP_HOST ? (process.env.SMTP_PASS || process.env.EMAIL_PASSWORD) : process.env.EMAIL_PASSWORD));

// The language an email is written in: the recipient's own language (saved from the website they use; an
// admin's language never decides a student's email); for someone without an account yet (sign-up codes), the
// language of the page they are using; the academy's own inbox always gets English.
const languageFor = async (to) => {
    const address = String(to || "").trim().toLowerCase();
    if (!address || [process.env.EMAIL, process.env.CONTACT_EMAIL].filter(Boolean).map((a) => a.toLowerCase()).includes(address)) return "en";
    const user = await userTable.findOne({ email: address }, "language").lean().catch(() => null);
    return user ? user.language || "en" : requestLanguage() || "en";
};

// Writes the email in the recipient's language, then sends it
export const localizeMail = async (mail) => {
    if (await languageFor(mail.to) !== "so") return mail;
    return { ...mail, subject: toSomali(mail.subject), text: localizeText(mail.text, "so") };
};

// A branded HTML version of a plain-text email (the text stays as the fallback). Everything is escaped; addresses
// starting with https:// become links, and a line that is only a link becomes a button.
const escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const linkify = (s) => s.replace(/https?:\/\/[^\s<]+/g, (url) => `<a href="${url}" style="color:#4f46e5">${url}</a>`);
export const htmlEmail = ({ subject, text }) => {
    const paragraphs = String(text || "").split(/\n{2,}/).map((block) => {
        const plain = block.trim();
        if (/^https?:\/\/\S+$/.test(plain)) {
            const url = escapeHtml(plain);
            return `<p style="margin:24px 0;text-align:center"><a href="${url}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:12px">${escapeHtml(subject || "Open")}</a></p>`
                + `<p style="margin:0 0 16px;font-size:12px;color:#6b7280;word-break:break-all">${linkify(url)}</p>`;
        }
        return `<p style="margin:0 0 16px">${linkify(escapeHtml(plain)).replace(/\n/g, "<br>")}</p>`;
    }).join("");
    const site = (process.env.APP_URL || "").replace(/\/$/, "");
    return `<!doctype html><html><body style="margin:0;background:#f3f4f6;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#111827">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:linear-gradient(135deg,#1e3a8a,#4f46e5);padding:20px 28px;color:#ffffff;font-size:18px;font-weight:800">Samaale Academy</td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.6">${paragraphs}</td></tr>
<tr><td style="padding:16px 28px;background:#f9fafb;font-size:12px;color:#6b7280">${site ? `<a href="${escapeHtml(site)}" style="color:#6b7280">${escapeHtml(site.replace(/^https?:\/\//, ""))}</a> · ` : ""}Samaale Academy</td></tr>
</table></td></tr></table></body></html>`;
};

const transporter = {
    sendMail: async (mail) => {
        const localized = await localizeMail(mail);
        return smtp.sendMail({ ...localized, html: localized.html || htmlEmail(localized) });
    },
    smtp
};

export default transporter;
