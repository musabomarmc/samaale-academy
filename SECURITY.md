# Security audit — Samaale Academy

## Second review — 26 November 2026

Scope: the whole system again (authentication, access control, sessions, uploads, admin actions, monitoring, backups,
the live server from outside), against a full checklist (OWASP Top 10 and account-security practice). Everything from
the first audit below was re-checked and still holds; this round added what was missing.

### Found and fixed

| Issue | Severity | Fix |
|---|---|---|
| Offline teachers could see every course's videos and upload replacements into other teachers' courses | High | Videos (list, watch, upload) limited to the teacher's own courses (created or instructor); admins see all. Tests: `teacherSides.test.js` |
| No record of admin actions (role changes, suspensions, permission changes, refunds, deletions, data exports) | High | Append-only security log (`security_events`): who, what, when, result, address, device. The app cannot change or delete entries (model hooks refuse it); entries expire after `SECURITY_LOG_DAYS` (730) |
| Risky admin actions needed only a signed-in session (a stolen cookie or an unlocked computer was enough) | High | "Confirm it's you": roles, admin levels, suspensions, permissions, invites, refunds, finance deletions, settings, payroll deletion, teacher removal and every CSV export of personal data need the password typed in the last `REAUTH_MINUTES` (15). The website asks for it and repeats the action |
| Sign-in attempts were recorded only for admins | Medium | Every role's sign-ins, failures (with the reason), lockouts, password changes and resets, reset requests, 2FA changes and wrong codes are logged |
| No warning when an account signs in on a new device | Medium | Email + in-app notice to the owner; alert to `ALERT_WEBHOOK_URL` for admin accounts |
| Repeated attacks were not reported | Medium | Admin account locked or on a new device → webhook alert; refused requests (wrong role, level, permission) logged, once per person and address every 10 minutes |
| No way for an admin to end a compromised account's sessions without suspending it | Medium | Admin → Users → "Sign out everywhere" (admins' sessions: super admins only) |
| 2-step sign-in only for admins | Medium | Students and teachers can switch on the emailed code in Settings → Security & devices (needs the password; the owner is emailed). With it on, the email-code-only sign-in is refused |
| Database backups were stored unencrypted | Medium | `BACKUP_ENCRYPTION_KEY` encrypts each backup (AES-256-GCM, scrypt key, tamper-checked); files and folder readable by the owner only; `npm run backup:decrypt` for restores; `check-env` warns when no key is set |
| No security overview for administrators | Low | Admin → Security (super admins): 24 h / 7 day counts, addresses with many failed sign-ins (password guessing across accounts), recent serious events, searchable log |
| nginx shows its version in every answer (`Server: nginx/1.24.0 (Ubuntu)`) | Low | Server setting: `server_tokens off;` (steps below) |

### Checked and found safe (this round)

| Area | Result |
|---|---|
| Dependencies | `npm audit`: 0 vulnerabilities in the server and the website |
| Live site from outside | https with HSTS (1 year), http → https redirect, CSP, `X-Frame-Options`/`frame-ancestors` (clickjacking), `nosniff`, referrer and permissions policies all present; `/.env`, `/.git/config`, `/logs/…`, `package.json` return the website page, never the files; admin APIs answer 401 without a session |
| SSRF | The server only calls fixed addresses (WaafiPay, the alert webhook, Gemini); nothing fetches an address a user typed |
| Passwords | bcrypt cost 12, one strength rule everywhere, reset links single-use / 30 min / hashed; Argon2id was not needed (bcrypt 12 is accepted practice and changing it would force every password change) |
| Sessions | Server-side, `HttpOnly` + `Secure` + `SameSite=Lax`, a new session id at every sign-in (no fixation), ended on sign-out, password change/reset, suspension and role change; idle sign-out (Online → Settings); device list and "sign out other devices" for every user |

### Tests

`back-end/tests/securityLog.test.js` (6 tests): every role's sign-ins and failures logged without passwords, lockout
logged, only super admins read the log and nothing can delete it, refused access logged, a risky action needs the
password after 15 minutes (wrong password refused and logged, right one lets it through, the action logged with actor,
target and result), exports need it too, new-device notice, optional 2-step sign-in end to end, admin "sign out
everywhere". The append-only rule and the backup encryption (round trip, wrong key, tampered file) were checked by
hand. Full suite: see the run in the hand-over.

### Still needs you (server and accounts)

1. **Set `BACKUP_ENCRYPTION_KEY`** in the server's `.env` (a long random passphrase) and save a copy in a password
   manager. Without the copy, encrypted backups cannot be restored.
