#!/usr/bin/env bash
# Read-only security check of the production server. It changes nothing and prints no secret values.
#   sudo bash deploy/security-check.sh https://samaaleacademy.com
# Each line is PASS, WARN or FAIL. Fix every FAIL before going live (DEPLOYMENT.md → Security checklist).
set -u
SITE="${1:-}"
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$APP_DIR/.env"
fails=0; warns=0
pass() { echo "PASS  $*"; }
warn() { echo "WARN  $*"; warns=$((warns + 1)); }
fail() { echo "FAIL  $*"; fails=$((fails + 1)); }
envval() { grep -E "^$1=" "$ENV_FILE" 2>/dev/null | tail -1 | cut -d= -f2-; }

echo "== Samaale Academy security check: $(hostname) $(date -u +%F' '%T) UTC"

# ---------- settings file ----------
if [ -f "$ENV_FILE" ]; then
    perms=$(stat -c %a "$ENV_FILE")
    [ "$perms" = "600" ] || [ "$perms" = "400" ] && pass ".env is readable only by its owner ($perms)" || fail ".env permissions are $perms (run: chmod 600 .env)"
    [ "$(envval NODE_ENV)" = "production" ] && pass "NODE_ENV=production" || warn "NODE_ENV is not production in .env (pm2 sets it in ecosystem.config.cjs; check: pm2 env 0 | grep NODE_ENV)"
    jwt=$(envval JWT_SECRET)
    [ "${#jwt}" -ge 48 ] && pass "JWT_SECRET is ${#jwt} characters" || fail "JWT_SECRET is only ${#jwt} characters (openssl rand -hex 48)"
    case "$jwt" in *replace-with*|*change-me*) fail "JWT_SECRET still has the example value";; esac
    [ "$(envval FORCE_HTTPS)" = "true" ] && pass "FORCE_HTTPS=true" || fail "FORCE_HTTPS is not true"
    [ -n "$(envval TRUST_PROXY)" ] && pass "TRUST_PROXY is set" || warn "TRUST_PROXY is empty (needed behind nginx)"
    echo "$(envval MONGODB_URI)" | grep -Eq '^mongodb(\+srv)?://[^/@]+:[^/@]+@' && pass "MONGODB_URI uses a username and password" || fail "MONGODB_URI has no username/password"
    [ -n "$(envval CLAMAV_SOCKET)$(envval CLAMAV_HOST)" ] && pass "virus scanner configured" || warn "no virus scanner configured (CLAMAV_SOCKET / CLAMAV_HOST)"
    [ "$(envval ALLOW_UNSCANNED_UPLOADS)" = "true" ] && fail "ALLOW_UNSCANNED_UPLOADS=true in production"
    (cd "$APP_DIR" && node back-end/scripts/check-env.js >/dev/null 2>&1) && pass "npm run check-env: no errors" || fail "npm run check-env reports errors (run it to see them)"
else
    fail ".env not found at $ENV_FILE"
fi
if git -C "$APP_DIR" ls-files --error-unmatch .env >/dev/null 2>&1; then fail ".env is tracked by git"; else pass ".env is not in git"; fi

# ---------- network ----------
if command -v ufw >/dev/null; then
    ufw status | grep -q "Status: active" && pass "firewall (ufw) is active" || fail "firewall (ufw) is not active"
    ufw status | grep -Eq "^(27017|4000)[/ ]" && fail "ufw allows port 27017 or 4000 from outside" || pass "ufw does not open 27017 / 4000"
else
    warn "ufw not installed: check the firewall of your host"
fi
public_listen=$(ss -ltnH 2>/dev/null | awk '{print $4}' | grep -E '(^|:)(27017|4000)$' | grep -Ev '^(127\.0\.0\.1|\[::1\]|::1):' || true)
[ -z "$public_listen" ] && pass "MongoDB (27017) and Node (4000) listen on this computer only" || fail "listening on all addresses: $public_listen (Node: HOST=127.0.0.1 in .env; MongoDB: net.bindIp 127.0.0.1)"

