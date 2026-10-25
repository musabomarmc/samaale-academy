# Deploying Samaale Academy

One Node.js server runs everything: the API, the built website (`front-end/dist`) and the uploaded files.
It needs **MongoDB** and a **disk that keeps its files** between restarts (uploads and lesson videos are stored on disk).
Lesson videos live outside the project directory and are only streamed from authenticated API routes.

## 1. What you need

| | |
|---|---|
| Server | Node.js 22 (or 20.19+), 2 GB RAM, enough disk for the videos (the React.js videos alone are 7.2 GB) |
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
| `EMAIL`, `EMAIL_PASSWORD` | Gmail address and App Password |
| `TRUST_PROXY` | `1` when Nginx (or the host's proxy) is in front of the server |
| `VIDEO_STORAGE_DIR` | A private, persistent folder outside the project, e.g. `/var/data/samaale-videos` |

Live classes inside the website (the "Samaale live room"): set `LIVE_ANNOUNCED_IP` to the server's **public IP address** and open
**UDP and TCP ports 40000–40499** in the firewall (`sudo ufw allow 40000:40499/udp && sudo ufw allow 40000:40499/tcp`), because
the video travels directly between the browsers and the server, not through Nginx. Only the signalling (`/ws/live`) goes through Nginx,
so add `proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade";` to the `location /` block below.
Render, Railway and similar hosts do not open UDP ports: use a VPS for live classes (or a Zoom / Meet link for those classes).

Card payments: `WAAFIPAY_MERCHANT_UID`, `WAAFIPAY_STORE_ID`, `WAAFIPAY_HPP_KEY`, and `WAAFIPAY_ENV=production` for real money.
AI assistant: `ANTHROPIC_API_KEY`. Check everything with:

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
pm2 start npm --name samaale -- start
pm2 save && pm2 startup                # restart automatically after a reboot

# The first super admin
npm run create-super-admin -- you@example.com "Your Name" "AStrongPassword1"
```

The React.js course videos are public static files in `front-end/public/reactjs`; copy that folder to the server too.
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
server {
    server_name samaaleacademy.com www.samaaleacademy.com;

    # lesson videos can be up to 500 MB
    client_max_body_size 600m;
    proxy_request_buffering off;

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

Set `TRUST_PROXY=1` in `.env` and run `pm2 restart samaale`.

## 4. Render / Railway (alternative)

- Build command: `npm run build` · Start command: `npm start` · Health check: `/api/health`
- Add a **persistent disk** for uploads and lesson videos: mount it at `/var/data`, keep uploads at
  `back-end/uploads`, and set `VIDEO_STORAGE_DIR=/var/data/samaale-videos`.
- Set the settings from step 2 in the host's environment page, with `TRUST_PROXY=1`.

## 5. Before going live

- [ ] `npm run check-env` shows no ✗ (and `WAAFIPAY_ENV=production` if you take card payments)
- [ ] `https://your-domain/api/health` answers `{"success":true,"status":"ok"}`
- [ ] Sign up as a student: the email code arrives
- [ ] Create the super admin, sign in (the 2-step code arrives by email)
- [ ] Online → Settings: payment numbers, plan and course prices
- [ ] Test a small mobile-money payment and confirm it in Admin → Payments
- [ ] Add the instructor photo `front-end/public/images/musabOmar.png` (the site shows initials until then)
- [ ] Compress the large lesson videos so students on mobile data can watch them, e.g.
      `ffmpeg -i in.mp4 -vf scale=-2:720 -c:v libx264 -crf 28 -preset slow -c:a aac -b:a 96k out.mp4`

## 6. Backups

Back up the database, uploads, and private lesson-video directory regularly. The example assumes
`VIDEO_STORAGE_DIR=/var/data/samaale-videos`:

```bash
mongodump --uri "$MONGODB_URI" --out backup/db-$(date +%F)          # Atlas also has automatic backups
tar czf backup/uploads-$(date +%F).tgz back-end/uploads /var/data/samaale-videos
```

## 7. Updating

```bash
git pull            # or copy the new files
npm run build
pm2 restart samaale
```

The server finishes open requests before it stops (SIGTERM), so a restart takes a few seconds.
