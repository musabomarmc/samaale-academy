# Deploying Samaale Academy

> Step-by-step version for running the live server (updates, setup from zero, backups, what to keep private): **SERVER-GUIDE.md**.

One Node.js server runs everything: the API, the built website (`front-end/dist`) and the uploaded files.
It needs **MongoDB** and a **disk that keeps its files** between restarts (uploads and lesson videos are stored on disk).
Lesson videos live outside the project directory and are only streamed from authenticated API routes.

## 1. What you need

| | |
|---|---|
| Server | Node.js 22 (or 20.19+), 2 GB RAM, enough disk for the lesson videos |
| Database | MongoDB 7+ — [MongoDB Atlas](https://www.mongodb.com/atlas) is the easiest |
| Domain | e.g. `samaaleacademy.com`, served over **https** |
| Email | a Gmail address with an [App Password](https://myaccount.google.com/apppasswords) |
| Optional | WaafiPay merchant keys (card payments), an Anthropic API key (AI assistant) |

A VPS (DigitalOcean, Hetzner, Contabo…) is recommended because of the large video files. Hosts with a temporary
filesystem (Render/Railway without a disk, Vercel, Netlify) would lose every upload on each deploy.

## 2. Settings

Copy `.env.example` to `.env` on the server and fill it in. Required for production:

| Setting | Value |
|---|---|
| `NODE_ENV` | `production` |
| `APP_URL` | `https://samaaleacademy.com` (no trailing slash) |
| `MONGODB_URI` | your Atlas connection string |
| `JWT_SECRET` | 32+ random characters: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `EMAIL`, `EMAIL_PASSWORD` | Gmail address and App Password — or `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` for another provider |
| `TRUST_PROXY` | `1` when Nginx (or the host's proxy) is in front of the server |
| `FORCE_HTTPS` | `true` once https works (sends http visitors to https; needs `TRUST_PROXY`) |
| `VIDEO_STORAGE_DIR` | A private, persistent folder outside the project, e.g. `/var/data/samaale-videos` |

Live classes inside the website (the "Samaale live room"): set `LIVE_ANNOUNCED_IP` to the server's **public IP address** and open
**UDP and TCP ports 40000–40499** in the firewall (`sudo ufw allow 40000:40499/udp && sudo ufw allow 40000:40499/tcp`), because
the video travels directly between the browsers and the server, not through Nginx. Only the signalling (`/ws/live`) goes through Nginx,
so add `proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade";` to the `location /` block below.
Render, Railway and similar hosts do not open UDP ports: use a VPS for live classes (or a Zoom / Meet link for those classes).

Card payments: `WAAFIPAY_MERCHANT_UID`, `WAAFIPAY_STORE_ID`, `WAAFIPAY_HPP_KEY`, and `WAAFIPAY_ENV=production` for real money.
AI assistant: `GEMINI_API_KEY`. Check everything with:

```bash
npm run check-env
```

It lists what is missing (✗ must be fixed, ! is optional). The server refuses to start while a ✗ remains.

## 3. Install on a VPS (Ubuntu)

```bash
# Node.js 22 and PM2
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs nginx
sudo npm install -g pm2

# The project (git clone, or copy the folder without node_modules and dist)
cd /var/www/samaale-academy
cp .env.example .env && nano .env      # fill in the settings above
npm run check-env
npm run build                          # installs packages and builds the website
pm2 start ecosystem.config.cjs          # one process, logs in logs/ (see ecosystem.config.cjs)
pm2 save && pm2 startup                # restart automatically after a reboot

# The first super admin
npm run create-super-admin -- you@example.com "Your Name" "AStrongPassword1"
```

Uploaded lesson videos are private: create the configured storage directory on the persistent disk and, when migrating
an existing installation, copy `front-end/public/videos/` into it once before restarting the server:

```bash
mkdir -p /var/data/samaale-videos
rsync -avP front-end/public/videos/ /var/data/samaale-videos/
```

Set `VIDEO_STORAGE_DIR=/var/data/samaale-videos` in `.env`. After confirming playback through the signed-in website,
remove the old `front-end/public/videos` copy from the server so it is no longer exposed by the frontend dev server.

### Nginx (https, large uploads)

`/etc/nginx/sites-available/samaale`:

```nginx
# in the http { } block of /etc/nginx/nginx.conf:  limit_conn_zone $binary_remote_addr zone=per_address:10m;
server {
    server_name samaaleacademy.com www.samaaleacademy.com;

    # lesson videos and materials (program installers up to MATERIAL_LIMIT_MB, default 4 GB)
    client_max_body_size 5g;
    proxy_request_buffering off;
    # a client that stops sending for 60 s is dropped; at most 20 open connections per address
    client_body_timeout 60s;
    client_header_timeout 30s;
    limit_conn per_address 20;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/samaale /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx && sudo certbot --nginx -d samaaleacademy.com -d www.samaaleacademy.com
```

Set `TRUST_PROXY=1`, `HOST=127.0.0.1` and (once the certificate works) `FORCE_HTTPS=true` in `.env`, then run `pm2 restart samaale`.

## 4. Render / Railway (alternative)

- Build command: `npm run build` · Start command: `npm start` · Health check: `/api/health`
- Add a **persistent disk** for uploads and lesson videos: mount it at `/var/data`, keep uploads at
  `back-end/uploads`, and set `VIDEO_STORAGE_DIR=/var/data/samaale-videos`.
- Set the settings from step 2 in the host's environment page, with `TRUST_PROXY=1`.

## 5. Before going live

- [ ] Sample Online courses removed (`npm run samples:remove`) if you added them with `npm run samples:add`
- [ ] `npm run check-env` shows no ✗ (and `WAAFIPAY_ENV=production` if you take card payments)
- [ ] `https://your-domain/api/health` answers `{"success":true,"status":"ok"}`
- [ ] Sign up as a student: the email code arrives
- [ ] Create the super admin, sign in (the 2-step code arrives by email)
- [ ] .env: payment names and numbers (PAYMENT_METHODS and one PAYMENT_<ID>_… block each); Online → Settings: switch payment numbers on or off, plan and course prices
- [ ] Test a small mobile-money payment and confirm it in Admin → Payments
- [ ] Add the instructor photo `front-end/public/images/musabOmar.png` (the site shows initials until then)
- [ ] Compress the large lesson videos so students on mobile data can watch them, e.g.
      `ffmpeg -i in.mp4 -vf scale=-2:720 -c:v libx264 -crf 28 -preset slow -c:a aac -b:a 96k out.mp4`

### Security checklist

The application protects itself (sign-in limits, 2-step sign-in for admins, roles checked on the server, uploads
checked byte by byte, CSRF and security headers), but the server around it must be locked too:

- [ ] **Firewall:** only SSH (22), HTTP (80), HTTPS (443) and the live-class ports (40000–40499) are open:
      `sudo ufw default deny incoming && sudo ufw allow 22,80,443/tcp && sudo ufw allow 40000:40499/tcp && sudo ufw allow 40000:40499/udp && sudo ufw enable`.
      Port **27017 (MongoDB) and 4000 (the Node server) must never be open to the internet.**
- [ ] **MongoDB on the same server:** in `/etc/mongod.conf` keep `net.bindIp: 127.0.0.1` and set
      `security.authorization: enabled`; create a user with `readWrite` on `samaale-academy` only and put it in
      `MONGODB_URI=mongodb://USER:PASSWORD@127.0.0.1:27017/samaale-academy`. With **Atlas**, allow only the server's IP
      address under Network Access (never `0.0.0.0/0`).
- [ ] **HTTPS:** a certificate on nginx (Let's Encrypt `certbot --nginx`), then `TRUST_PROXY=1` and `FORCE_HTTPS=true`.
- [ ] **Secrets:** `JWT_SECRET` is a new random value made on the server (`openssl rand -hex 48`), different from any
      computer used for development; `.env` is readable only by the user that runs the app (`chmod 600 .env`).
- [ ] **SSH:** sign in with a key, `PasswordAuthentication no` in `/etc/ssh/sshd_config`.
- [ ] **nginx limits:** `client_body_timeout 60s;` and `limit_conn` per address, so slow uploads cannot tie the server up.
- [ ] **Updates:** `sudo unattended-upgrades` for Ubuntu; `npm audit` before each deploy.
- [ ] **Accounts:** the super admin uses a strong password and its own email inbox; remove test accounts.
- [ ] **Virus scanner:** `sudo apt install clamav-daemon && sudo systemctl enable --now clamav-daemon clamav-freshclam`;
      in `/etc/clamav/clamd.conf` set `StreamMaxLength 200M`; in `.env` set `CLAMAV_SOCKET=/var/run/clamav/clamd.ctl`.
      Every uploaded document, picture and lesson file is then scanned; an infected file is refused. Without a scanner,
      programs, archives and old Office files (.doc/.xls/.ppt) are refused.
- [ ] **Run the check:** `sudo bash deploy/security-check.sh https://your-domain` — read-only; every line must be PASS
      (fix each FAIL; read each WARN).
- [ ] **Restore drill (once, then every few months):** restore the newest backup into a scratch database and count users:
      `mongorestore --uri "$MONGODB_URI" --gzip --archive=/var/backups/samaale/<newest>.gz --nsFrom="samaale-academy.*" --nsTo="samaale-restore-test.*"`,
      then `mongosh "$MONGODB_URI" --eval 'db.getSiblingDB("samaale-restore-test").users.countDocuments()'`, then drop `samaale-restore-test`.

## 6. Backups and monitoring — one command

Fill these in `.env` first (all optional except the webhook, which is strongly recommended):

| Setting | Value |
|---|---|
| `ALERT_WEBHOOK_URL` | An incoming webhook: Slack (*Apps → Incoming Webhooks*), Discord (*channel → Integrations → Webhooks*) or Google Chat (*space → Apps & integrations → Webhooks*) |
| `BACKUP_DIR` | Where backups go (default `/var/backups/samaale`) |
| `BACKUP_KEEP` | How many daily database backups to keep (default 14) |
| `BACKUP_REMOTE` | An [rclone](https://rclone.org) destination for copies off the server, e.g. `r2:samaale-backups` (set it up with `rclone config`) |

Then, from the project folder on the VPS:

```bash
bash deploy/setup-server.sh
```

It is safe to run again whenever you change those settings. It:

1. installs `mongodump` (MongoDB Database Tools) and makes a first backup to prove it works;
2. turns on PM2 log rotation (20 MB per file, 14 kept);
3. adds the scheduled jobs to your crontab (between `# >>> samaale` and `# <<< samaale`, other jobs untouched):

   | When | Job | Log |
   |---|---|---|
   | daily 03:00 | database backup (`npm run backup`), keeps the newest `BACKUP_KEEP` | `logs/backup.log` |
   | daily 04:00 | uploads and private videos copied to `BACKUP_DIR/files` (rsync) | `logs/backup.log` |
   | daily 05:00 | everything copied off the server with rclone (only when `BACKUP_REMOTE` is set) | `logs/backup.log` |
   | every 5 min | health check (`npm run health:check`) | `logs/health.log` |

4. sends a test alert (`npm run alert:test`) and runs the health check once.

**What sends an alert** to `ALERT_WEBHOOK_URL`:

- server errors and crashes (from the running server; at most one per kind every 10 minutes);
- the site or its database stops answering, and again when it is back (health check, every 5 minutes);
- the https certificate expires within 14 days;
- a disk holding the project, backups or videos is 90 % full;
- the newest database backup is more than 36 hours old, or a backup fails.

No alert contains personal data: only the problem, the address and (for errors) where in the code it happened.

**Test a restore** once, into a separate database, and check that you can sign in:

```bash
mongorestore --uri "mongodb+srv://USER:PASS@cluster/samaale-restore-test" --gzip --archive=/var/backups/samaale/samaale-2026-11-11-03-00.gz --nsFrom="samaale-academy.*" --nsTo="samaale-restore-test.*"
```

On MongoDB Atlas, also turn on Cloud Backup if your plan has it.

## 7. Outside uptime monitor

The health check runs on the server, so it cannot tell you when the whole server is down. For that, something
outside must watch the site. Two options (use at least one):

- **GitHub (already in the project):** `.github/workflows/uptime.yml` checks the site every 10 minutes from
  GitHub's servers. In the repository: *Settings → Secrets and variables → Actions* → *Variables*: `SITE_URL` =
  `https://samaaleacademy.com`; *Secrets*: `ALERT_WEBHOOK_URL` = the same webhook. Then *Actions → Uptime → Run
  workflow* once to try it. When the site is down, the webhook gets the alert and GitHub emails you that the run failed.
- **UptimeRobot (free):** a new HTTP(s) monitor for `https://your-domain/api/health`, every 5 minutes, with email
  or app notifications.

**Logs:** `pm2 logs samaale` for the server, `logs/health.log` and `logs/backup.log` for the scheduled jobs.

## 8. Live classes: TURN relay and load test

### TURN relay (for learners on strict networks)

Some mobile and office networks block the direct UDP/TCP connection to the live room. A TURN relay fixes that.
On the same VPS:

```bash
sudo apt install -y coturn
sudo cp deploy/coturn/turnserver.conf /etc/turnserver.conf
sudo nano /etc/turnserver.conf          # fill in every <…>: public IP, domain, a long random secret
sudo setfacl -R -m u:turnserver:rX /etc/letsencrypt/live /etc/letsencrypt/archive   # lets coturn read the certificate
sudo sed -i 's/^#TURNSERVER_ENABLED=1/TURNSERVER_ENABLED=1/' /etc/default/coturn
sudo systemctl enable --now coturn
sudo ufw allow 3478 && sudo ufw allow 5349 && sudo ufw allow 49160:49200/udp
```

Then in `.env`:

```
LIVE_TURN_URLS=turn:samaaleacademy.com:3478,turns:samaaleacademy.com:5349
LIVE_TURN_SECRET=<the same secret as static-auth-secret>
```

Check it, then restart:

```bash
npm run turn:check      # ✓ for each address: the relay works with the credentials the website gives learners
pm2 restart samaale
```

`turn:check` reports a wrong secret, a closed port, a missing certificate (for `turns:`) and an open relay
(one that works without a password) separately, so the message says what to fix.

### Load test

`npm run live:loadtest` runs a real class in the live room: one teacher sending a (fake) camera and microphone and
N students watching, each in its own headless Chrome. It uses a throwaway database and its own ports, so it never
touches real data, and reports whether every student got video, how fast, the frame rate, and the CPU and memory
of the server and its media workers.

```bash
npm run live:loadtest -- --viewers 20 --minutes 3
npm run live:loadtest -- --viewers 40 --minutes 5 --screen   # teacher also shares the screen
```

On the VPS it needs Chrome: `sudo apt install -y chromium` (or set `CHROME_PATH`). Run it before term starts and
whenever classes get bigger. The browsers run on the same machine as the server, so the numbers are on the safe
side; when the report says the *test computer* was the limit, use fewer students per run.

Measured on the development laptop (8 cores), 20 students, camera + microphone: **20/20 received and kept
receiving video**, the server used about **25 % of one core** (peak 32 %) and **~140 MB** of memory; the laptop
itself was 99 % busy running the 21 browsers, which is what slowed the joins.

**Then one real test:** a teacher and a few real phones on mobile data (Hormuud, Telesom, Golis), including one on a
network that blocks UDP, for 10 minutes. This is the only way to check real networks; the load test checks capacity.

## 9. Updating

```bash
git pull            # or copy the new files
npm ci && npm test  # optional on the server: needs a test MongoDB (TEST_MONGODB_URI)
npm run build
pm2 restart samaale
```

The server finishes open requests before it stops (SIGTERM), so a restart takes a few seconds. Every push to
GitHub also runs the tests, lint and build in GitHub Actions (`.github/workflows/ci.yml`).
