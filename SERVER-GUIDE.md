# Samaale Academy: Server Guide

Your step-by-step guide to running samaaleacademy.com: updating the live site, setting everything up again from
zero, backups, and what to keep private. Every command is copy-paste ready. Read what a step does before you run it.

How important each step is:

| Label | Meaning |
|---|---|
| **[MUST]** | The site breaks, or data can be lost or stolen, without it |
| **[IMPORTANT]** | Strongly recommended: protects you, or saves you from a bad day |
| **[OPTIONAL]** | Nice to have; skip it if you do not need it |

---

## 1. Your setup at a glance

| What | Where |
|---|---|
| Code | GitHub, private repository `musabomarmc/samaale-academy` (branch `main` is what the server runs) |
| Server | Ubuntu 24.04 VPS (VPSDime), domain `samaaleacademy.com` (DNS at Namecheap) |
| Users on the server | `root` for system tasks (nginx, firewall, installs); `musab` runs the app |
| App folder | `/var/www/samaale-academy` |
| Settings and secrets | `/var/www/samaale-academy/.env` (never on GitHub) |
| Lesson videos | `/var/www/samaale-academy-videos` (outside the app folder) |
| Uploaded files | `/var/www/samaale-academy/back-end/uploads` |
| Database | MongoDB on the same server, database `samaale-academy` |
| Backups | `/var/backups/samaale` (encrypted, `.gz.enc`) |
| App process | PM2, name `samaale`, port 4000 (only reachable from the server itself) |
| Web server | nginx: `/etc/nginx/sites-available/samaale-academy` (https, uploads up to 5 GB) |

How a change travels: **your computer → GitHub (`security-hardening` branch) → pull request → `main` → the server pulls `main`, builds and restarts.**

---

## 2. What to keep private

Treat each of these like the key to the academy. **Never** paste them into a chat, an email, a screenshot, a GitHub
file or the terminal prompt.

| Secret | Where it lives | If it leaks |
|---|---|---|
| Root and `musab` server passwords | your head / password manager | Change it at once: `passwd` (as that user) |
| GitHub password and personal access token (`ghp_…`) | password manager | Delete the token on GitHub (Settings → Developer settings → Personal access tokens) and make a new one |
| `.env` file on the server (database password, `JWT_SECRET`, email app password, WaafiPay keys, Gemini key) | only on the server | Change the leaked value, then `pm2 restart samaale --update-env`. A leaked `JWT_SECRET` signs everyone out when changed: that is fine |
| `BACKUP_ENCRYPTION_KEY` (backup passphrase) | `.env` on the server **and** your password manager **and** on paper | Set a new one (section 6.2) and delete old backups |
| Gmail app password | `.env` | Remove it at myaccount.google.com/apppasswords and make a new one |
| Admin accounts on the site | password manager | Change the password in Settings; use **Sign out everywhere** |
| Backup files (`.gz.enc`) and any copy of them | server / your safe copy | Encrypted: useless without the passphrase. Never keep an unencrypted `.gz` |
| Student data (names, phones, documents, payments) | the database | Never export it to your phone, email or shared drives without need |

**Safe to share:** the domain, your public payment numbers, `.env.example` (it has no real values), the server's
public IP address, the output of `git log`, `pm2 list`, and the commands in this guide.

**Rules that prevent most leaks**

1. Type or paste a password **only when a program asks for it** (`Password:`). Never at the `root@…#` or `musab@…$` prompt.
   If you did, run `history -c && history -w` and change that password.
2. When you send terminal output to someone for help, **look at it first** and delete any line with a key or password.
3. Never put a real value in `.env.example` or any file in the project. Only in `.env` on the server.
4. If a secret ever reaches GitHub, deleting the file is not enough: **change the secret**.

---

## 3. Updating the live site (every time)

This is the routine you will use most. About 5 minutes.

### 3.1 On your computer

1. **[MUST]** Work on the `security-hardening` branch (or any branch, never directly on `main`).
2. **[IMPORTANT]** Check before sending: `npm test` (needs MongoDB on your computer), `npm run lint`, `npm run build --prefix front-end`.
3. **[MUST]** Commit and push:
   ```bash
   git add -A
   git commit -m "What changed, in one line"
   git push origin security-hardening
   ```
