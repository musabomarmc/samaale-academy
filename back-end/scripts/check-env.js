// Checks .env before deploying: npm run check-env  (set NODE_ENV=production in .env to check the live rules)
import "dotenv/config";
import { reportEnvironment } from "../config/env.js";

console.log(`Checking settings for ${process.env.NODE_ENV === "production" ? "production" : "development"}…`);
const ok = reportEnvironment();
console.log(ok ? "Settings are ready." : "Fix the settings marked ✗ before starting the server.");
process.exit(ok ? 0 : 1);
