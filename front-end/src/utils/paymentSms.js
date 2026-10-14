// Reads a mobile-money confirmation SMS. EVC Plus messages look like:
//   "[-EVCPLUS-] $0.2 ayaad uwareejisay MUSCAB CUMAR CABDULAHI(612117964), Tar: 04/10/26 17:02:37, Haraagaagu waa $0. ..."
// They have no transaction ID, so we take the amount, the recipient's number and the date and time.
// Anything not found is left null for the learner to fill in.

// "+252 61 234 5678" / "0612345678" / "612345678" → "612345678", or null
export const localNumber = (phone = "") => {
    const digits = String(phone).replace(/\D/g, "").replace(/^(00)?252/, "").replace(/^0/, "");
    return /^\d{9}$/.test(digits) ? digits : null;
};

// Digits of a number without the country code or leading zero, so "0612285780" matches "612285780"
export const normalizeNumber = (phone = "") => String(phone).replace(/\D/g, "").replace(/^(00)?252/, "").replace(/^0/, "");

export const parsePaymentSms = (text = "") => {
    // The first dollar amount is the transfer; a later one ("Haraagaagu waa $0") is the remaining balance
    const amount = text.match(/\$\s?(\d+(?:[.,]\d+)?)/);
    // Day/month/year as in "Tar: 04/10/26 17:02:37"
    const when = text.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})[\s,]+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    const recipient = text.match(/\(\s*(\+?[\d\s]{4,16})\s*\)/);
    const method = /EVC/i.test(text) ? "evc" : /ZAAD/i.test(text) ? "zaad" : /SAHAL/i.test(text) ? "sahal" : /DAHAB/i.test(text) ? "edahab" : null;

    let date = null, time = null;
    if (when) {
        const [, d, m, y, h, min, s = "00"] = when;
        const year = y.length === 2 ? `20${y}` : y;
        date = `${year}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
        time = `${h.padStart(2, "0")}:${min}:${s}`;
    }
    return {
        amount: amount ? Number(amount[1].replace(",", ".")) : null,
        date,
        time,
        recipient: recipient ? normalizeNumber(recipient[1]) : null,
        method
    };
};

// The SMS shows Somalia time (UTC+3); turn the date and time fields into an exact moment
export const somaliMoment = (date, time) => {
    if (!date || !time) return null;
    const moment = new Date(`${date}T${time.length === 5 ? `${time}:00` : time}+03:00`);
    return isNaN(moment) ? null : moment;
};

export const formatSomaliTime = (date) =>
    new Date(date).toLocaleString("en-GB", { timeZone: "Africa/Mogadishu", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });

// "$0.50 from +252 61 211 7964 on 4 Oct 2026, 17:02:37"
export const describePayment = (payment) => {
    if (!payment) return "";
    if (payment.method === "card") return `$${payment.amountPaid} by card${payment.gatewayTransactionId ? ` (WaafiPay ${payment.gatewayTransactionId})` : ""}`;
    const phone = payment.phone ? `+252 ${payment.phone.replace(/(\d{2})(\d{3})(\d{4})/, "$1 $2 $3")}` : "";
    const parts = [
        payment.amountPaid != null ? `$${payment.amountPaid}` : null,
        phone && `from ${phone}`,
        payment.paidAt && `on ${formatSomaliTime(payment.paidAt)}`
    ].filter(Boolean);
    return parts.length ? parts.join(" ") : payment.transactionId || "";
};
