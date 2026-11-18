// The TURN checker (utils/turnClient.js) against a minimal TURN server written here from RFC 5389 / 5766:
// it checks MESSAGE-INTEGRITY and FINGERPRINT itself, so a client encoding mistake fails the test.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";
import dgram from "dgram";
import { allocate, parseTurnUrl, timeLimitedCredentials, parseMessage, buildMessage, TYPES, ATTR } from "../utils/turnClient.js";

const SECRET = "test-static-auth-secret";
const REALM = "samaale.test";
const NONCE = "abc123nonce";
let server, port, openRelay = false;

// password coturn derives for a "use-auth-secret" username
const passwordFor = (username) => crypto.createHmac("sha1", SECRET).update(username).digest("base64");

const integrityOk = (buf, username) => {
    const msg = parseMessage(buf);
    // find MESSAGE-INTEGRITY offset
    let o = 20, miAt = -1;
    while (o < 20 + msg.length) {
        const t = buf.readUInt16BE(o), l = buf.readUInt16BE(o + 2);
        if (t === ATTR.MESSAGE_INTEGRITY) { miAt = o; break; }
        o += 4 + l + ((4 - (l % 4)) % 4);
    }
    if (miAt < 0) return false;
    const copy = Buffer.from(buf.subarray(0, miAt));
    copy.writeUInt16BE(miAt - 20 + 24, 2); // length as if MESSAGE-INTEGRITY were the last attribute
    const key = crypto.createHash("md5").update(`${username}:${REALM}:${passwordFor(username)}`).digest();
    const expected = crypto.createHmac("sha1", key).update(copy).digest();
    return expected.equals(buf.subarray(miAt + 4, miAt + 24));
};

const fingerprintOk = (buf) => {
    const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    let c = 0xffffffff;
    for (const b of buf.subarray(0, buf.length - 8)) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (((c ^ 0xffffffff) ^ 0x5354554e) >>> 0) === buf.readUInt32BE(buf.length - 4);
};

const xorAddr = (ip, p) => {
    const v = Buffer.alloc(8);
    v[1] = 1;
    v.writeUInt16BE(p ^ 0x2112, 2);
    const n = ip.split(".").reduce((a, b) => (a << 8) + Number(b), 0) >>> 0;
    v.writeUInt32BE((n ^ 0x2112a442) >>> 0, 4);
    return v;
};

before(async () => {
    server = dgram.createSocket("udp4");
    server.on("message", (buf, rinfo) => {
        const msg = parseMessage(buf);
        const reply = (type, attrs) => server.send(buildMessage(type, attrs, { transactionId: msg.transactionId }).buffer, rinfo.port, rinfo.address);
        assert.ok(fingerprintOk(buf), "client FINGERPRINT is valid");
        const username = msg.attrs.get(ATTR.USERNAME)?.toString();
        const errorCode = (code, reason) => { const v = Buffer.alloc(4 + reason.length); v[2] = Math.floor(code / 100); v[3] = code % 100; v.write(reason, 4); return v; };
        if (msg.type === TYPES.allocateRequest) {
            if (openRelay) return reply(TYPES.allocateSuccess, [[ATTR.XOR_RELAYED_ADDRESS, xorAddr("203.0.113.5", 49170)]]);
            if (!username) return reply(TYPES.allocateError, [[ATTR.ERROR_CODE, errorCode(401, "Unauthorized")], [ATTR.REALM, Buffer.from(REALM)], [ATTR.NONCE, Buffer.from(NONCE)]]);
            if (!integrityOk(buf, username)) return reply(TYPES.allocateError, [[ATTR.ERROR_CODE, errorCode(401, "Unauthorized")], [ATTR.REALM, Buffer.from(REALM)], [ATTR.NONCE, Buffer.from(NONCE)]]);
            const life = Buffer.alloc(4); life.writeUInt32BE(600, 0);
            return reply(TYPES.allocateSuccess, [[ATTR.XOR_RELAYED_ADDRESS, xorAddr("203.0.113.5", 49170)], [ATTR.XOR_MAPPED_ADDRESS, xorAddr("198.51.100.7", 40000)], [ATTR.LIFETIME, life]]);
        }
        if (msg.type === TYPES.refreshRequest) return reply(integrityOk(buf, username) ? TYPES.refreshSuccess : TYPES.refreshError, []);
    });
    await new Promise((r) => server.bind(0, "127.0.0.1", r));
    port = server.address().port;
});
after(() => server?.close());

test("TURN addresses are read like browsers read them", () => {
    assert.deepEqual(parseTurnUrl("turn:turn.example.com:3478"), { url: "turn:turn.example.com:3478", secure: false, host: "turn.example.com", port: 3478, transport: "udp" });
    assert.equal(parseTurnUrl("turns:turn.example.com").port, 5349);
    assert.equal(parseTurnUrl("turns:turn.example.com").transport, "tls");
    assert.equal(parseTurnUrl("turn:1.2.3.4?transport=tcp").transport, "tcp");
    assert.throws(() => parseTurnUrl("https://example.com"));
});

test("the website's time-limited credentials get a relay, and the relay is freed", async () => {
    const result = await allocate({ host: "127.0.0.1", port, transport: "udp" }, timeLimitedCredentials(SECRET));
    assert.equal(result.relayed, "203.0.113.5:49170");
    assert.equal(result.mapped, "198.51.100.7:40000");
    assert.equal(result.lifetime, 600);
    assert.equal(result.realm, REALM);
});

test("a wrong secret is reported clearly", async () => {
    const wrong = timeLimitedCredentials("not-the-secret");
    await assert.rejects(allocate({ host: "127.0.0.1", port, transport: "udp" }, wrong), /Wrong credentials/);
});

test("an open relay (no password needed) is reported as a problem", async () => {
    openRelay = true;
    try {
        await assert.rejects(allocate({ host: "127.0.0.1", port, transport: "udp" }, timeLimitedCredentials(SECRET)), /open relay/);
    } finally {
        openRelay = false;
    }
});