4. **[MUST]** On GitHub: open https://github.com/musabomarmc/samaale-academy/pull/new/security-hardening →
   **Create pull request** → check the list of files → **Merge pull request** → **Confirm merge**.

### 3.2 On the server

Sign in from Windows PowerShell or Terminal:

```powershell
ssh musab@104.251.218.163
cd /var/www/samaale-academy
```

**Step 1 [MUST]: see where you are.**

```bash
git status --short && git log --oneline -1
```

Write down the commit id (the first word, e.g. `d6193ab`). You need it if you have to go back (section 3.3).
If `git status` lists **only** `package-lock.json` files, that is normal (the build changes them); discard them:

```bash
git checkout -- package-lock.json front-end/package-lock.json
```

If it lists other files, stop and ask: someone changed code directly on the server.

**Step 2 [MUST]: back up the database.**

```bash
npm run backup 2>&1 | tail -1
```

Expect `backup ok: … (… MB, encrypted)`. Never skip this before an update.

**Step 3 [MUST]: download the update.**

```bash
git pull --ff-only origin main
```

- `Username`: `musabomarmc`
- `Password`: paste your **token** (`ghp_…`), not your GitHub password. Nothing shows while you paste. That is normal.

**Step 4 [IMPORTANT]: new settings?** If `.env.example` changed, there may be a new setting to add to `.env`:

```bash
git diff <the id from step 1> HEAD -- .env.example
npm run check-env
```

`check-env` must show no ✗ (an ! is optional).

**Step 5 [MUST]: build and restart.**

```bash
npm run build && pm2 restart samaale --update-env && sleep 5 && pm2 list && curl -s http://127.0.0.1:4000/api/health; echo
```

Good result: `samaale` is **online**, the restart count (↺) is not climbing, and the last line has `"status":"ok"`.
The `EBADENGINE … node: '>=22'` warnings are harmless (see section 7).

**Step 6 [MUST]: check the real site.** Open https://samaaleacademy.com, sign in, open the page you changed and play a video.

### 3.3 If something goes wrong after an update

```bash
pm2 logs samaale --lines 50          # what the error says
```

Go back to the version that worked (use the id you wrote down in step 1):

```bash
git reset --hard <id from step 1>
npm run build && pm2 restart samaale
```

The site is back as it was. Fix the problem on your computer, push, merge, and update again.
The database stays as it is; restore a backup (section 6.4) **only** if data was damaged.

---

## 4. Setting up from zero

Use this if the server is lost, you move to a new server, or you start a new repository.
Do the parts in order. Times are rough.

### 4.1 A new GitHub repository (only if you need a new one): 10 min

1. **[MUST]** GitHub → **New repository** → name `samaale-academy` → **Private** → do **not** add a README → Create.
2. **[MUST]** On your computer, in the project folder:
   ```bash
   git remote set-url origin https://github.com/musabomarmc/samaale-academy.git   # the new address
   git push -u origin main
   git push origin security-hardening
   ```
3. **[MUST]** Check that `.env` is **not** in the repository on GitHub (only `.env.example` may be there).
4. **[MUST]** A token for the server: GitHub → Settings → Developer settings → **Fine-grained tokens** →
   Generate → Repository access: **only `samaale-academy`** → Permissions: **Contents: Read-only** → expiry 1 year.
   Save it in your password manager. Put the expiry date in your calendar: updates stop working when it expires.
5. **[OPTIONAL]** Repository → Settings → Secrets and variables → Actions: variable `SITE_URL` =
   `https://samaaleacademy.com` and secret `ALERT_WEBHOOK_URL` for the outside uptime check (DEPLOYMENT.md §7).

### 4.2 The server and the domain: 15 min

1. **[MUST]** Buy or rebuild a VPS with **Ubuntu 24.04**, at least 2 GB RAM and enough disk for the videos (40 GB+).
   Write the IP address and root password into your password manager.
