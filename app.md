# Samaale Academy

## What it is and who it is for

Samaale Academy is a bilingual (Somali / English) online coding school. It runs two programs on one website:

- **Self-paced courses** (called "Offline" in the code): video courses that the academy creates in the dashboard
  (Offline → Courses: sections, lessons, videos, price), reviewed and published by an admin. Learners get access
  through a free 7-day trial or a paid plan (day, weekly, bi-weekly, monthly, yearly), or by buying single courses.
- **Live courses** (called "Online" in the code): cohort courses with applications, monthly course fees, live
  classes, lessons with quizzes and assignments, attendance, grades, accountability notes and reports.

It is built for learners in Somalia and the diaspora (mobile-money payments such as EVC Plus, Zaad and Sahal, a
low-bandwidth video player, Somali translations), and for the academy's teachers and staff who run it.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, i18next (Somali / English), lucide-react icons, mediasoup-client (live room) |
| Backend | Node.js 20.19+ / 22, Express 5, Mongoose 9, JSON Web Tokens, bcrypt, Nodemailer, Multer, ws + mediasoup (live video), Anthropic SDK (AI assistant) |
| Database | MongoDB 7+ (MongoDB Atlas recommended) |
| Payments | Mobile money (an admin confirms each transfer) and card payments through the WaafiPay hosted page |
| Hosting | One Node.js process serves the API, the built website and uploads. A VPS with Nginx + PM2 + Let's Encrypt is recommended (see `DEPLOYMENT.md`), because the server stores videos on disk and the live room needs open UDP ports |

## Folder structure

```
samaale-academy/
├── back-end/
│   ├── server.js          Express app: security middleware, API routes, the built website, error handler, startup
│   ├── config/            Settings and static data: database, email, uploads, plans and prices, WaafiPay, admin access levels,
│   │                      AI assistant prompt, academic lists, legal page defaults, environment check
│   ├── controllers/       Request handlers, one file per area (auth, admin, subscription, online*, offline*, …)
│   ├── routers/           URL → middleware → controller wiring. Each route's role checks are set here
│   ├── middleware/        auth.middleware.js (session, role and program checks) and security.js
│   │                      (headers, CSP, CSRF origin check, rate limits, account lockout, input clean-up)
│   ├── models/            Mongoose schemas (users, sessions, OTP codes, password resets, courses, payments…)
│   ├── utils/             Shared helpers: sessions, OTP codes, password rules, notifications, background jobs, i18n
│   ├── live/              WebSocket signalling and the mediasoup media server for the built-in live room
│   ├── scripts/           check-env.js, create-super-admin.js and backup.js
│   ├── tests/             API tests (node --test): auth, access levels, payments, forum, security
│   └── uploads/           Uploaded avatars, documents, lesson files and course images (not in git)
├── front-end/
│   ├── public/            Static files: brand images, course logos, the React.js course videos (not in git)
│   ├── scripts/           Translation checker (check-somali.mjs)
│   └── src/
│       ├── authentication/  Sign in, sign up, forgot / reset password, edit profile
│       ├── admin/           Admin dashboard, approvals, users, payments, finance, inbox, ads, legal editor
│       ├── offline/         Self-paced side: catalog, course editor, lesson player, video uploads, dashboards
│       ├── online/          Live-course side: catalog, applications, classroom, live room, forum, lessons, attendance,
│       │                    fees, teachers, payroll, reports, settings
│       ├── billing/         Checkout, plan page, card-payment return, certificates
│       ├── public/          Home, catalog, pricing, instructors, about, certificate check, 404
│       ├── settings/        Account settings (profile, language, devices)
│       ├── need-help/       Help centre and contact form
│       ├── legal/           Privacy policy and terms pages
│       ├── components/      Shared UI: layout, navbar, FormKit form controls, route guards, AI assistant widget
│       ├── context/         React contexts: API + signed-in user, roles/permissions, subscription, progress, theme
│       ├── i18n/            Translations (the English text is the key; Somali in locales/so)
│       └── utils/           Formatting, roles, payment helpers, session events
├── .github/workflows/     CI: tests, lint, build, translation checks and audit on every push
├── ecosystem.config.cjs   PM2 settings for the production server
├── DEPLOYMENT.md          How to put the site online
├── SECURITY.md            Security audit and what still needs doing
├── chunks.md              The system split into parts to work on one at a time
└── .env.example           Every setting the server reads (copy to .env)
```

## Main features

- **Accounts:** student self sign-up with an emailed 6-digit code; admin sign-up with an invitation code and
  super-admin approval; teachers are created by the academy. Sign in with a password or an emailed code, admin
  two-factor codes, "keep me signed in", device list and remote sign-out, device limit per account, forgot password.
- **Self-paced learning:** course catalog, lesson players with progress, notes, uploaded lesson videos (teachers
  upload, admins approve), plans and trials, single-course purchases, certificates with public verification.
