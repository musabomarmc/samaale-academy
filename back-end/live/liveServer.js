import crypto from "crypto";
import os from "os";
import { WebSocketServer } from "ws";
import * as mediasoup from "mediasoup";
import userTable from "../models/auth.model.js";
import { signedInAccount } from "../middleware/auth.middleware.js";
import { trustedOrigin } from "../middleware/security.js";
import { liveRoomAccess, markLiveStarted, markLiveEnded, recordRoomVisit } from "../controllers/onlineLive.controller.js";

// The live room of the Online program: our own video classes, no Zoom or Google Meet.
//
// One SFU (mediasoup, running inside this server) per class: the teacher sends their camera, microphone and screen once,
// and the server forwards it to every student. Students only receive, chat and raise a hand. Signalling runs over a
// WebSocket at /ws/live?class=<id> (the sign-in cookie decides who you are and whether you may enter, see liveRoomAccess).
//
// Settings (.env, see DEPLOYMENT.md):
//   LIVE_ANNOUNCED_IP   the server's public IP address (required in production: browsers connect media to it)
//   LIVE_LISTEN_IP      address to listen on (default 0.0.0.0 when LIVE_ANNOUNCED_IP is set)
//   LIVE_MIN_PORT / LIVE_MAX_PORT   UDP+TCP ports for media (default 40000–40499): open them in the firewall
//   LIVE_MAX_VIEWERS    students per class (default 200)

const MAX_VIEWERS = Number(process.env.LIVE_MAX_VIEWERS) || 200;
const MAX_CHAT = 200;
const MEDIA_CODECS = [
    { kind: "audio", mimeType: "audio/opus", clockRate: 48000, channels: 2 },
    { kind: "video", mimeType: "video/VP8", clockRate: 90000, parameters: { "x-google-start-bitrate": 600 } },
    { kind: "video", mimeType: "video/H264", clockRate: 90000, parameters: { "packetization-mode": 1, "profile-level-id": "42e01f", "level-asymmetry-allowed": 1, "x-google-start-bitrate": 600 } }
];
const SOURCES = ["cam", "mic", "screen", "screenAudio"];

// ---------- the media server ----------

let workerPromise = null;
const rooms = new Map();

const getWorker = () => {
    workerPromise ??= mediasoup.createWorker({
        logLevel: "warn",
        rtcMinPort: Number(process.env.LIVE_MIN_PORT) || 40000,
        rtcMaxPort: Number(process.env.LIVE_MAX_PORT) || 40499
    }).then((worker) => {
        worker.on("died", () => {
            console.error("Live room media worker died; closing every room");
            workerPromise = null;
            for (const room of rooms.values()) closeRoom(room, "The live room restarted. Please rejoin.");
        });
        return worker;
    });
    return workerPromise;
};

// Where browsers send media: the public address in production, this machine's addresses while developing
const listenInfos = () => {
    const announced = process.env.LIVE_ANNOUNCED_IP;
    const base = announced
        ? [{ ip: process.env.LIVE_LISTEN_IP || "0.0.0.0", announcedAddress: announced }]
        : [{ ip: "127.0.0.1" }, ...Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal).map((i) => ({ ip: i.address }))];
    return base.flatMap((info) => [{ protocol: "udp", ...info }, { protocol: "tcp", ...info }]);
};

// TURN relay for learners whose network blocks direct connections (strict mobile or office networks).
// LIVE_TURN_URLS: comma-separated, e.g. "turn:turn.samaaleacademy.com:3478,turns:turn.samaaleacademy.com:5349".
// With LIVE_TURN_SECRET (coturn "use-auth-secret"), each person gets a password valid for 12 hours, so no lasting
// password is ever sent to browsers. Otherwise LIVE_TURN_USERNAME / LIVE_TURN_CREDENTIAL are sent as they are.
const iceServers = (peerId) => {
    const urls = String(process.env.LIVE_TURN_URLS || "").split(",").map((u) => u.trim()).filter(Boolean);
    if (!urls.length) return undefined;
    const secret = process.env.LIVE_TURN_SECRET;
    if (secret) {
        const username = `${Math.floor(Date.now() / 1000) + 12 * 3600}:${peerId}`;
        return [{ urls, username, credential: crypto.createHmac("sha1", secret).update(username).digest("base64") }];
    }
    return [{ urls, username: process.env.LIVE_TURN_USERNAME, credential: process.env.LIVE_TURN_CREDENTIAL }];
};