2. **Hide the nginx version:** add `server_tokens off;` inside `http { }` in `/etc/nginx/nginx.conf`, then
   `sudo nginx -t && sudo systemctl reload nginx`.
3. **Set `ALERT_WEBHOOK_URL`** so lockouts and new devices on admin accounts reach you (Slack / Discord / Google Chat).
4. **Run `sudo bash deploy/security-check.sh https://samaaleacademy.com`** on the server and fix every FAIL
   (firewall, MongoDB password and bind address, SSH settings, file permissions).
5. **Copy backups off the server** (`BACKUP_REMOTE`) and restore one test backup each month.
6. **Optional, later:** authenticator-app codes (TOTP) with recovery codes as a stronger alternative to emailed codes.

---

## First audit

Audit date: 11 November 2026. Scope: the whole application (Express API, React website, live-room WebSocket,
uploads, configuration and dependencies), reviewed as if it were about to go public on the internet.

**Summary:** the codebase already had a solid base (server-side sessions, role checks on every route, ownership
filters in controllers, NoSQL-operator stripping, upload allowlists). The audit fixed 28 issues in code (see also `chunks.md`), and 59 automated tests now check them on every push. 10 items
need your decision, your credentials or your server, and are explained step by step at the end.

## Findings

| Issue | Severity | Location | Status |
|---|---|---|---|
| Sign-in had no per-account lockout: the limit was per address + email, so guessing from many addresses was unlimited | High | `back-end/middleware/security.js`, `controllers/auth.controller.js` (`sign_in`) | Fixed: 10 failures for one account name in 15 min locks it for 15 min, from any address; unknown names are locked the same way so the lock reveals nothing |
| Vulnerable packages: multer (denial of service), mongoose (prototype pollution), nodemailer (address parsing), qs; vite and zod in the front-end tooling | High | `package-lock.json`, `front-end/package-lock.json` | Fixed: `npm audit fix` (no breaking changes) |
| `TRUST_PROXY` empty behind a proxy makes every visitor share the proxy's address, so request limits would block everyone together and logs show the wrong address | High | `.env` on the server | Needs my action (1) |
| Sign-in timing revealed which emails have accounts (no password hash was checked for unknown emails) | Medium | `auth.controller.js` (`sign_in`) | Fixed: a dummy bcrypt comparison runs for unknown accounts |
| "Please wait 60 s before a new code" was only answered for real accounts (email-code sign-in and old reset flow), revealing which emails exist | Medium | `auth.controller.js` (`send_login_otp`, `forgot_password`) | Fixed: the same answer is always returned |
| Password reset used a 6-digit emailed code (1 in a million, guessable over many requests) | Medium | `auth.controller.js`, `routers/auth.router.js` | Fixed: replaced by a one-time link with a 256-bit random token, stored only as a SHA-256 hash, 30-minute expiry, single use, only the newest link valid, rate-limited per email and per address |
| Password rules differed between sign-up (letter + number), change / reset (uppercase + number, students only) and admins (length only); passwords over 72 bytes were silently cut by bcrypt | Medium | `back-end/utils/signupValidation.js` (`passwordProblem`) | Fixed: one rule everywhere (8+ characters, 10+ for admins, a letter and a number, not a common password, 72 bytes at most), mirrored in the website with a strength meter |
| The session JWT was also returned in the JSON body of sign-in, where page scripts (or an XSS bug) could read it | Medium | `auth.controller.js` (`sign_in`, `verify_two_factor`) | Fixed: the token is only sent in the `HttpOnly` cookie |
| Server errors in the session and admin checks returned `error.message` to visitors in production | Medium | `back-end/middleware/auth.middleware.js` | Fixed: uses `serverError`, which hides details in production |
| No CSRF protection beyond `SameSite=Lax`; file-upload (multipart) endpoints accepted form posts from other sites in older browsers | Medium | `back-end/server.js`, `security.js` (`sameOriginOnly`) | Fixed: every request that changes data must come from this site (Origin, or Sec-Fetch-Site when Origin is absent) |
| No Content-Security-Policy | Medium | `security.js` (`contentSecurityPolicy`), `server.js` | Fixed: strict CSP on the website in production; the inline theme script is allowed by its hash only |
| No redirect from http to https | Medium | `security.js` (`forceHttps`) | Fixed in code, off by default: Needs my action (2) to turn on |
| Admin access levels `standard` and `elevated` were stored but not enforced: every active admin could use finance, payments, legal pages, ads and user management | Medium | `config/adminAccess.js`, `requireArea` in `middleware/auth.middleware.js`, every admin route | Fixed: each admin route checks the level (default table in `config/adminAccess.js`, adjustable); the website hides what a level cannot open; covered by tests |
| Request limits and lockouts were kept in the memory of one server process (reset on restart, not shared between processes) | Medium | `security.js` | Fixed: stored in MongoDB (`rate_limits`, cleaned by a TTL index) |
| Two quick "forgot password" requests could both create a link (non-atomic cooldown) | Low | `auth.controller.js` (`createResetLink`) | Fixed: atomic per-account cooldown (found by the new tests) |
| The course forum had no routes yet; when enabled it needed a posting limit | Low | `routers/online.router.js` | Fixed: per-course access checks, 30 posts per 15 min per address plus 5 per minute per account |
| No error alerting: failures were only visible in the logs | Low | `utils/alerts.js`, `utils/http.js`, `server.js` | Fixed in code: alerts to `ALERT_WEBHOOK_URL` (no personal data); Needs my action (5) to set the webhook |
| Database user, network access and backups are outside the code | Medium | MongoDB Atlas / server | Needs my action (4) and (5) |
| The admin 2FA step failed with "please wait" when the right password was entered twice within a minute | Low | `auth.controller.js` (`sign_in`) | Fixed: the code already sent is reused |
| Sign-out ignored the `Authorization` header and left the session of an expired token open | Low | `auth.controller.js` (`sign_out`) | Fixed |
| JWT algorithm not pinned when verifying | Low | `auth.middleware.js`, `auth.controller.js`, `assistant.controller.js` | Fixed: only HS256 is accepted |
| bcrypt cost 10 | Low | `auth.controller.js`, `scripts/create-super-admin.js` | Fixed: cost 12 for every new or changed password (old hashes keep working) |
| No "your password was changed" email | Low | `auth.controller.js` | Fixed: sent after a change or reset, with the device |
| Password change and account deletion (both check a password) had no request limit | Low | `routers/auth.router.js` | Fixed: 10 per 15 min per address |
| Reset did not end codes already emailed, or other reset links | Low | `auth.controller.js` (`reset_password`) | Fixed: all sessions, links and pending codes end on reset |
| Contact form linked a message to an account using a signed-out (revoked) token | Low | `controllers/contact.controller.js` | Fixed: uses the live-session check |
| AI assistant usage counter grew forever (one entry per visitor address) | Low | `controllers/assistant.controller.js` | Fixed: old entries are removed every 10 min |
| Ad view / click counters had no limit (numbers could be inflated) | Low | `routers/public.router.js` | Fixed: 120 per 15 min per address |
| AI chat links accepted protocol-relative addresses (`//other-site`) | Low | `front-end/src/components/assistant/ChatMarkdown.jsx` | Fixed |
| Extra headers: HSTS raised to 1 year; `Cross-Origin-Resource-Policy`, `X-Permitted-Cross-Domain-Policies`; API answers marked `Cache-Control: no-store` | Low | `security.js` | Fixed |
| `create-super-admin` accepted any 10-character password; the password is typed on the command line (shell history) | Low | `back-end/scripts/create-super-admin.js` | Fixed (same password rule, warning printed); Needs my action (6) |
| Sign-up says "Email already exists", which tells a visitor that an account uses that email | Low | `auth.controller.js` (`send_signup_otp`, `sign_up`) | Accepted (11 Nov 2026): friendlier for real users; limited to 5 tries per 15 min |
| `.env` contains the same settings four times (the last copy wins), which makes mistakes likely | Low | `.env` (not in git) | Fixed: one copy of each setting, values unchanged (old file kept as `.env.backup`) |
| Dev-only tools still flagged by `npm audit` (nodemon, eslint: moderate) | Low | `package.json`, `front-end/package.json` | Fixed: `overrides` pins the patched `minimatch` 11 for nodemon and eslint; `npm audit` shows 0 in both; lint and nodemon checked |
| Profile photos are public at `/uploads/avatars/<random-name>` | Low | `server.js` | Accepted: random 128-bit names; other documents are private |
| CSP allows inline styles (`style-src 'unsafe-inline'`) | Low | `security.js` | Accepted: React components use inline styles; scripts remain strict |
| Production secrets: `JWT_SECRET`, email, WaafiPay and Gemini keys | Info | server environment | Needs my action (10) |