2. **[MUST]** Namecheap → Domain List → Manage → **Advanced DNS**: the **A records** for `@` and `www` = the new IP.
   It can take up to an hour to work everywhere.
3. **[MUST]** Sign in: `ssh root@<IP>`. Then update Ubuntu:
   ```bash
   apt update && apt upgrade -y && apt install -y unattended-upgrades && dpkg-reconfigure -plow unattended-upgrades
   ```
4. **[MUST]** The app user (it must not run as root):
   ```bash
   adduser musab                     # choose a strong password; save it
   ```
5. **[MUST]** The firewall (only SSH, web and the live-class ports are open):
   ```bash
   ufw default deny incoming && ufw allow 22,80,443/tcp && ufw allow 40000:40499/tcp && ufw allow 40000:40499/udp && ufw enable
   ```
   Ports **4000** and **27017** must never be opened.

### 4.3 Software: 15 min (as root)

1. **[MUST]** Node.js **22** and PM2:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
   apt install -y nodejs nginx git && npm install -g pm2
   node -v                           # must start with v22
   ```
2. **[MUST]** MongoDB 8 and its backup tools: follow https://www.mongodb.com/docs/manual/tutorial/install-mongodb-on-ubuntu/
   (choose **Ubuntu 24.04 "Noble"**), then:
   ```bash
   apt install -y mongodb-database-tools
   systemctl enable --now mongod
   ```
3. **[MUST]** A database user with a password (the app uses it). Make up a long password (letters and numbers),
   save it, then:
   ```bash
   mongosh
   ```
   ```js
   use samaale-academy
   db.createUser({ user: "samaale", pwd: passwordPrompt(), roles: [{ role: "readWrite", db: "samaale-academy" }] })
   exit
   ```
   Then in `/etc/mongod.conf` make sure it has:
   ```yaml
   net:
     bindIp: 127.0.0.1
   security:
     authorization: enabled
   ```
   and run `systemctl restart mongod`.
4. **[MUST]** Folders the app needs, owned by `musab`:
   ```bash
   mkdir -p /var/www/samaale-academy /var/www/samaale-academy-videos /var/backups/samaale
   chown musab:musab /var/www/samaale-academy /var/www/samaale-academy-videos /var/backups/samaale
   chmod 700 /var/backups/samaale /var/www/samaale-academy-videos
   ```
5. **[IMPORTANT]** Virus scanning for uploads:
   ```bash
   apt install -y clamav-daemon && systemctl enable --now clamav-daemon clamav-freshclam
   ```
   In `/etc/clamav/clamd.conf` set `StreamMaxLength 200M`, then `systemctl restart clamav-daemon`.

### 4.4 The app: 15 min (as musab)

```bash
su - musab
```

1. **[MUST]** Download the code (username `musabomarmc`, password = your token):
   ```bash
   git clone https://github.com/musabomarmc/samaale-academy.git /var/www/samaale-academy
   cd /var/www/samaale-academy
   ```
2. **[MUST]** The settings file:
   ```bash
   cp .env.example .env && chmod 600 .env && nano .env
   ```
   Fill in at least these (in nano: Ctrl+O, Enter saves; Ctrl+X closes):

   | Setting | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `HOST` | `127.0.0.1` |
   | `APP_URL` | `https://samaaleacademy.com` |
   | `TRUST_PROXY` | `1` |
   | `FORCE_HTTPS` | `true` (after section 4.6 works; leave empty until then) |
   | `MONGODB_URI` | `mongodb://samaale:THE_DB_PASSWORD@127.0.0.1:27017/samaale-academy` |
   | `JWT_SECRET` | paste the output of `openssl rand -hex 48` (a new one for every server) |
   | `EMAIL`, `EMAIL_PASSWORD` | the academy Gmail and its **app password** |
   | `VIDEO_STORAGE_DIR` | `/var/www/samaale-academy-videos` |
   | `CLAMAV_SOCKET` | `/var/run/clamav/clamd.ctl` (if you did 4.3 step 5) |
   | `LIVE_ANNOUNCED_IP` | the server's public IP (for live classes) |
   | `PAYMENT_…` | your payment names and numbers |
   | `BACKUP_ENCRYPTION_KEY` | see section 6.2 |
   | `ALERT_WEBHOOK_URL` | **[IMPORTANT]** a Slack/Discord/Google Chat webhook, so you hear about problems |

