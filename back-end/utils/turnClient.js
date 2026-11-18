// A small TURN client (RFC 5389 STUN + RFC 5766 TURN) used by `npm run turn:check` to prove that the TURN server
// works with the credentials the website hands out: it asks for a relay address (Allocate) with the long-term
// credential mechanism, then frees it again (Refresh with lifetime 0). Supports turn: (UDP or ?transport=tcp)
// and turns: (TLS) addresses.
import crypto from "crypto";
import dgram from "dgram";
import net from "net";
import tls from "tls";

const MAGIC = 0x2112a442;
export const TYPES = {
    bindingRequest: 0x0001, bindingSuccess: 0x0101,
    allocateRequest: 0x0003, allocateSuccess: 0x0103, allocateError: 0x0113,
    refreshRequest: 0x0004, refreshSuccess: 0x0104, refreshError: 0x0114
};
export const ATTR = {
    MAPPED_ADDRESS: 0x0001, USERNAME: 0x0006, MESSAGE_INTEGRITY: 0x0008, ERROR_CODE: 0x0009, LIFETIME: 0x000d,
    XOR_PEER_ADDRESS: 0x0012, REALM: 0x0014, NONCE: 0x0015, XOR_RELAYED_ADDRESS: 0x0016, REQUESTED_TRANSPORT: 0x0019,
    XOR_MAPPED_ADDRESS: 0x0020, SOFTWARE: 0x8022, FINGERPRINT: 0x8028
};

// "turn:host:3478?transport=tcp" → { secure, host, port, transport }
export const parseTurnUrl = (url) => {
    const m = /^(turns?):(\[[^\]]+\]|[^:?]+)(?::(\d+))?(?:\?transport=(udp|tcp))?$/i.exec(String(url).trim());
    if (!m) throw new Error(`Not a TURN address: ${url}`);
    const secure = m[1].toLowerCase() === "turns";
    return { url, secure, host: m[2].replace(/^\[|\]$/g, ""), port: Number(m[3]) || (secure ? 5349 : 3478), transport: secure ? "tls" : (m[4] || "udp").toLowerCase() };
};

// The short-lived credentials the website gives each person (live/liveServer.js, coturn "use-auth-secret")
export const timeLimitedCredentials = (secret, name = "turn-check", hours = 1) => {
    const username = `${Math.floor(Date.now() / 1000) + hours * 3600}:${name}`;
    return { username, password: crypto.createHmac("sha1", secret).update(username).digest("base64") };
};

const pad4 = (n) => (4 - (n % 4)) % 4;

const encodeAttr = (type, value) => {
    const header = Buffer.alloc(4);
    header.writeUInt16BE(type, 0);
    header.writeUInt16BE(value.length, 2);
    return Buffer.concat([header, value, Buffer.alloc(pad4(value.length))]);
};

// A STUN message. attrs: [[type, Buffer]]. With `key`, MESSAGE-INTEGRITY is added (and FINGERPRINT after it).
export const buildMessage = (type, attrs = [], { key, transactionId = crypto.randomBytes(12) } = {}) => {
    let body = Buffer.concat(attrs.map(([t, v]) => encodeAttr(t, v)));
    const header = (length) => {
        const h = Buffer.alloc(20);
        h.writeUInt16BE(type, 0);
        h.writeUInt16BE(length, 2);
        h.writeUInt32BE(MAGIC, 4);
        transactionId.copy(h, 8);
        return h;
    };
    if (key) {
        // the HMAC covers the message with its length already counting the 24-byte MESSAGE-INTEGRITY attribute
        const hmac = crypto.createHmac("sha1", key).update(Buffer.concat([header(body.length + 24), body])).digest();
        body = Buffer.concat([body, encodeAttr(ATTR.MESSAGE_INTEGRITY, hmac)]);
    }
    // FINGERPRINT: CRC-32 of everything before it, XOR 0x5354554e
    const crc = (crc32(Buffer.concat([header(body.length + 8), body])) ^ 0x5354554e) >>> 0;
    const fp = Buffer.alloc(4);
    fp.writeUInt32BE(crc, 0);
    body = Buffer.concat([body, encodeAttr(ATTR.FINGERPRINT, fp)]);
    return { buffer: Buffer.concat([header(body.length), body]), transactionId };
};

