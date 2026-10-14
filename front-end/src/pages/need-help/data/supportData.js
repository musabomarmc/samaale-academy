import { SITE } from "../../../config/site.js";

// Real contact details come from src/config/site.js
const formatPhone = (digits) => `+${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;

export const supportData = {
    phone: formatPhone(SITE.whatsapp),
    whatsapp: formatPhone(SITE.whatsapp),
    email: SITE.email,
    knowledgeBase: "Help center (this page)",
    hours: "Replies usually within 24 hours"
};