3. **[MUST]** Check, build and start:
   ```bash
   npm run check-env                 # no ✗ allowed
   npm run build
   pm2 start ecosystem.config.cjs && pm2 save
   pm2 startup                       # prints ONE command: copy it, exit to root, run it there
   ```
4. **[MUST]** The first super admin. Start the line with a **space** so the password is not saved in the history:
   ```bash
    npm run create-super-admin -- admin@samaaleacademy.com "Your Name" "AStrongPassword1"
   ```
   Then run `history -c && history -w`.

### 4.5 nginx: 10 min (as root)

1. **[MUST]** In `/etc/nginx/nginx.conf`, inside `http { … }`, add:
   ```nginx
   server_tokens off;
   limit_conn_zone $binary_remote_addr zone=per_address:10m;
   ```
2. **[MUST]** Create `/etc/nginx/sites-available/samaale-academy` with the `server { … }` block from
   **DEPLOYMENT.md §3 "Nginx"** (it has `client_max_body_size 5g;`, which allows big video uploads), then:
   ```bash
   ln -s /etc/nginx/sites-available/samaale-academy /etc/nginx/sites-enabled/
   rm -f /etc/nginx/sites-enabled/default
   nginx -t && systemctl reload nginx
   ```

### 4.6 https: 5 min (as root)

1. **[MUST]**
   ```bash
   apt install -y certbot python3-certbot-nginx
   certbot --nginx -d samaaleacademy.com -d www.samaaleacademy.com
   ```
   Choose to redirect http to https. The certificate renews itself.
2. **[MUST]** Set `FORCE_HTTPS=true` in `.env`, then as musab: `pm2 restart samaale --update-env`.

### 4.7 Automatic backups, health checks and alerts: 5 min

1. **[MUST]** As musab, in `/var/www/samaale-academy`:
   ```bash
   bash deploy/setup-server.sh
   ```
   It schedules: database backup every day at 03:00, file backup at 04:00, off-server copy at 05:00 (if
   `BACKUP_REMOTE` is set) and a health check every 5 minutes. It also sends a test alert.
   It needs no sudo when the backup folder already exists and `mongodump` is installed (section 4.3). If it still
   asks for a sudo password that musab does not have, press Ctrl+C and do section 4.3 as root first.
2. **[MUST]** Check it was scheduled: `crontab -l` must show lines between `# >>> samaale` and `# <<< samaale`.

### 4.8 Bring back your data (only when moving or recovering)

1. **[MUST]** Copy the newest backup and the videos/uploads from the old server or your safe copy to the new server
   (`scp` from your computer, or `rsync` between servers).
2. **[MUST]** Restore the database: section 6.4.
3. **[MUST]** Put the videos into `/var/www/samaale-academy-videos` and the uploads into `back-end/uploads`, owned by musab:
   `chown -R musab:musab /var/www/samaale-academy-videos /var/www/samaale-academy/back-end/uploads`.

### 4.9 Final checks: 10 min

1. **[MUST]** `sudo bash deploy/security-check.sh https://samaaleacademy.com` (as root, from the app folder).
   Fix every **FAIL**; read every **WARN**.
2. **[MUST]** On the website: sign up as a test student (the email code arrives), sign in as admin (the 2-step code
   arrives), upload a short video and play it on a phone, make a small test payment and confirm it.
3. **[IMPORTANT]** Delete test accounts afterwards.
4. **[IMPORTANT]** SSH with a key instead of a password (section 8).

---

## 5. Regular care

| When | What | How important |
|---|---|---|
| Every update | Backup first (3.2 step 2) | **[MUST]** |
| Weekly | Look at `pm2 list` (online, low ↺) and `tail -3 logs/backup.log` (a recent `backup ok … encrypted`) | **[IMPORTANT]** |
| Monthly | Copy the newest backup **off the server** (6.3) and test a restore (6.5) | **[MUST]** |
| Monthly | `sudo apt update && sudo apt upgrade -y`, then `sudo reboot` if it asks | **[IMPORTANT]** |
| Monthly | Admin → Security: look for many failed sign-ins or new-device alerts you do not recognise | **[IMPORTANT]** |
| Every 6 months | Check the GitHub token's expiry date; renew before it expires | **[MUST]** |
| Yearly | Change the root and admin passwords | **[IMPORTANT]** |