const getRoom = async (classId) => {
    let room = rooms.get(classId);
    if (room) return room;
    const worker = await getWorker();
    // another connection may have created it while the worker was starting
    room = rooms.get(classId);
    if (room) return room;
    const router = await worker.createRouter({ mediaCodecs: MEDIA_CODECS });
    room = { id: classId, router, peers: new Map(), chat: [], chatLocked: false, ended: false };
    rooms.set(classId, room);
    return room;
};

const send = (peer, message) => peer.ws.readyState === 1 && peer.ws.send(JSON.stringify(message));
const broadcast = (room, message, except) => { for (const peer of room.peers.values()) if (peer !== except) send(peer, message); };
const publicPeer = (peer) => ({ id: peer.id, name: peer.user.name, role: peer.host ? "host" : "viewer", hand: peer.hand, mic: peer.state.mic, cam: peer.state.cam, screen: peer.state.screen });
const sendPeers = (room) => broadcast(room, { type: "peers", peers: [...room.peers.values()].map(publicPeer), hostPresent: hostPresent(room), chatLocked: room.chatLocked });
const hostPresent = (room) => [...room.peers.values()].some((p) => p.host);
const producersOf = (room) => [...room.peers.values()].flatMap((p) => [...p.producers.values()].map((producer) => ({ producerId: producer.id, peerId: p.id, kind: producer.kind, source: producer.appData.source })));

const closeRoom = (room, message) => {
    if (room.closed) return;
    room.closed = true;
    rooms.delete(room.id);
    for (const peer of room.peers.values()) {
        if (message) send(peer, { type: "closed", message });
        peer.ws.close();
    }
    room.router.close();
};

// A peer left (or lost the connection): free its media, tell the others, remember how long a student stayed
const dropPeer = (room, peer) => {
    if (!room.peers.delete(peer.id)) return;
    for (const producer of peer.producers.values()) broadcast(room, { type: "producerClosed", producerId: producer.id });
    for (const transport of peer.transports.values()) transport.close();
    if (!peer.host) recordRoomVisit(room.id, peer.user.id, Math.round((Date.now() - peer.joinedAt) / 60000)).catch((e) => console.error("Could not record room visit:", e.message));
    if (!room.peers.size) return closeRoom(room);
    sendPeers(room);
};

// ---------- requests from a peer ----------

const need = (condition, message) => { if (!condition) throw new Error(message); };
const clean = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