export const parseMessage = (buf) => {
    if (buf.length < 20 || buf.readUInt32BE(4) !== MAGIC) throw new Error("Not a STUN message");
    const type = buf.readUInt16BE(0);
    const length = buf.readUInt16BE(2);
    const transactionId = buf.subarray(8, 20);
    const attrs = new Map();
    for (let o = 20; o + 4 <= 20 + length;) {
        const t = buf.readUInt16BE(o);
        const l = buf.readUInt16BE(o + 2);
        if (!attrs.has(t)) attrs.set(t, buf.subarray(o + 4, o + 4 + l));
        o += 4 + l + pad4(l);
    }
    return { type, length, transactionId, attrs };
};

// XOR-MAPPED-ADDRESS / XOR-RELAYED-ADDRESS → "1.2.3.4:5678" (IPv4 and IPv6)
export const xorAddress = (value, transactionId) => {
    const family = value[1];
    const port = value.readUInt16BE(2) ^ (MAGIC >>> 16);
    if (family === 0x01) {
        const ip = (value.readUInt32BE(4) ^ MAGIC) >>> 0;
        return `${ip >>> 24}.${(ip >> 16) & 255}.${(ip >> 8) & 255}.${ip & 255}:${port}`;
    }
    const mask = Buffer.concat([Buffer.from([0x21, 0x12, 0xa4, 0x42]), transactionId]);
    const bytes = Buffer.from(value.subarray(4, 20).map((b, i) => b ^ mask[i]));
    const parts = [];
    for (let i = 0; i < 16; i += 2) parts.push(bytes.readUInt16BE(i).toString(16));
    return `[${parts.join(":")}]:${port}`;
};

export const errorOf = (msg) => {
    const v = msg.attrs.get(ATTR.ERROR_CODE);
    return v ? { code: v[2] * 100 + v[3], reason: v.subarray(4).toString("utf8") } : null;
};

// Sends requests over one connection and resolves each response by transaction id
const openConnection = ({ host, port, transport }, timeoutMs) => new Promise((resolve, reject) => {
    const waiting = new Map();
    const deliver = (buf) => {
        try {
            const msg = parseMessage(buf);
            const key = msg.transactionId.toString("hex");
            waiting.get(key)?.(msg);
            waiting.delete(key);
        } catch { /* not for us */ }
    };
    const timer = setTimeout(() => reject(new Error(`No answer from ${host}:${port} (${transport}) within ${timeoutMs / 1000}s`)), timeoutMs);
    const api = (sendRaw, close) => ({
        request: ({ buffer, transactionId }) => new Promise((ok, fail) => {
            const t = setTimeout(() => fail(new Error(`No answer from ${host}:${port} (${transport})`)), timeoutMs);
            waiting.set(transactionId.toString("hex"), (msg) => { clearTimeout(t); ok(msg); });
            sendRaw(buffer);
        }),
        close
    });

    if (transport === "udp") {
        const socket = dgram.createSocket(host.includes(":") ? "udp6" : "udp4");
        socket.on("message", deliver);
        socket.on("error", (e) => { clearTimeout(timer); reject(e); });
        socket.connect(port, host, () => { clearTimeout(timer); resolve(api((b) => socket.send(b), () => socket.close())); });
        return;
    }
    // TCP / TLS: STUN messages are framed by their own length field
    const socket = transport === "tls" ? tls.connect({ host, port, servername: host }) : net.connect({ host, port });
    let pending = Buffer.alloc(0);
    socket.on("data", (chunk) => {
        pending = Buffer.concat([pending, chunk]);
        while (pending.length >= 20) {
            const total = 20 + pending.readUInt16BE(2);
            if (pending.length < total) break;
            deliver(pending.subarray(0, total));
            pending = pending.subarray(total);
        }
    });
    socket.on("error", (e) => { clearTimeout(timer); reject(e); });
    socket.once(transport === "tls" ? "secureConnect" : "connect", () => { clearTimeout(timer); resolve(api((b) => socket.write(b), () => socket.end())); });
});

