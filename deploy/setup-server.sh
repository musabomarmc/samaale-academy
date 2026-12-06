#!/usr/bin/env bash
# One-time (and safe to re-run) operations setup on the Ubuntu VPS, from the project folder:
#   bash deploy/setup-server.sh
# It installs the MongoDB backup tool and PM2 log rotation, adds the scheduled jobs (database backup, file backup,
# health check every 5 minutes) to this user's crontab, and sends a test alert. Re-running replaces the jobs it added
# (they sit between "# >>> samaale" and "# <<< samaale" in `crontab -l`) and never touches your other cron jobs.
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"
ok()   { printf '\033[32m✓\033[0m %s\n' "$*"; }
warn() { printf '\033[33m!\033[0m %s\n' "$*"; }
step() { printf '\n\033[1m%s\033[0m\n' "$*"; }

[ -f .env ] || { echo "No .env in $APP_DIR — copy .env.example to .env and fill it in first."; exit 1; }
# the settings this script needs, read from .env without running it
env_value() { grep -E "^$1=" .env | tail -n 1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//'; }
BACKUP_DIR="$(env_value BACKUP_DIR)"; BACKUP_DIR="${BACKUP_DIR:-/var/backups/samaale}"
VIDEO_DIR="$(env_value VIDEO_STORAGE_DIR)"
WEBHOOK="$(env_value ALERT_WEBHOOK_URL)"
BACKUP_REMOTE="$(env_value BACKUP_REMOTE)"
NODE_BIN="$(command -v node)"
LOG_DIR="$APP_DIR/logs"
mkdir -p "$LOG_DIR"

step "1. Backup tool (mongodump)"
if command -v mongodump >/dev/null 2>&1; then
    ok "mongodump $(mongodump --version 2>/dev/null | head -n1 | awk '{print $NF}')"
else
    . /etc/os-release
    CODENAME="${VERSION_CODENAME:-jammy}"
    [ "$CODENAME" = "noble" ] || [ "$CODENAME" = "jammy" ] || [ "$CODENAME" = "focal" ] || CODENAME=jammy
    echo "Installing the MongoDB Database Tools (needs sudo)…"
    curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | sudo gpg --dearmor --yes -o /usr/share/keyrings/mongodb-server-7.0.gpg
    echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu ${CODENAME}/mongodb-org/7.0 multiverse" \
        | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list >/dev/null
    sudo apt-get update -qq && sudo apt-get install -y -qq mongodb-database-tools
    command -v mongodump >/dev/null 2>&1 && ok "mongodump installed" || warn "mongodump could not be installed: see https://www.mongodb.com/try/download/database-tools"
fi
# only needs sudo when the folder is missing or not ours (the app user often has no sudo: create it as root then)
if [ ! -w "$BACKUP_DIR" ]; then sudo mkdir -p "$BACKUP_DIR" && sudo chown "$(id -un)" "$BACKUP_DIR"; fi
ok "backups go to $BACKUP_DIR"

step "2. First backup (checks that it works)"
if npm run --silent backup; then ok "backup made"; else warn "the backup failed — fix it before relying on it (see the message above)"; fi

step "3. Log rotation (PM2)"
if command -v pm2 >/dev/null 2>&1; then
    pm2 install pm2-logrotate >/dev/null 2>&1 || true
    pm2 set pm2-logrotate:max_size 20M >/dev/null && pm2 set pm2-logrotate:retain 14 >/dev/null && pm2 set pm2-logrotate:compress true >/dev/null
    ok "PM2 logs rotate at 20 MB, 14 kept"
else
    warn "pm2 is not installed (sudo npm install -g pm2), skipping log rotation"
fi

step "4. Scheduled jobs (crontab)"
JOBS="# >>> samaale (deploy/setup-server.sh — re-run it to change these)
# database backup, every day at 03:00
0 3 * * * cd $APP_DIR && $NODE_BIN back-end/scripts/backup.js >> $LOG_DIR/backup.log 2>&1
# health check (site, certificate, disk space, backup age), every 5 minutes
*/5 * * * * cd $APP_DIR && $NODE_BIN back-end/scripts/health-check.js >> $LOG_DIR/health.log 2>&1
# keep the job logs small
0 5 * * 0 tail -n 2000 $LOG_DIR/health.log > $LOG_DIR/health.tmp && mv $LOG_DIR/health.tmp $LOG_DIR/health.log"
# folders copied whole into $BACKUP_DIR/files/ (uploads/, and the video folder by its own name)
FILES="$APP_DIR/back-end/uploads"
[ -n "$VIDEO_DIR" ] && FILES="$FILES $VIDEO_DIR"
JOBS="$JOBS
# uploads and private videos, every day at 04:00 (files are not in the database backup)
0 4 * * * mkdir -p $BACKUP_DIR/files && rsync -a --delete $FILES $BACKUP_DIR/files/ >> $LOG_DIR/backup.log 2>&1"
if [ -n "$BACKUP_REMOTE" ]; then
    command -v rclone >/dev/null 2>&1 || { echo "Installing rclone (needs sudo)…"; curl -fsSL https://rclone.org/install.sh | sudo bash >/dev/null; }
    rclone listremotes 2>/dev/null | grep -q "^${BACKUP_REMOTE%%:*}:" || warn "rclone has no remote named \"${BACKUP_REMOTE%%:*}\": run  rclone config  and create it, then re-run this script"
    JOBS="$JOBS
# copy the backups off this server (rclone remote set in BACKUP_REMOTE), every day at 05:00
0 5 * * * rclone sync $BACKUP_DIR $BACKUP_REMOTE >> $LOG_DIR/backup.log 2>&1"
fi
JOBS="$JOBS
# <<< samaale"
{ crontab -l 2>/dev/null | sed '/^# >>> samaale/,/^# <<< samaale/d'; echo "$JOBS"; } | crontab -
ok "crontab updated:"
crontab -l | sed -n '/^# >>> samaale/,/^# <<< samaale/p' | grep -v '^#' | sed 's/^/    /'
[ -n "$BACKUP_REMOTE" ] || warn "BACKUP_REMOTE is empty: backups stay on this server only. Set up rclone (rclone config) and put e.g. BACKUP_REMOTE=r2:samaale-backups in .env, then re-run."

step "5. Alerts"
if [ -n "$WEBHOOK" ]; then
    npm run --silent alert:test && ok "test alert sent — check your channel" || warn "the test alert was not delivered: check ALERT_WEBHOOK_URL"
else
    warn "ALERT_WEBHOOK_URL is empty: problems are only written to $LOG_DIR. Create a Slack/Discord/Google Chat webhook, add it to .env, re-run."
fi

step "6. Health check now"
if npm run --silent health:check; then ok "site, certificate, disk and backups look good"; else warn "the health check found a problem (see above)"; fi

echo
ok "Done. Also add the outside monitor (GitHub Actions or UptimeRobot) — see DEPLOYMENT.md section 7 — it still alerts if this whole server is down."
