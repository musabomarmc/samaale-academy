// Checks the TURN server set in .env the way the live room uses it:
//   npm run turn:check
// For each address in LIVE_TURN_URLS: reaches it, asks for a relay with the credentials the website would give a
// learner (LIVE_TURN_SECRET → a short-lived password, or LIVE_TURN_USERNAME / LIVE_TURN_CREDENTIAL), then frees it.
// Exits 1 when any address fails, so it can run after deploying.
import "dotenv/config";
import { parseTurnUrl, timeLimitedCredentials, allocate, binding } from "../utils/turnClient.js";

const urls = String(process.env.LIVE_TURN_URLS || "").split(",").map((u) => u.trim()).filter(Boolean);
if (!urls.length) {
    console.error("LIVE_TURN_URLS is empty. Set it (and LIVE_TURN_SECRET) in .env — see deploy/coturn/turnserver.conf.");
    process.exit(1);
}
const credentials = process.env.LIVE_TURN_SECRET
    ? timeLimitedCredentials(process.env.LIVE_TURN_SECRET)
    : { username: process.env.LIVE_TURN_USERNAME || "", password: process.env.LIVE_TURN_CREDENTIAL || "" };
if (!credentials.username) {
    console.error("Set LIVE_TURN_SECRET (recommended) or LIVE_TURN_USERNAME + LIVE_TURN_CREDENTIAL.");
    process.exit(1);
}

let failed = 0;
for (const url of urls) {
    let target;
    try {
        target = parseTurnUrl(url);
    } catch (error) {
        console.log(`✗ ${url}: ${error.message}`);
        failed += 1;
        continue;
    }
    const checks = target.transport === "tls" ? [target] : [target, ...(target.transport === "udp" ? [{ ...target, transport: "tcp" }] : [])];
    for (const t of checks) {
        const label = `${url}${t.transport !== target.transport ? ` (over ${t.transport})` : ""}`;
        try {
            const seen = await binding(t).catch(() => null);
            const result = await allocate(t, credentials);
            console.log(`✓ ${label}: relay ${result.relayed} for ${result.lifetime ?? "?"}s (realm ${result.realm}${seen ? `, you are ${seen.mapped}` : ""})`);
        } catch (error) {
            console.log(`✗ ${label}: ${error.message}`);
            failed += 1;
        }
    }
}
console.log(failed ? `\n${failed} check(s) failed.` : "\nThe TURN server works with the live room's credentials.");
process.exit(failed ? 1 : 0);
