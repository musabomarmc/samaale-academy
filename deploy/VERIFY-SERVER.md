# Verifying the production server (VPSDime + Namecheap)

Step by step, read-only unless a step says otherwise. Nothing here changes the domain, deletes data or touches
production records. Paste the output of each step back for review.

Seen from outside on 2026-11-18: `samaaleacademy.com` → `104.251.218.163` (Namecheap BasicDNS). That address answered
**no ping and no port at all** (22 SSH, 80, 443, 4000, 27017) — the server is off, its address changed, or a firewall
drops everything. Start with step 1.

## What you need

| From | What |
|---|---|
| VPSDime client area | the VPS **status** (running?), its **IP address**, the **root password** or your **SSH key**, and the **web console (VNC)** link |
| Namecheap → Domain List → Manage → Advanced DNS | the **A records** for `@` and `www` (they must equal the VPS IP) |
| Your computer | Windows PowerShell (it includes `ssh`) |

## 1. Is the server running, and is the DNS right?

In the VPSDime panel: the VPS must show **Running**, and its IP must be `104.251.218.163`. If it is stopped, start it.
If the IP is different, tell us before changing anything in Namecheap.

From PowerShell on your computer:

```powershell
Resolve-DnsName samaaleacademy.com -Type A
Test-NetConnection 104.251.218.163 -Port 22
Test-NetConnection 104.251.218.163 -Port 443
```

`TcpTestSucceeded : True` for port 22 means SSH is reachable.

## 2. Sign in

```powershell
ssh root@104.251.218.163          # or the user VPSDime gave you
```

If it times out while the VPS is running, open the **VNC web console** in VPSDime, sign in there, and run:

```bash
sudo ufw status verbose; sudo systemctl status ssh --no-pager | head -5; ip -4 addr | grep inet
```

(A firewall that does not allow port 22 is the usual reason. Do not open anything else yet.)

## 3. What is on the server (read-only)

```bash
lsb_release -ds; uptime; df -h / | tail -1; free -m | head -2
sudo ss -ltnp | awk 'NR==1 || /:(22|80|443|3000|4000|27017|3310)\b/'
systemctl is-active nginx mongod clamav-daemon 2>/dev/null
command -v node && node -v; command -v pm2 && pm2 ls
ls -d /var/www/* 2>/dev/null; sudo ls /etc/nginx/sites-enabled/ 2>/dev/null
sudo certbot certificates 2>/dev/null | grep -E "Certificate Name|Domains|Expiry"
```

## 4. The full security check

In the project folder on the server (for example `/var/www/samaale-academy`):

```bash
sudo bash deploy/security-check.sh https://samaaleacademy.com
```

Every line is PASS / WARN / FAIL. DEPLOYMENT.md → *Security checklist* says how to fix each FAIL
(firewall, MongoDB password and `bindIp`, `HOST=127.0.0.1`, HTTPS + `FORCE_HTTPS=true`, `chmod 600 .env`,
SSH keys only, ClamAV, backups).

## 5. Virus scanner (ClamAV)

```bash
sudo apt install -y clamav-daemon
sudo sed -i 's/^StreamMaxLength .*/StreamMaxLength 200M/' /etc/clamav/clamd.conf
sudo systemctl enable --now clamav-freshclam clamav-daemon
# wait until the database is loaded (about a minute), then:
echo 'X5O!P%@AP[4\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*' > /tmp/eicar.txt
clamdscan --stream /tmp/eicar.txt          # must say: Eicar-Test-Signature FOUND
echo "normal text" > /tmp/clean.txt && clamdscan --stream /tmp/clean.txt   # must say: OK
rm /tmp/eicar.txt /tmp/clean.txt
```

Then `CLAMAV_SOCKET=/var/run/clamav/clamd.ctl` in `.env` and `pm2 restart samaale`. Optional full check through the
website (it starts a second, throwaway copy of the app with its own database, dropped at the end; `TEST_MONGODB_URI` =
a MongoDB address whose user may create databases — skip it if you only have the app's own database user; the
`clamdscan` test above is the essential one):

```bash
CLAMAV_SOCKET=/var/run/clamav/clamd.ctl TEST_MONGODB_URI="mongodb://USER:PASSWORD@127.0.0.1:27017" node back-end/scripts/clamavLiveCheck.js
```

## 6. Backup and restore drill (into a scratch database, never over the real one)

```bash
sudo apt install -y mongodb-database-tools
npm run backup                                  # must end with "backup ok"
B=$(ls -t /var/backups/samaale/samaale-*.gz | head -1); echo "$B"; gzip -t "$B" && echo archive OK
mongorestore --uri "$MONGODB_URI" --gzip --archive="$B" --nsFrom='samaale-academy.*' --nsTo='samaale-restore-test.*'
mongosh "$MONGODB_URI" --quiet --eval '
  const a = db.getSiblingDB("samaale-academy"), b = db.getSiblingDB("samaale-restore-test");
  a.getCollectionNames().forEach((c) => print(c, a[c].countDocuments(), b[c].countDocuments()));
  b.dropDatabase(); print("scratch copy dropped");'
```

(`MONGODB_URI` from `.env`: `export $(grep ^MONGODB_URI= .env)`.) Each line must show the same two numbers.
