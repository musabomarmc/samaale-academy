// Error alerts: when ALERT_WEBHOOK_URL is set (a Slack, Discord or Google Chat incoming webhook), server errors
// are posted there so someone notices without reading the logs. At most one alert per kind of error every
// 10 minutes. Alerts never include request bodies, cookies or personal data: only the error and the address.
const COOLDOWN = 10 * 60 * 1000;
const lastSent = new Map();

// Posts a message to the webhook and waits for the answer (for scripts that exit right after).
// Resolves true when it was delivered, false when no webhook is set or it failed.
export const postAlert = async (text) => {
    const url = process.env.ALERT_WEBHOOK_URL;
    if (!url) return false;
    const body = String(text).slice(0, 1800);
    try {
        // "text" for Slack / Google Chat, "content" for Discord
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: body, content: body }), signal: AbortSignal.timeout(10000) });
        return res.ok;
    } catch {
        return false;
    }
};

export const siteName = () => process.env.APP_URL || "samaale-academy";

export const alert = (title, error, context = "") => {
    if (!process.env.ALERT_WEBHOOK_URL) return;
    const key = `${title}|${error?.message || error}`.slice(0, 300);
    const now = Date.now();
    if (now - (lastSent.get(key) || 0) < COOLDOWN) return;
    lastSent.set(key, now);
    if (lastSent.size > 500) lastSent.clear();

    const text = [`⚠️ ${siteName()}: ${title}`, context, `${error?.name || "Error"}: ${error?.message || error}`, (error?.stack || "").split("\n").slice(1, 4).join("\n")]
        .filter(Boolean).join("\n");
    postAlert(text); // never let alerting break the site
};