---

## 6. Backups

### 6.1 What gets backed up

- **The database**: every day at 03:00 into `/var/backups/samaale`, encrypted, the newest 14 kept.
- **Videos and uploaded files**: every day at 04:00 into `/var/backups/samaale/files` (by `deploy/setup-server.sh`).
- A backup **on the same server** does not help if the server dies. That is why 6.3 matters.

### 6.2 The backup passphrase (`BACKUP_ENCRYPTION_KEY`) [MUST]

- Make it in your password manager: 24+ characters, **only letters, numbers and dashes**.
- Keep it in **at least two places that are not the server**: the password manager **and** on paper somewhere safe.
- Put it on the server without it ever showing on screen (as musab, in the app folder):
  ```bash
  read -s -p "Paste the backup passphrase (hidden): " K; echo; if [[ "$K" =~ ^[A-Za-z0-9-]{24,}$ ]]; then sed -i '/^BACKUP_ENCRYPTION_KEY=/d' .env; echo "BACKUP_ENCRYPTION_KEY=$K" >> .env; echo "Saved"; else echo "Not changed: use 24+ letters, numbers or dashes"; fi; unset K
  ```
- **If you forget it but the server still works:** read it back with `grep BACKUP_ENCRYPTION_KEY .env` (do not share the result).
- **If you forget it and the server is lost:** the backups cannot be opened by anyone. That is why it must be kept off the server.
- **Check that your saved copy is the same as the server's:**
  ```bash
  read -s -p "Paste the passphrase (hidden): " K; echo; grep -qxF "BACKUP_ENCRYPTION_KEY=$K" .env && echo "MATCHES" || echo "DIFFERENT"; unset K
  ```

### 6.3 Copy backups off the server [MUST, monthly]

From **your computer** (PowerShell), into a folder such as `D:\samaale-backups`:

```powershell
scp musab@104.251.218.163:/var/backups/samaale/*.gz.enc D:\samaale-backups\
```

They are encrypted, so they are safe on a USB disk or cloud drive. Without the passphrase, nobody can read them.
For automatic copies to cloud storage, set `BACKUP_REMOTE` (DEPLOYMENT.md §6, rclone).

### 6.4 Restore the database [MUST know how; use only when data is lost]

**Warning:** `--drop` replaces the live data with the backup. Everything after the backup's time is lost.
Make a fresh backup first (3.2 step 2), in case you need to go back.

```bash
cd /var/www/samaale-academy
ls -t /var/backups/samaale/*.enc | head -3                      # pick the backup
npm run backup:decrypt -- /var/backups/samaale/samaale-YYYY-MM-DD-HH-MM.gz.enc
pm2 stop samaale
mongorestore --uri "$(grep ^MONGODB_URI= .env | cut -d= -f2-)" --gzip --archive=/var/backups/samaale/samaale-YYYY-MM-DD-HH-MM.gz --drop
pm2 start samaale
rm /var/backups/samaale/samaale-YYYY-MM-DD-HH-MM.gz             # never keep the unencrypted copy
```

### 6.5 Test a restore [MUST, monthly]: proves your backups really work

This opens the newest backup and deletes the test copy at once. It does not touch the live data:

```bash
cd /var/www/samaale-academy && F=$(ls -t /var/backups/samaale/*.enc | head -1); npm run --silent backup:decrypt -- "$F" | head -1 && rm -f "${F%.enc}" && echo "RESTORE TEST: OK"
```

---

## 7. Troubleshooting (problems we have already met)

