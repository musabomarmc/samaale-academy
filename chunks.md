# Samaale Academy — work chunks

**Total: 18 chunks** · ✅ Done: 15 · ⚠️ Needs your action or content: 3 · ❌ Not started: 0

Each chunk is a part of the system that can be worked on by itself. Paths are relative to the project root;
`be/` = `back-end/`, `fe/` = `front-end/src/`. Last updated 11 November 2026.

The remaining ⚠️ items have no code work left that can be done without you: they need your server, your
payment-provider account, course content, or a native Somali speaker.

| # | Chunk | Status | Priority | What is left |
|---|---|---|---|---|
| 1 | Authentication & accounts | ✅ | High | — |
| 2 | Authorization & admin levels | ✅ | High | Adjust the level table if you want different rules |
| 3 | Security middleware & configuration | ⚠️ | High | Your server settings (`SECURITY.md`) |
| 4 | Testing & CI | ✅ | High | Push to GitHub to start CI |
| 5 | Deployment, backups & monitoring | ✅ | High | Run `bash deploy/setup-server.sh` on the VPS; set `SITE_URL` on GitHub |
| 6 | Subscriptions, payments & certificates | ⚠️ | High | WaafiPay production keys; product decisions |
| 7 | Self-paced courses (Offline) | ✅ | Medium | Your own courses replace the samples |
| 8 | Live courses: catalog, applications & fees | ✅ | Medium | — |
| 9 | Live classroom: lessons, quizzes, attendance | ✅ | Medium | — |
| 10 | Live video room (mediasoup) | ✅ | Medium | Install coturn on the VPS; one real-phone test |
| 11 | Teachers, payroll, accountability & reports | ✅ | Medium | — |
| 12 | Admin area | ✅ | Medium | — |
| 13 | Notifications, email & background jobs | ✅ | Medium | — |
| 14 | Public website & legal pages | ✅ | Low | — |
| 15 | AI assistant | ✅ | Low | Runs on Google Gemini (`GEMINI_API_KEY`) |
| 16 | Languages (Somali / English) & theming | ⚠️ | Medium | Native-speaker review of the new texts |
| 17 | Community forum | ✅ | Low | — |
| 18 | Code cleanup & tech debt | ✅ | Low | — |

---

## Chunk 1 — Authentication & accounts
- **Covers:** sign up (students with an email code, admins with an invitation), sign in (password or email code),
  admin 2FA, sessions and devices, sign out, change password, forgot / reset password by email link, profile, account deletion.
- **Files:** `be/controllers/auth.controller.js`, `be/routers/auth.router.js`, `be/middleware/auth.middleware.js`,
  `be/utils/sessions.js`, `otp.js`, `signupValidation.js`, models `auth`, `session`, `otp`, `passwordReset`, `invite`,
  `loginLog`; `fe/authentication/*`, `fe/context/api.context.jsx`.
- **Status:** ✅ Done. Covered by `be/tests/auth.test.js`.
- **Notes:** in development without email settings, codes and reset links are printed in the server console.
  Possible later additions: optional 2FA for students and teachers, an authenticator app for admins.
- **Depends on:** 13.

## Chunk 2 — Authorization & admin levels
- **Covers:** admin access levels enforced on the server, menus and pages hidden by level, super admins change
  an admin's level from Admin → Users.
- **Files:** `be/config/adminAccess.js` (**the table to edit**), `requireArea` in `be/middleware/auth.middleware.js`,
  all `be/routers/*.js`, `set_access_level` in `be/controllers/admin.controller.js`; `fe/utils/roles.js` (`adminCan`),
  `fe/components/ProtectedRoute.jsx` (`AdminArea`), `fe/components/Navbar.jsx`, `fe/online/onlineSections.js`,
  `fe/offline/offlineSections.js`, `fe/admin/AdminUsers.jsx`.
- **Status:** ✅ Done. Covered by `be/tests/access.test.js` (each level checked against 15 protected areas).
- **Default rules:** standard = approvals, users, inbox, courses, applications, students, accountability, reports ·
  elevated = + payment review, course fees, teachers, salaries, advertising · super admin = + finance, legal pages,
  settings, admin levels, invitations, sign-in log. Admins with no level count as standard.
- **Your check:** make sure your own account is `super_admin` (it is if it was made with `npm run create-super-admin`).
- **Depends on:** 1.

## Chunk 3 — Security middleware & configuration
- **Covers:** headers and CSP, CSRF origin check, https redirect, request limits and account lockout (now stored in
  MongoDB, shared by every process and kept across restarts), input clean-up, environment check.
