import nodemailer from "nodemailer";
import userTable from "../models/auth.model.js";
import { localizeText, toSomali, requestLanguage } from "../utils/i18n.js";

const smtp = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL,
        pass: process.env.EMAIL_PASSWORD
    }
});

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

const transporter = {
    sendMail: async (mail) => smtp.sendMail(await localizeMail(mail)),
    smtp
};

export default transporter;