# ---------- MongoDB ----------
if [ -f /etc/mongod.conf ]; then
    grep -Eq '^\s*authorization:\s*enabled' /etc/mongod.conf && pass "MongoDB authorization enabled" || fail "MongoDB authorization is not enabled in /etc/mongod.conf"
    grep -Eq '^\s*bindIp:\s*127\.0\.0\.1\s*$' /etc/mongod.conf && pass "MongoDB bindIp 127.0.0.1" || warn "check bindIp in /etc/mongod.conf (should be 127.0.0.1)"
else
    warn "no /etc/mongod.conf (MongoDB Atlas? then allow only this server's IP in Network Access)"
fi

# ---------- SSH ----------
if [ -f /etc/ssh/sshd_config ]; then
    sshd -T 2>/dev/null | grep -q "^passwordauthentication no" && pass "SSH password sign-in is off (keys only)" || fail "SSH accepts passwords (PasswordAuthentication no)"
    sshd -T 2>/dev/null | grep -q "^permitrootlogin no\|^permitrootlogin prohibit-password" && pass "root cannot sign in with a password" || warn "PermitRootLogin allows passwords"
fi

# ---------- HTTPS ----------
if [ -n "$SITE" ]; then
    host=$(echo "$SITE" | sed -E 's#https?://([^/]+).*#\1#')
    end=$(echo | openssl s_client -servername "$host" -connect "$host:443" 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)
    if [ -n "$end" ]; then
        days=$(( ( $(date -d "$end" +%s) - $(date +%s) ) / 86400 ))
        [ "$days" -gt 14 ] && pass "certificate valid for $days more days" || fail "certificate expires in $days days"
    else
        fail "no valid HTTPS certificate on $host"
    fi
    code=$(curl -s -o /dev/null -w '%{http_code}' "http://$host/")
    [ "$code" = "301" ] || [ "$code" = "308" ] && pass "http:// redirects to https:// ($code)" || fail "http:// answers $code (should redirect)"
    curl -sI "$SITE" | grep -qi "strict-transport-security" && pass "HSTS header sent" || fail "no Strict-Transport-Security header"
    curl -sI "$SITE" | grep -qi "content-security-policy" && pass "Content-Security-Policy sent" || fail "no Content-Security-Policy header"
    for path in /.env /back-end/.env /package.json /uploads/documents/; do
        body=$(curl -s "$SITE$path" | head -c 2000)
        echo "$body" | grep -Eq "JWT_SECRET|MONGODB_URI|\"dependencies\"" && fail "$path exposes a file" || pass "$path does not expose a file"
    done
    curl -s "$SITE/api/health" | grep -q '"status":"ok"' && pass "/api/health ok" || fail "/api/health does not answer ok"
else
    warn "no site address given: HTTPS checks skipped (bash deploy/security-check.sh https://your-domain)"
fi

# ---------- virus scanner, backups, updates ----------
systemctl is-active --quiet clamav-daemon 2>/dev/null && pass "ClamAV daemon running" || warn "ClamAV daemon not running"
backup_dir=$(envval BACKUP_DIR); backup_dir=${backup_dir:-/var/backups/samaale}
newest=$(ls -t "$backup_dir"/samaale-*.gz 2>/dev/null | head -1)
if [ -n "$newest" ]; then
    age=$(( ( $(date +%s) - $(stat -c %Y "$newest") ) / 3600 ))
    [ "$age" -le 36 ] && pass "newest database backup is ${age}h old ($(basename "$newest"))" || fail "newest database backup is ${age}h old"
    gzip -t "$newest" 2>/dev/null && pass "newest backup archive is readable" || fail "newest backup archive is damaged"
else
    fail "no database backup in $backup_dir (npm run backup)"
fi
[ -n "$(envval BACKUP_REMOTE)" ] && pass "backups are copied off the server (BACKUP_REMOTE)" || warn "BACKUP_REMOTE is empty: backups stay on this server only"
dpkg -l unattended-upgrades 2>/dev/null | grep -q '^ii' && pass "automatic security updates installed" || warn "unattended-upgrades not installed"
(cd "$APP_DIR" && npm audit --omit=dev >/dev/null 2>&1) && pass "npm audit: no known vulnerable packages" || warn "npm audit reports vulnerable packages"

echo "== $fails FAIL, $warns WARN"
[ "$fails" -eq 0 ]