- **Files:** `be/middleware/security.js`, `be/server.js`, `be/config/env.js`, `.env.example`.
- **Status:** ⚠️ Code done; `.env` cleaned up and `npm audit` at 0 (11 Nov 2026). **Your server settings remain** —
  `TRUST_PROXY=1`, `FORCE_HTTPS=true`, the database user and network access (see "What you need to do" in `SECURITY.md`).
- **Depends on:** 5.

## Chunk 4 — Testing & CI
- **Covers:** 59 automated tests in `be/tests/` (auth, access levels and IDOR, payments, forum, security headers /
  CSRF / limits / sitemap, email HTML), run against a real server and a throwaway MongoDB database each.
  `.github/workflows/ci.yml` runs the tests, the website lint and build, the translation checks and
  `npm audit` on every push and pull request.
- **Run locally:** `npm test` (needs MongoDB on `127.0.0.1:27017`, or set `TEST_MONGODB_URI`).
- **Status:** ✅ Done. CI starts on your next push to GitHub.
- **Later:** browser tests (Playwright) for the main pages, once the UI settles.

## Chunk 5 — Deployment, backups & monitoring
- **Covers:** `ecosystem.config.cjs` (PM2), `deploy/setup-server.sh` (one command on the VPS: installs mongodump,
  makes a first backup, turns on PM2 log rotation, adds the cron jobs, sends a test alert), `npm run backup`
  (database, with retention), daily rsync of uploads and videos, optional copy off the server with rclone
  (`BACKUP_REMOTE`), `npm run health:check` every 5 min (site + database, https certificate, disk space, backup age),
  `npm run alert:test`, error alerts from the running server, and `.github/workflows/uptime.yml` (outside monitor from
  GitHub every 10 min, so a dead server is noticed too). Guide: `DEPLOYMENT.md` sections 6–7.
- **Status:** ✅ Done. Tested here: the health check alerts once when the site goes down, stays quiet while it is
  still down, alerts once when it is back, warns about a missing backup; a failed backup alerts exactly once;
  `alert:test` delivers; the workflow files parse. The shell script was syntax-checked; it runs on Ubuntu only.
- **Needs you (about 10 minutes):** create the chat webhook and put it in `.env` as `ALERT_WEBHOOK_URL`; run
  `bash deploy/setup-server.sh` on the VPS; on GitHub set the `SITE_URL` variable and `ALERT_WEBHOOK_URL` secret, then
  run the Uptime workflow once; test one restore (`DEPLOYMENT.md` section 6).
- **Depends on:** 3.

## Chunk 6 — Subscriptions, payments & certificates
- **Covers:** trials, plans, single-course purchases, mobile-money claims (admin confirms), WaafiPay card payments,
  payment review, certificates and verification.
- **Files:** `be/controllers/subscription.controller.js`, `coursePurchase.controller.js`, `be/config/plans.js`,
  `waafipay.js`, `be/utils/payments.js`; `fe/billing/*`, `fe/public/Pricing.jsx`.