- **Live courses:** course pages and applications, application review, monthly course fees (mobile money or card),
  classroom with lessons, quizzes and assignments, a discussion forum per course, live classes (built-in room or
  Zoom / Meet link), attendance,
  grading, accountability notes, student and teacher reports, teacher payroll, CSV exports.
- **Administration:** approvals, user management and suspension, payment review, finance report with audit log,
  contact inbox, ads, legal page editor, platform settings (prices, payment numbers, device limits).
- **Everyone:** notifications (in-app and email), Somali / English switch, light / dark theme, Samaale AI assistant
  (Claude), help centre.
- **Background jobs (hourly):** plan-ending reminders, monthly report notices, course-fee due dates and reminders,
  live-class reminders, clean-up of unused uploads.

## User roles

| Role | What they can do |
|---|---|
| Visitor | Browse courses, pricing, instructors; verify a certificate; use the AI assistant; contact the academy |
| Student | Learn self-paced courses (trial or plan), apply to live courses, pay fees, attend classes, submit work, see reports and certificates |
| Teacher | Works on one side: **online** teachers manage their live courses, lessons, live classes, attendance and grades; **offline** teachers create self-paced courses and upload lesson videos. Teachers only see students enrolled in their own courses |
| Admin | Works across both sides within their **access level**: standard (approvals, users, inbox, courses, applications, students, reports), elevated (+ payments, course fees, teachers, salaries, ads) |
| Super admin | Everything, plus finance, legal pages, platform settings, approving admins, changing admins' status and levels, invitation codes and the admin sign-in log |

The levels are defined in one table, `back-end/config/adminAccess.js`: the server checks it on every admin route and
the website hides what a level cannot open. Admins without a level count as standard.

## How authentication works

1. **Sign in** (`POST /api/auth/sign_in`): the email or username and the password are checked with bcrypt
   (cost 12). Wrong email, wrong password and wrong role all get the same answer, "Invalid email or password",
   and take the same time. After 10 failures for one account name in 15 minutes, that name is locked for 15 minutes
   (counts are kept in MongoDB, so they hold across restarts and server processes).
2. **Session:** the server creates a session record (device, address, expiry) and puts its id inside a JWT
   (HS256, 1 day, or 30 days with "keep me signed in"). The JWT is only ever sent in the `access_token`
   cookie: `HttpOnly`, `SameSite=Lax`, and `Secure` in production. Page scripts cannot read it.
