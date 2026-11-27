import crypto from "crypto";
import fs from "fs";
import { pipeline } from "stream/promises";

// Backup encryption (AES-256-GCM). The key comes from BACKUP_ENCRYPTION_KEY: any long passphrase; the real key is
// derived from it with scrypt and a random salt stored in the file. Keep the passphrase somewhere safe OFF the
// server (a password manager): without it the backups cannot be restored.
// File layout: "SAMB1" (5 bytes) | salt (16) | iv (12) | ciphertext … | auth tag (16)

const MAGIC = Buffer.from("SAMB1");
const keyFrom = (passphrase, salt) => crypto.scryptSync(passphrase, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });

export const encryptFile = async (source, target, passphrase) => {
    const salt = crypto.randomBytes(16);
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", keyFrom(passphrase, salt), iv);
    const out = fs.createWriteStream(target, { mode: 0o600 });
    out.write(Buffer.concat([MAGIC, salt, iv]));
    await pipeline(fs.createReadStream(source), cipher, out, { end: false }).catch(async (error) => { out.destroy(); throw error; });
    await new Promise((resolve, reject) => out.end(cipher.getAuthTag(), (error) => (error ? reject(error) : resolve())));
};

export const decryptFile = async (source, target, passphrase) => {
    const size = fs.statSync(source).size;
    const fd = fs.openSync(source, "r");
    const head = Buffer.alloc(33);
    const tag = Buffer.alloc(16);
    fs.readSync(fd, head, 0, 33, 0);
    fs.readSync(fd, tag, 0, 16, size - 16);
    fs.closeSync(fd);
    if (!head.subarray(0, 5).equals(MAGIC)) throw new Error("This is not an encrypted Samaale backup");
    const decipher = crypto.createDecipheriv("aes-256-gcm", keyFrom(passphrase, head.subarray(5, 21)), head.subarray(21, 33));
    decipher.setAuthTag(tag);
    // a wrong passphrase or a changed file fails at the end (the tag check); the partial output is removed then
    try {
        await pipeline(fs.createReadStream(source, { start: 33, end: size - 17 }), decipher, fs.createWriteStream(target, { mode: 0o600 }));
    } catch (error) {
        fs.rmSync(target, { force: true });
        throw new Error(`Could not decrypt: wrong BACKUP_ENCRYPTION_KEY, or the file was changed (${error.message})`);
    }
};