const handlers = {
    getRouterRtpCapabilities: (room) => room.router.rtpCapabilities,

    async createTransport(room, peer, { direction }) {
        need(["send", "recv"].includes(direction), "Unknown transport");
        need(direction === "recv" || peer.host, "Only the teacher can send video");
        const transport = await room.router.createWebRtcTransport({
            listenInfos: listenInfos(), enableUdp: true, enableTcp: true, preferUdp: true, initialAvailableOutgoingBitrate: 600000
        });
        transport.appData = { peerId: peer.id, direction };
        peer.transports.set(transport.id, transport);
        const ice = iceServers(peer.id);
        return { id: transport.id, iceParameters: transport.iceParameters, iceCandidates: transport.iceCandidates, dtlsParameters: transport.dtlsParameters, ...(ice && { iceServers: ice }) };
    },

    async connectTransport(room, peer, { transportId, dtlsParameters }) {
        const transport = peer.transports.get(transportId);
        need(transport, "Unknown transport");
        await transport.connect({ dtlsParameters });
        return {};
    },

    async produce(room, peer, { transportId, kind, rtpParameters, source }) {
        need(peer.host, "Only the teacher can send video");
        need(SOURCES.includes(source) && ["audio", "video"].includes(kind), "Unknown media");
        const transport = peer.transports.get(transportId);
        need(transport && transport.appData.direction === "send", "Unknown transport");
        // one stream per source: a new camera replaces the old one
        for (const old of [...peer.producers.values()].filter((p) => p.appData.source === source)) {
            old.close();
            peer.producers.delete(old.id);
            broadcast(room, { type: "producerClosed", producerId: old.id });
        }
        const producer = await transport.produce({ kind, rtpParameters, appData: { peerId: peer.id, source } });
        peer.producers.set(producer.id, producer);
        producer.on("transportclose", () => peer.producers.delete(producer.id));
        broadcast(room, { type: "newProducer", producerId: producer.id, peerId: peer.id, kind, source }, peer);
        return { id: producer.id };
    },

    closeProducer(room, peer, { producerId }) {
        const producer = peer.producers.get(producerId);
        need(producer, "Unknown stream");
        producer.close();
        peer.producers.delete(producerId);
        broadcast(room, { type: "producerClosed", producerId });
        return {};
    },

    async consume(room, peer, { producerId, transportId, rtpCapabilities }) {
        const transport = peer.transports.get(transportId);
        need(transport && transport.appData.direction === "recv", "Unknown transport");
        need(room.router.canConsume({ producerId, rtpCapabilities }), "Your browser cannot play this stream");
        // start paused: the browser resumes it once it is ready to play, so no first frames are lost
        const consumer = await transport.consume({ producerId, rtpCapabilities, paused: true });
        peer.consumers.set(consumer.id, consumer);
        consumer.on("transportclose", () => peer.consumers.delete(consumer.id));
        consumer.on("producerclose", () => {
            peer.consumers.delete(consumer.id);
            send(peer, { type: "producerClosed", producerId });
        });
        return { id: consumer.id, producerId, kind: consumer.kind, rtpParameters: consumer.rtpParameters };
    },

    async resumeConsumer(room, peer, { consumerId }) {
        const consumer = peer.consumers.get(consumerId);
        need(consumer, "Unknown stream");
        await consumer.resume();
        return {};
    },

    async pauseConsumer(room, peer, { consumerId }) {
        const consumer = peer.consumers.get(consumerId);
        need(consumer, "Unknown stream");
        await consumer.pause();
        return {};
    },

    // what the teacher is sending right now (shown as icons next to their name)
    state(room, peer, { mic, cam, screen }) {
        need(peer.host, "Only the teacher can do this");
        peer.state = { mic: Boolean(mic), cam: Boolean(cam), screen: Boolean(screen) };
        sendPeers(room);
        return {};
    },

    hand(room, peer, { up }) {
        need(!peer.host, "Only students raise a hand");
        peer.hand = Boolean(up);
        sendPeers(room);
        return {};
    },

    chat(room, peer, { text }) {
        const body = clean(text, 500);
        need(body, "Write a message first");
        need(peer.host || !room.chatLocked, "The teacher has paused the chat");
        const now = Date.now();
        need(now - peer.lastChat > 800, "You are sending messages too fast");
        peer.lastChat = now;
        const entry = { id: crypto.randomUUID(), peerId: peer.id, name: peer.user.name, role: peer.host ? "host" : "viewer", text: body, at: now };
        room.chat.push(entry);
        if (room.chat.length > MAX_CHAT) room.chat.shift();
        broadcast(room, { type: "chat", entry });
        return {};
    },

    lockChat(room, peer, { locked }) {
        need(peer.host, "Only the teacher can do this");
        room.chatLocked = Boolean(locked);
        sendPeers(room);
        return {};
    },

    // a student who left their hand up can be lowered by the teacher
    lowerHand(room, peer, { peerId }) {
        need(peer.host, "Only the teacher can do this");
        const target = room.peers.get(peerId);
        need(target, "That student has left");
        target.hand = false;
        sendPeers(room);
        return {};
    },

    async endClass(room, peer) {
        need(peer.host, "Only the teacher can end the class");
        room.ended = true;
        await markLiveEnded(room.id);
        closeRoom(room, "The class has ended. Thank you for joining!");
        return {};
    },

    ping: () => ({})
};