3. **Every protected request** (`verifyToken`) checks the JWT signature and expiry **and** that the session
   record is still open. Ending a session in the database signs that device out at once. `requireRoles`,
   `requireAdmin`, `requireSuperAdmin` and `requireProgram` then check the account's role and status from the
   database, `requireArea` checks an admin's access level, and controllers filter data by the signed-in account
   (no access to other people's records).
4. **Admins** get a second step: a 6-digit code emailed to them, valid 10 minutes, 5 attempts.
5. **Sign out** ends the session record and clears the cookie; the browser forgets its saved copy of the user.
   Sessions also end on password change or reset, suspension, the device limit, removal from the devices list,
   or inactivity (optional setting).
6. **Forgot password:** the person enters their email and always sees the same message. If the account exists,
   a link with a 256-bit random token is emailed; only its SHA-256 hash is stored. The link expires after 30
   minutes, works once, and only the newest link works. Setting the new password signs out every device and
   emails a "your password was changed" notice.
7. **CSRF:** besides `SameSite=Lax`, every request that changes data must come from the site's own origin.

## Environment variables

Names only. See `.env.example` for what each one means; check them with `npm run check-env`.

| Group | Variables |
|---|---|
| Server | `PORT`, `NODE_ENV`, `APP_URL`, `TRUST_PROXY`, `ALLOWED_ORIGINS`, `FORCE_HTTPS` |
| Database and sign-in | `MONGODB_URI`, `JWT_SECRET` |
| Email | `EMAIL`, `EMAIL_PASSWORD`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `CONTACT_EMAIL` |
| Accounts | `STUDENT_EMAIL_DOMAIN`, `TEACHER_EMAIL_DOMAIN`, `ADMIN_EMAIL_DOMAIN`, `ADMIN_INVITE_CODES`, `MAX_DEVICES` |
| Payments | `PAYMENT_EVC_NUMBER`, `PAYMENT_ZAAD_NUMBER`, `PAYMENT_SAHAL_NUMBER`, `PAYMENT_ACCOUNT_NAME`, `WAAFIPAY_MERCHANT_UID`, `WAAFIPAY_STORE_ID`, `WAAFIPAY_HPP_KEY`, `WAAFIPAY_ENV`, `WAAFIPAY_CARD_METHOD` |
| Site contact | `SITE_EMAIL`, `SITE_WHATSAPP` |
| AI assistant | `ANTHROPIC_API_KEY` |
| Videos | `VIDEO_STORAGE_DIR` |
| Live classes | `LIVE_ANNOUNCED_IP`, `LIVE_MIN_PORT`, `LIVE_MAX_PORT`, `LIVE_MAX_VIEWERS`, `LIVE_TURN_URLS`, `LIVE_TURN_SECRET`, `LIVE_TURN_USERNAME`, `LIVE_TURN_CREDENTIAL` |
| Operations | `ALERT_WEBHOOK_URL`, `BACKUP_DIR`, `BACKUP_KEEP`, `RATE_LIMIT_LOCAL` (development), `TEST_MONGODB_URI` (tests) |

## Install, run and deploy

**Local development** (needs Node.js 20.19+ or 22 and MongoDB running locally or on Atlas):

```bash
npm install                      # back-end packages (project root)
npm install --prefix front-end   # front-end packages
cp .env.example .env             # then fill in MONGODB_URI, JWT_SECRET and the email settings
npm run check-env
npm run dev                      # API on http://localhost:4000 (restarts on changes)
npm run dev --prefix front-end   # website on http://localhost:5173 (proxies /api to port 4000)
npm run create-super-admin -- you@example.com "Your Name" "AStrongPassword1"
npm run samples:add              # 8 sample Online + 4 sample self-paced courses (npm run samples:remove deletes them)
npm run turn:check               # checks the TURN relay in .env (live classes)
npm run live:loadtest -- --viewers 20   # a real class in the live room with N simulated students
npm test                         # 64 automated tests against a throwaway database (needs MongoDB)
npm run lint                     # website lint
```

Without email settings in development, the 6-digit codes and password reset links are printed in the server
console instead of emailed, so every sign-in path can be tried locally.

**Production:** follow `DEPLOYMENT.md`. In short: `NODE_ENV=production`, fill every required setting, `npm run build`,
run it with PM2 (`pm2 start ecosystem.config.cjs`) behind Nginx with HTTPS, set `TRUST_PROXY=1` (and then `FORCE_HTTPS=true`), keep uploads
and videos on a persistent disk, and open UDP/TCP 40000–40499 for the live room. Health check: `GET /api/health`.

## Current status

**Finished**
- Sign up, sign in (password or email code), admin 2FA, sessions and device management, forgot / reset password
- Admin access levels enforced on the server, with menus and pages that follow them
- Self-paced courses: created in the dashboard (no fixed courses in the code), lesson player with progress, video upload and approval
- Plans, trials, course purchases, mobile-money and WaafiPay card payments, certificates and verification
- Live courses end to end: applications, fees, classroom, lessons, quizzes, assignments, live room (with optional
  TURN relay), attendance, reports, payroll, and a discussion forum for each course
- Admin area, notifications, branded HTML emails, Somali / English (every text translated), dark mode,
  AI assistant, help centre, legal pages, sitemap
- Security hardening (see `SECURITY.md`), request limits and lockouts stored in MongoDB
- 59 automated API tests (`npm test`) and a GitHub Actions pipeline (tests, lint, build, translations, audit)
- Operations: PM2 config, backup script, error alerts to a chat webhook, deployment guide with restore and monitoring steps

**Needs your action or content** (no code work left; see `chunks.md`)
- Server settings and services: `TRUST_PROXY`, `FORCE_HTTPS`, database user, backup cron, uptime monitor, alert webhook, TURN server
- WaafiPay production keys and a real-money test
- A native-speaker review of the Somali texts added in November 2026
- The self-paced courses themselves: none ship with the code, so create and publish them in Offline → Courses

**Not built yet** (waiting for your decisions)
- Automatic mobile-money confirmation (needs API access from a provider)
- Refunds, and discount or referral codes (need your rules)
- Optional 2FA for students and teachers, and an authenticator-app option for admins
- Browser (end-to-end UI) tests

`user.permissions` and `rbac.context.jsx` only change what the website shows; the server's rules for admins are the
access levels in `back-end/config/adminAccess.js`.

## Future direction

The platform is complete and tested; the next steps are launch, then growth.

1. **Launch:** do the `SECURITY.md` actions and `DEPLOYMENT.md` checklist, push to GitHub so CI runs on every change.
2. **Payments:** a WaafiPay production test, then automatic mobile-money confirmation once a provider gives API
   access; refunds and discount / referral codes.
3. **Scale:** move videos to object storage with a CDN (for example S3 / R2 with signed URLs) to cut server bandwidth;
   a bigger server or a second media worker for large live classes.
4. **More learning value:** publish the self-paced courses; learning paths across courses; quizzes in self-paced courses;
   an installable PWA with downloadable lessons for low-connectivity learners.
5. **Growth:** email / WhatsApp campaigns for trial users, certificates shared to LinkedIn, a referral programme.
6. **Quality:** browser tests for the main journeys (sign-up, checkout, classroom) with Playwright.