- **Status:** ⚠️ Code works and is covered by `be/tests/payments.test.js` (trial once, request → confirm → active,
  claim validation, duplicate payments refused, no cancelling other people's requests, standard admins blocked).
- **Needs you:**
  - WaafiPay production keys and one real-money card test (`WAAFIPAY_ENV=production`).
  - Automatic mobile-money confirmation needs API access from Hormuud / Telesom / Golis (or a WaafiPay mobile-money
    integration). Tell me which one you can get, and I will build it.
  - Refunds and discount / referral codes are product decisions (who may refund, how much, what codes give):
    tell me the rules and I will add them.

## Chunk 7 — Self-paced courses (Offline)
- **Covers:** courses created in Offline → Courses (sections, lessons, price, cover), the lesson player (`/learn/<slug>`), video upload and approval. The four built-in courses and the "coming soon" placeholders were removed in November 2026; every course is now made in the dashboard.
- **Status:** ✅ Done. `npm run samples:add` publishes 4 sample self-paced courses with written lessons (HTML & CSS
  Basics, JavaScript Fundamentals, Git & GitHub Essentials, UI Design Basics: 22 lessons with notes and code), so the
  catalog, the lesson player, progress and certificates can be tried end to end; their content is in
  `be/scripts/sampleSelfPaced.js`. `npm run samples:remove` deletes them (and refuses if someone bought one).
- **Your courses:** create them in Offline → Courses → Create a new course, upload the videos, publish, then remove
  the samples. Using the old slugs (`javascript`, `reactjs`, `react-native`, `nodejs`) keeps learners' earlier
  progress, purchases and certificates attached to the new courses.
- **Depends on:** 6.

## Chunks 8, 9, 11, 12 — Live courses, classroom, teachers, admin area
- **Status:** ✅ Done. Admin pages now follow the access levels (chunk 2). See `app.md` for features and files.

## Chunk 10 — Live video room (mediasoup)
- **Covers:** the built-in live classroom, plus Zoom / Meet links as an alternative.
- **Files:** `be/live/liveServer.js`, `be/controllers/onlineLive.controller.js`; `fe/online/LiveRoom.jsx`, `useLiveRoom.js`.
- **Status:** ✅ Done.
  - **TURN:** the room hands each person 12-hour TURN credentials (`LIVE_TURN_URLS` + `LIVE_TURN_SECRET`); a ready
    coturn config is in `deploy/coturn/turnserver.conf`; `npm run turn:check` proves the relay works with those
    credentials (UDP, TCP and TLS; reports wrong secret, closed port and open relay). Its TURN client
    (`be/utils/turnClient.js`) is tested against a test TURN server and was checked against a real public STUN server.
  - **Load test:** `npm run live:loadtest -- --viewers 20 --minutes 3 [--screen]` runs a real class (fake camera,
    headless Chrome per student, throwaway database) and reports video received, join time, frame rate, server CPU and
    memory, and whether the test computer itself was the limit.
  - **Measured** on the development laptop (8 cores), 20 students: 20/20 received and kept receiving video; the server
    used ~25 % of one core (peak 32 %) and ~140 MB; the laptop was 99 % busy with the 21 browsers (that slowed the joins).
- **Needs you on the VPS:** install coturn with the config and run `npm run turn:check`; run the load test there;
  then one 10-minute class with real phones on mobile data (`DEPLOYMENT.md` section 8).

## Chunk 13 — Notifications, email & background jobs
- **Status:** ✅ Done. Emails now have a branded HTML version (plain text kept as fallback; links on their own
  line become buttons); any SMTP provider works through `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS`.

## Chunk 14 — Public website & legal pages
- **Status:** ✅ Done. `/sitemap.xml` (public pages, catalog categories, published live courses, cached 1 hour) and
  `/robots.txt` with the sitemap address. After launch, submit `https://your-domain/sitemap.xml` in Google Search Console.

## Chunk 15 — AI assistant
- **Status:** ✅ Done. Runs on Google Gemini (`gemini-3.5-flash`) via `GEMINI_API_KEY`.

## Chunk 16 — Languages (Somali / English) & theming
- **Status:** ⚠️ Every text now has a Somali translation (site: 0 missing). **Needs you:** a native speaker should review the
  ~240 texts added in this round (finance report, forgot / reset password, forum, admin levels, password strength).
  They are in `fe/i18n/locales/so/online.json`.

## Chunk 17 — Community forum
- **Covers:** a discussion board for each live course: topics, replies, search, filters, edit / remove, pin / close,
  "mark as answer", notifications to teachers and participants. Open to enrolled students with the fee paid,
  the course's teachers and admins.
- **Files:** `be/controllers/onlineForum.controller.js`, routes in `be/routers/online.router.js`, `fe/online/Forum.jsx`,
  menu entries in `fe/online/onlineSections.js`.
- **Status:** ✅ Done. Covered by `be/tests/forum.test.js`.

## Chunk 18 — Code cleanup & tech debt
- **Status:** ✅ Done. Removed the unused `front-end/src/pages/offline/` copy, the stray `query` file, the empty
  `sub-admin` folder (standard admins now fill that role) and the old reset-code fields from the user model.
  Remaining `npm audit` notes are in dev tools only (nodemon, eslint).

---

## Recommended roadmap

1. **Push to GitHub** so CI runs, then keep every change green.
2. **Launch checklist** (chunks 3 and 5): `SECURITY.md` actions, then `bash deploy/setup-server.sh`, the GitHub uptime monitor and one restore test.
3. **Payments** (chunk 6): WaafiPay production test; then tell me which mobile-money API you can get, and the
   rules for refunds and discount codes.
4. **Live room** (chunk 10): coturn + `npm run turn:check` on the VPS, `npm run live:loadtest` there, then one real-phone class.
5. **Somali review** (chunk 16), and your own self-paced courses in place of the samples (chunk 7).
