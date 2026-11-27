// Database backup: a compressed mongodump archive in BACKUP_DIR, keeping the newest BACKUP_KEEP files.
//   npm run backup
// Needs the MongoDB Database Tools (mongodump) on the server: sudo apt install mongodb-database-tools
// Scheduled by deploy/setup-server.sh: daily at 03:00, log in logs/backup.log. A failure is posted to ALERT_WEBHOOK_URL.
// Encryption: set BACKUP_ENCRYPTION_KEY (a long passphrase, kept OFF the server too) and each backup is saved as
// samaale-<date>.gz.enc (AES-256-GCM); the unencrypted file is removed. To restore one, decrypt it first:
//   npm run backup:decrypt -- /var/backups/samaale/samaale-2026-11-11.gz.enc   (writes …gz next to it)
// Restore (careful: replaces the data in the database named in the archive):
//   mongorestore --uri "$MONGODB_URI" --gzip --archive=/var/backups/samaale/samaale-2026-11-11.gz --drop
// Copy the backup folder off the server too (another machine, or object storage), and back up
// back-end/uploads and VIDEO_STORAGE_DIR with rsync: they are files, not database data.
import "dotenv/config";
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { postAlert, siteName } from "../utils/alerts.js";
import { encryptFile } from "../utils/backupCrypto.js";

// Logs the problem, posts it to ALERT_WEBHOOK_URL (if set) and stops with an error
let failing = false;
const fail = async (message) => {
    if (failing) return; // a missing mongodump is reported by both "error" and "close"
    failing = true;
    console.error(message);
    await postAlert(`🔴 ${siteName()}: database backup FAILED — ${message}`);
    process.exit(1);
};

const uri = process.env.MONGODB_URI;
const dir = process.env.BACKUP_DIR || "/var/backups/samaale";
const keep = Number(process.env.BACKUP_KEEP) || 14;
if (!uri) {
    console.error("MONGODB_URI is missing");
    process.exit(1);
}

// only the server's owner may read the backups
fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
const passphrase = process.env.BACKUP_ENCRYPTION_KEY || "";
if (passphrase && passphrase.length < 16) {
    console.error("BACKUP_ENCRYPTION_KEY is too short: use at least 16 characters (a long random passphrase)");
    process.exit(1);
}
if (!passphrase) console.warn("! BACKUP_ENCRYPTION_KEY is not set: this backup is NOT encrypted");
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
const file = path.join(dir, `samaale-${stamp}.gz`);

const dump = spawn("mongodump", [`--uri=${uri}`, "--gzip", `--archive=${file}`], { stdio: ["ignore", "inherit", "inherit"] });
dump.on("error", (error) => fail(error.code === "ENOENT" ? "mongodump was not found: install the MongoDB Database Tools" : error.message));
dump.on("close", async (code) => {
    if (code !== 0) {
        fs.rmSync(file, { force: true });
        return fail(`mongodump failed (exit ${code})`);
    }
    const size = fs.statSync(file).size;
    if (size < 100) {
        return fail(`the backup is suspiciously small (${size} bytes): ${file}`);
    }
    fs.chmodSync(file, 0o600);
    let saved = file;
    if (passphrase) {
        try {
            await encryptFile(file, `${file}.enc`, passphrase);
            fs.rmSync(file, { force: true });
            saved = `${file}.enc`;
        } catch (error) {
            fs.rmSync(`${file}.enc`, { force: true });
            fs.rmSync(file, { force: true });
            return fail(`could not encrypt the backup: ${error.message}`);
        }
    }
    // keep the newest `keep` backups (encrypted or not)
    const old = fs.readdirSync(dir).filter((f) => /^samaale-.*\.gz(\.enc)?$/.test(f)).sort().reverse().slice(keep);
    for (const f of old) fs.rmSync(path.join(dir, f), { force: true });
    console.log(`${new Date().toISOString()} backup ok: ${saved} (${(fs.statSync(saved).size / 1024 / 1024).toFixed(1)} MB, ${passphrase ? "encrypted" : "NOT encrypted"}), removed ${old.length} old`);
});
