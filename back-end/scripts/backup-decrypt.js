// Decrypts an encrypted backup (samaale-<date>.gz.enc) so it can be restored with mongorestore.
//   npm run backup:decrypt -- /var/backups/samaale/samaale-2026-11-11.gz.enc
// Uses BACKUP_ENCRYPTION_KEY from .env (or the environment). Writes the .gz next to it, readable only by you;
// delete that .gz again after the restore.
import "dotenv/config";
import fs from "fs";
import { decryptFile } from "../utils/backupCrypto.js";

const source = process.argv[2];
const passphrase = process.env.BACKUP_ENCRYPTION_KEY || "";
if (!source || !source.endsWith(".enc") || !fs.existsSync(source)) {
    console.error("Usage: npm run backup:decrypt -- <path to samaale-…gz.enc>");
    process.exit(1);
}
if (!passphrase) {
    console.error("BACKUP_ENCRYPTION_KEY is not set");
    process.exit(1);
}
const target = source.slice(0, -4);
try {
    await decryptFile(source, target, passphrase);
    console.log(`Decrypted to ${target}\nRestore: mongorestore --uri "$MONGODB_URI" --gzip --archive=${target} --drop\nThen delete ${target}.`);
} catch (error) {
    console.error(error.message);
    process.exit(1);
}