| You see | Cause | Fix |
|---|---|---|
| A big video upload fails | nginx upload limit | `client_max_body_size 5g;` in `/etc/nginx/sites-available/samaale-academy`, then `nginx -t && systemctl reload nginx` (as root) |
| `could not read Username for 'https://github.com'` | the repository is private | Use `git pull --ff-only origin main` in a terminal and type the username and **token** when asked |
| `Permission denied (publickey)` on `git pull` | the address was switched to SSH | `git remote set-url origin https://github.com/musabomarmc/samaale-academy.git` |
| `Invalid username or token` | token expired or wrong | Make a new token (section 4.1 step 4) |
| `EACCES: permission denied, mkdir '/var/backups/samaale'` | backup folder missing | As root: section 4.3 step 4 |
| `git pull` refuses because of local changes | the build changed `package-lock.json` | `git checkout -- package-lock.json front-end/package-lock.json`, then pull again |
| `EBADENGINE … node: '>=22'` warnings | the server runs Node 20 | Harmless for most of the site; live classes want Node 22: as root run section 4.3 step 1 again, then as musab `npm run build && pm2 restart samaale` |
| `samaale` is `errored` or ↺ keeps climbing | the app crashes on start | `pm2 logs samaale --lines 50`; often a ✗ in `npm run check-env` or MongoDB is down (`systemctl status mongod`) |
| Site shows 502 Bad Gateway | the app is not running | `pm2 list`, `pm2 restart samaale`, then the logs |
| A password box appears before an admin action | the new "confirm it's you" check (more than 15 minutes since sign-in) | Type your password: this is expected |
| `backup … NOT encrypted` | `BACKUP_ENCRYPTION_KEY` is empty | Section 6.2 |

---

## 8. Still to do on the current server (November 2026)

| # | Task | How important | How |
|---|---|---|---|
| 1 | Check the backup passphrase and test a restore | **[MUST]** | 6.2 "Check that your saved copy…" and 6.5 |
| 2 | Schedule daily backups and health checks | **[MUST]** | 4.7 (no backup was scheduled before) |
| 3 | Change any password that was pasted at the terminal prompt or into a chat | **[MUST]** | `passwd` / GitHub settings |
| 4 | Set `ALERT_WEBHOOK_URL` | **[IMPORTANT]** | 4.4 step 2, then `pm2 restart samaale --update-env` and `npm run alert:test` |
| 5 | Hide the nginx version (`server_tokens off;`) | **[IMPORTANT]** | 4.5 step 1 |
| 6 | Run the security check and fix every FAIL | **[MUST]** | 4.9 step 1 |
| 7 | Copy the first backup off the server | **[MUST]** | 6.3 |
| 8 | SSH keys instead of passwords | **[IMPORTANT]** | below |
| 9 | Upgrade Node 20 → 22 | **[IMPORTANT]** for live classes | troubleshooting table, `EBADENGINE` row |
| 10 | Remove the old stash and the hand-made sitemap | **[OPTIONAL]** | `git stash drop` and `rm front-end/public/sitemap.xml` (the app makes its own sitemap) |

**SSH keys (task 8):** on your computer (PowerShell): `ssh-keygen -t ed25519`, press Enter three times (or set a
passphrase), then `type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh musab@104.251.218.163 "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"`.
Check that `ssh musab@104.251.218.163` now signs in **without** a password. Only then, as root, set
`PasswordAuthentication no` in `/etc/ssh/sshd_config` and run `systemctl restart ssh`. Keep the VPSDime web console
(VNC) as your way back in if you lock yourself out.

---

## 9. Command cheat sheet

| Task | Command (as musab, in `/var/www/samaale-academy`) |
|---|---|
| Is the app running? | `pm2 list` |
| Recent errors | `pm2 logs samaale --lines 50` |
| Health | `curl -s http://127.0.0.1:4000/api/health` |
| Restart | `pm2 restart samaale --update-env` |
| Backup now | `npm run backup 2>&1 \| tail -1` |
| List backups | `ls -lt /var/backups/samaale` |
| Which version runs | `git log --oneline -1` |
| Settings check | `npm run check-env` |
| Disk space | `df -h` |
| Scheduled jobs | `crontab -l` |
| Backup log | `tail -20 logs/backup.log` |

More technical detail (live-class relay, load test, uptime monitors): **DEPLOYMENT.md**.