### Checked and found safe

| Area | What was checked |
|---|---|
| Authorization / IDOR | Every router applies `verifyToken` + `requireRoles` / `requireAdmin` / `requireSuperAdmin` / `requireProgram`; controllers filter by the signed-in account (`user: req.user.id`, `student: req.account._id`); teachers only reach students and lessons of courses they manage; own-account routes use `isAccountOwner` |
| NoSQL injection | `stripOperators` removes `$` and dotted keys from bodies; `textFields` forces strings on auth fields; Express 5 parses query strings without nested objects; all queries go through Mongoose (no string-built queries) |
| XSS | React escapes output; no `dangerouslySetInnerHTML` with user content; every stored link (assignments, materials, live-class and recording links, ads, teacher profiles) is validated as http(s) on the server |
| Command injection | No `exec` / `spawn` with user input anywhere in the back-end |
| File uploads | MIME + extension allowlists, size limits per type, random UUID file names, `path.basename` on downloads, documents and videos served only through authorized routes with `nosniff` |
| CORS | No CORS middleware: browsers refuse cross-origin reads of the API. The live-room WebSocket checks the Origin |
| Cookies | `access_token` is `HttpOnly`, `SameSite=Lax`, `Secure` in production, cleared with the same options |
| Secrets in git | `.env` has never been committed (checked the whole history); `.gitignore` covers `.env` and `.env.*`; no keys in the source |
| Errors and logs | The final error handler never sends stack traces; `serverError` hides details in production; passwords, codes and tokens are not logged (the only exception: in development **without** email settings, the reset link is printed to the console so the flow can be tested; never in production) |
| Debug mode | Production is selected by `NODE_ENV=production`; the server refuses to start in production with missing or example secrets |