// STUN Binding: the public address the server sees for us (works on TURN servers and plain STUN servers)
export const binding = async (target, { timeoutMs = 5000 } = {}) => {
    const conn = await openConnection(target, timeoutMs);
    try {
        const msg = await conn.request(buildMessage(TYPES.bindingRequest));
        if (msg.type !== TYPES.bindingSuccess) throw new Error(`Binding failed (type 0x${msg.type.toString(16)})`);
        const xor = msg.attrs.get(ATTR.XOR_MAPPED_ADDRESS);
        return { mapped: xor ? xorAddress(xor, msg.transactionId) : "unknown" };
    } finally {
        conn.close();
    }
};

// TURN Allocate with long-term credentials, then free the allocation. Resolves { relayed, mapped, lifetime }.
export const allocate = async (target, { username, password }, { timeoutMs = 5000 } = {}) => {
    const conn = await openConnection(target, timeoutMs);
    const udpTransport = Buffer.from([17, 0, 0, 0]);
    try {
        // 1. unauthenticated: the server answers 401 with its realm and a nonce
        const first = await conn.request(buildMessage(TYPES.allocateRequest, [[ATTR.REQUESTED_TRANSPORT, udpTransport]]));
        const err = errorOf(first);
        if (first.type === TYPES.allocateSuccess) throw new Error("The server gave a relay without asking for a password: it is an open relay, turn authentication on");
        if (!err || err.code !== 401) throw new Error(`Unexpected answer: ${err ? `${err.code} ${err.reason}` : `type 0x${first.type.toString(16)}`}`);
        const realm = first.attrs.get(ATTR.REALM)?.toString("utf8");
        const nonce = first.attrs.get(ATTR.NONCE);
        if (!realm || !nonce) throw new Error("The server did not send a realm and nonce");

        // 2. authenticated
        const key = crypto.createHash("md5").update(`${username}:${realm}:${password}`).digest();
        const auth = [[ATTR.USERNAME, Buffer.from(username)], [ATTR.REALM, Buffer.from(realm)], [ATTR.NONCE, nonce]];
        const second = await conn.request(buildMessage(TYPES.allocateRequest, [[ATTR.REQUESTED_TRANSPORT, udpTransport], ...auth], { key }));
        if (second.type !== TYPES.allocateSuccess) {
            const e = errorOf(second);
            throw new Error(e?.code === 401 ? `Wrong credentials (401): check that LIVE_TURN_SECRET matches static-auth-secret, and the realm (${realm})` : `Allocate failed: ${e ? `${e.code} ${e.reason}` : "unknown error"}`);
        }
        const relayed = second.attrs.get(ATTR.XOR_RELAYED_ADDRESS);
        const mapped = second.attrs.get(ATTR.XOR_MAPPED_ADDRESS);
        const lifetime = second.attrs.get(ATTR.LIFETIME)?.readUInt32BE(0);

        // 3. free the relay right away
        const lifetimeZero = Buffer.alloc(4);
        await conn.request(buildMessage(TYPES.refreshRequest, [[ATTR.LIFETIME, lifetimeZero], ...auth], { key })).catch(() => {});
        return {
            relayed: relayed ? xorAddress(relayed, second.transactionId) : "unknown",
            mapped: mapped ? xorAddress(mapped, second.transactionId) : "unknown",
            lifetime, realm
        };
    } finally {
        conn.close();
    }
};

// CRC-32 (IEEE), for the FINGERPRINT attribute
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});
const crc32 = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
};
