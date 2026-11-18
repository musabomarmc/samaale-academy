// Checks the settings in .env before the server starts.
//   checkEnvironment()          used by server.js: stops on a missing required setting, warns about optional ones
//   npm run check-env           the same check on its own, before deploying (exits 1 when something must be fixed)

const PRODUCTION = () => process.env.NODE_ENV === "production";

export const checkEnvironment = () => {
    const errors = [];
    const warnings = [];
    const has = (name) => Boolean(String(process.env[name] || "").trim());

    for (const name of ["MONGODB_URI", "JWT_SECRET"]) if (!has(name)) errors.push(`${name} is missing`);

    if (PRODUCTION()) {
        if (has("JWT_SECRET") && process.env.JWT_SECRET.length < 32) errors.push("JWT_SECRET must be at least 32 characters in production (use a long random string)");
        if (/replace-with|change-me|secret$/i.test(process.env.JWT_SECRET || "")) errors.push("JWT_SECRET still has the example value");
        if (!has("APP_URL")) errors.push("APP_URL is missing (the site's public address, e.g. https://samaaleacademy.com) — used in emails and card payments");
        else if (!/^https:\/\//.test(process.env.APP_URL)) warnings.push("APP_URL should start with https://");
        if (/127\.0\.0\.1|localhost/.test(process.env.MONGODB_URI || "")) warnings.push("MONGODB_URI points to this computer; make sure MongoDB runs on the server too (or use MongoDB Atlas)");
    }
    if (!has("EMAIL") || !(has("EMAIL_PASSWORD") || (has("SMTP_HOST") && has("SMTP_PASS")))) (PRODUCTION() ? errors : warnings).push("EMAIL / EMAIL_PASSWORD (or SMTP_HOST + SMTP_USER + SMTP_PASS) are missing — sign-up codes, password reset links and notices cannot be emailed");
    if (PRODUCTION() && !has("TRUST_PROXY")) warnings.push("TRUST_PROXY is empty — if a proxy (Render, Railway, nginx, Cloudflare) sits in front of the server, set it to 1, otherwise every visitor shares one address in the request limits");
    if (PRODUCTION() && !has("LIVE_ANNOUNCED_IP")) warnings.push("LIVE_ANNOUNCED_IP is missing — the server's public IP address, needed for the live classes inside the website (open UDP/TCP ports 40000-40499)");
    if (has("LIVE_TURN_URLS") && !has("LIVE_TURN_SECRET") && !(has("LIVE_TURN_USERNAME") && has("LIVE_TURN_CREDENTIAL"))) warnings.push("LIVE_TURN_URLS is set without LIVE_TURN_SECRET (or LIVE_TURN_USERNAME + LIVE_TURN_CREDENTIAL) — the TURN relay will refuse learners. Check it with: npm run turn:check");
    if (!has("GEMINI_API_KEY")) warnings.push("GEMINI_API_KEY is missing — the Samaale AI assistant is switched off");
    if (!["WAAFIPAY_MERCHANT_UID", "WAAFIPAY_STORE_ID", "WAAFIPAY_HPP_KEY"].every(has)) warnings.push("WaafiPay keys are missing — card payments are hidden (mobile money still works)");
    else if (process.env.WAAFIPAY_ENV !== "production") warnings.push("WAAFIPAY_ENV is not \"production\" — card payments go to the WaafiPay sandbox (test money)");
    if (has("WAAFIPAY_ENDPOINT")) warnings.push("WAAFIPAY_ENDPOINT is set — it is only meant for testing against a mock");

    return { errors, warnings };
};

export const reportEnvironment = () => {
    const { errors, warnings } = checkEnvironment();
    for (const w of warnings) console.warn(`  ! ${w}`);
    for (const e of errors) console.error(`  ✗ ${e}`);
    return errors.length === 0;
};