## What you need to do

1. **Set `TRUST_PROXY=1`** in the server's `.env` when Nginx, Cloudflare, Render or Railway sits in front of the
   Node server (the normal setup). Then `pm2 restart samaale`. `npm run check-env` now warns when it is empty.
2. **Turn on the https redirect** after the certificate works (`sudo certbot --nginx …` from `DEPLOYMENT.md`):
   set `FORCE_HTTPS=true` (only together with `TRUST_PROXY`), restart, and check that `http://your-domain` sends you
   to `https://`. HSTS is sent automatically once the site is served over https.
3. **Check the admin levels.** The default rules are in `back-end/config/adminAccess.js` (standard: day-to-day
   work; elevated: + payments, fees, teachers, salaries, ads; super admin: + finance, legal, settings, admin levels).
   Change the table if you want other rules, and make sure your own account is `super_admin`. Super admins change
   other admins' levels in Admin → Users.
4. **Database user and network (MongoDB Atlas):**
   - Database Access → Add New Database User → password authentication → *Built-in role*: `readWrite` on the
     `samaale-academy` database only (not `atlasAdmin`). Put that user in `MONGODB_URI`.
   - Network Access → allow only your server's public IP (remove `0.0.0.0/0`).
   - On a self-hosted MongoDB: enable authorization, create the same `readWrite` user, and bind MongoDB to
     `127.0.0.1` (never expose port 27017).
5. **Backups and alerts:** schedule `npm run backup` daily with cron, copy the backups off the server, test one
   restore, back up `back-end/uploads` and `VIDEO_STORAGE_DIR` too, and set `ALERT_WEBHOOK_URL` (all in
   `DEPLOYMENT.md` sections 6–7).
6. **First super admin:** after `npm run create-super-admin`, clear the command from your shell history
   (`history -d <number>` or `history -c`), or sign in and change the password in Settings.
7. ✅ **Sign-up enumeration:** decided to keep the message. (Was: keep the "Email already exists" message (friendlier, and limited to 5 tries per 15
   minutes) or tell me to change sign-up so it always says "check your email" and emails existing owners a notice instead.)
8. ✅ **`.env` cleaned up** (one copy of each setting). Still: use a different `JWT_SECRET` in production than
   in development. Changing `JWT_SECRET` signs everyone out, which is fine before launch.
9. ✅ **Dev tools:** `npm audit` is clean. When nodemon and eslint ship with `minimatch` 11 themselves, the
    `overrides` entry in both `package.json` files can be removed.
10. **Production secrets** (put them only in the server's `.env` or the host's environment page, never in git):
    - `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
    - Email: either `EMAIL` + `EMAIL_PASSWORD` (a Gmail App Password: Google Account → Security → 2-Step
      Verification → App passwords), or a provider's `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` with
      `EMAIL` as the sender (for a custom domain, also add the provider's SPF and DKIM DNS records so emails are not
      marked as spam). Password reset links are only sent when email works.
    - `WAAFIPAY_*` keys and `WAAFIPAY_ENV=production` for real card payments; `GEMINI_API_KEY` for the assistant.
    - Run `npm run check-env` on the server; it must show no ✗.

## Re-running the checks

```bash
npm audit --omit=dev                 # back-end packages used in production
npm audit --prefix front-end         # website tooling
npm run check-env                    # settings
```
