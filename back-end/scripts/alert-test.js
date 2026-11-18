// Sends a test message to ALERT_WEBHOOK_URL, to check the alert channel works:  npm run alert:test
import "dotenv/config";
import { postAlert, siteName } from "../utils/alerts.js";

if (!process.env.ALERT_WEBHOOK_URL) {
    console.error("ALERT_WEBHOOK_URL is empty. Create an incoming webhook (Slack, Discord or Google Chat) and put its address in .env.");
    process.exit(1);
}
const ok = await postAlert(`✅ ${siteName()}: test alert — server errors, downtime, full disks and missing backups will be posted here.`);
console.log(ok ? "Sent: check the channel." : "Could not deliver the message: check the webhook address.");
process.exit(ok ? 0 : 1);