// ---------- connections ----------

const onConnection = async (ws, req, account, classId) => {
    const deny = (code, message) => { ws.send(JSON.stringify({ type: "denied", code, message })); ws.close(); };
    try {
        const user = await userTable.findById(account.id, "fullName firstName role status");
        if (!user || user.status !== "active") return deny("NOT_FOUND", "Please sign in again");
        const access = await liveRoomAccess(user, classId);
        if (access.error) return deny(access.code, access.error);

        const room = await getRoom(classId);
        if (room.ended) return deny("ENDED", "This class has ended");
        if (!access.host && [...room.peers.values()].filter((p) => !p.host).length >= MAX_VIEWERS) return deny("ROOM_FULL", "This class is full");

        // one connection per person: opening the room somewhere else replaces the older one
        for (const other of [...room.peers.values()]) {
            if (other.user.id === String(user._id)) {
                send(other, { type: "replaced", message: "You joined this class somewhere else" });
                other.ws.close();
                dropPeer(room, other);
            }
        }

        const peer = {
            id: crypto.randomUUID(), ws, host: access.host, hand: false, joinedAt: Date.now(), lastChat: 0,
            user: { id: String(user._id), name: user.fullName || user.firstName || "Guest" },
            state: { mic: false, cam: false, screen: false },
            transports: new Map(), producers: new Map(), consumers: new Map()
        };
        room.peers.set(peer.id, peer);
        if (peer.host) markLiveStarted(classId).catch(() => {});

        ws.on("message", async (raw) => {
            let message;
            try { message = JSON.parse(raw.toString()); } catch { return; }
            // only the room's own message types (never inherited names such as "constructor")
            const handler = typeof message?.type === "string" && Object.hasOwn(handlers, message.type) ? handlers[message.type] : null;
            if (!handler || typeof message.id !== "number") return;
            try {
                const data = await handler(room, peer, message.data || {});
                send(peer, { id: message.id, ok: true, data });
            } catch (error) {
                send(peer, { id: message.id, ok: false, message: error.message });
            }
        });
        ws.on("close", () => dropPeer(room, peer));
        ws.on("error", () => ws.terminate());
        ws.isAlive = true;
        ws.on("pong", () => { ws.isAlive = true; });

        send(peer, {
            type: "welcome", peerId: peer.id, host: peer.host, chat: room.chat, producers: producersOf(room),
            peers: [...room.peers.values()].map(publicPeer), hostPresent: hostPresent(room), chatLocked: room.chatLocked,
            live: { id: String(access.live._id), title: access.live.title, startsAt: access.live.startsAt, durationMinutes: access.live.durationMinutes }
        });
        sendPeers(room);
    } catch (error) {
        console.error("Live room connection failed:", error);
        deny("ERROR", "The live room could not be opened. Please try again.");
    }
};

// Attaches the live room to the HTTP server: WebSocket upgrades to /ws/live
export const attachLiveServer = (httpServer) => {
    const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
    httpServer.on("upgrade", async (req, socket, head) => {
        const url = new URL(req.url, "http://localhost");
        if (url.pathname !== "/ws/live") return socket.destroy();
        // only pages of this site may open it (the sign-in cookie would otherwise work from any website)
        const origin = req.headers.origin;
        if (origin && !trustedOrigin(req, origin)) return socket.destroy();
        const account = await signedInAccount(req).catch(() => null);
        if (!account) {
            socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");
            return socket.destroy();
        }
        wss.handleUpgrade(req, socket, head, (ws) => onConnection(ws, req, account, url.searchParams.get("class")));
    });
    // drop connections that stopped answering (a closed laptop, a lost signal)
    const timer = setInterval(() => {
        for (const ws of wss.clients) {
            if (ws.isAlive === false) { ws.terminate(); continue; }
            ws.isAlive = false;
            ws.ping();
        }
    }, 25000);
    timer.unref();
    return wss;
};

// Closes every room (the server is shutting down)
export const closeLiveRooms = () => { for (const room of [...rooms.values()]) closeRoom(room, "The server is restarting. Please rejoin in a minute."); };
