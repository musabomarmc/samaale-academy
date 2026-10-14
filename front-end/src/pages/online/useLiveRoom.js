import { useCallback, useEffect, useRef, useState } from "react";
import { Device } from "mediasoup-client";

// Everything the live room page needs from the server: the WebSocket, the media connection (mediasoup), the people,
// the chat, and what the teacher sends (camera, microphone, screen). The server side is back-end/live/liveServer.js.
//
//   const room = useLiveRoom(classId)
//   room.status   "connecting" | "live" | "denied" | "closed" | "replaced" | "lost"
//   room.streams  { cam, mic, screen, screenAudio }: what the teacher sends, as MediaStreams to play
//   room.local    { cam, screen, mic }: what this teacher is sending (a preview), when they are the host

const CAM_ENCODINGS = [
    { rid: "r0", maxBitrate: 100000, scalabilityMode: "S1T3" },
    { rid: "r1", maxBitrate: 300000, scalabilityMode: "S1T3" },
    { rid: "r2", maxBitrate: 900000, scalabilityMode: "S1T3" }
];

export const useLiveRoom = (classId) => {
    const [state, setState] = useState({ status: "connecting", message: "", code: "", host: false, peerId: null, peers: [], chat: [], hostPresent: false, chatLocked: false, info: null });
    const [streams, setStreams] = useState({});
    const [local, setLocal] = useState({ cam: null, screen: null, mic: false });
    const [audioOnly, setAudioOnlyState] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const r = useRef(null);   // the live connection (replaced on every attempt)
    const localRef = useRef({ cam: null, screen: null, mic: false });

    const request = useCallback((type, data) => new Promise((resolve, reject) => {
        const conn = r.current;
        if (!conn || conn.ws.readyState !== 1) return reject(new Error("Not connected"));
        const id = ++conn.nextId;
        const timer = setTimeout(() => { conn.pending.delete(id); reject(new Error("The server did not answer")); }, 15000);
        conn.pending.set(id, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
        conn.ws.send(JSON.stringify({ id, type, data }));
    }), []);

    useEffect(() => {
        const conn = { ws: null, nextId: 0, pending: new Map(), device: null, recv: null, send: null, producers: {}, consumers: {}, sources: {}, audioOnly: false, ready: null, closed: false, stopped: false };
        r.current = conn;
        const finish = (patch) => setState((s) => (["denied", "closed", "replaced"].includes(s.status) ? s : { ...s, ...patch }));

        const addStream = (source, track) => setStreams((s) => ({ ...s, [source]: new MediaStream([track]) }));
        const dropStream = (source) => setStreams((s) => { const next = { ...s }; delete next[source]; return next; });

        const connectTransport = (transport) => transport.on("connect", ({ dtlsParameters }, ok, fail) =>
            request("connectTransport", { transportId: transport.id, dtlsParameters }).then(ok).catch(fail));

        const consume = async (info) => {
            await conn.ready;
            if (conn.closed || conn.consumers[info.producerId]) return;
            conn.sources[info.producerId] = info.source;
            const data = await request("consume", { producerId: info.producerId, transportId: conn.recv.id, rtpCapabilities: conn.device.rtpCapabilities });
            const consumer = await conn.recv.consume({ id: data.id, producerId: info.producerId, kind: data.kind, rtpParameters: data.rtpParameters });
            conn.consumers[info.producerId] = consumer;
            addStream(info.source, consumer.track);
            if (data.kind === "video" && conn.audioOnly) { consumer.pause(); await request("pauseConsumer", { consumerId: consumer.id }); } else await request("resumeConsumer", { consumerId: consumer.id });
        };

        const setup = async (welcome) => {
            const caps = await request("getRouterRtpCapabilities");
            conn.device = new Device();
            await conn.device.load({ routerRtpCapabilities: caps });
            const recvParams = await request("createTransport", { direction: "recv" });
            conn.recv = conn.device.createRecvTransport(recvParams);
            connectTransport(conn.recv);
            if (welcome.host) {
                const sendParams = await request("createTransport", { direction: "send" });
                conn.send = conn.device.createSendTransport(sendParams);
                connectTransport(conn.send);
                conn.send.on("produce", ({ kind, rtpParameters, appData }, ok, fail) =>
                    request("produce", { transportId: conn.send.id, kind, rtpParameters, source: appData.source }).then(({ id }) => ok({ id })).catch(fail));
            }
        };

        const onMessage = async (event) => {
            let m;
            try { m = JSON.parse(event.data); } catch { return; }
            if (m.id !== undefined) {
                const waiting = conn.pending.get(m.id);
                if (!waiting) return;
                conn.pending.delete(m.id);
                return m.ok ? waiting.resolve(m.data) : waiting.reject(new Error(m.message || "Something went wrong"));
            }
            switch (m.type) {
                case "denied": return setState((s) => ({ ...s, status: "denied", code: m.code, message: m.message }));
                case "closed": return setState((s) => ({ ...s, status: "closed", message: m.message }));
                case "replaced": return setState((s) => ({ ...s, status: "replaced", message: m.message }));
                case "welcome":
                    setState((s) => ({ ...s, status: "live", host: m.host, peerId: m.peerId, peers: m.peers, chat: m.chat, hostPresent: m.hostPresent, chatLocked: m.chatLocked, info: m.live }));
                    conn.ready = setup(m);
                    try {
                        await conn.ready;
                        if (!m.host) await Promise.all(m.producers.map((p) => consume(p).catch(() => {})));
                    } catch (error) {
                        finish({ status: "lost", message: error.message });
                    }
                    return;
                case "peers": return setState((s) => ({ ...s, peers: m.peers, hostPresent: m.hostPresent, chatLocked: m.chatLocked }));
                case "chat": return setState((s) => ({ ...s, chat: [...s.chat.slice(-199), m.entry] }));
                case "newProducer": if (!conn.send) consume(m).catch(() => {}); return;
                case "producerClosed": {
                    const source = conn.sources[m.producerId];
                    conn.consumers[m.producerId]?.close();
                    delete conn.consumers[m.producerId];
                    delete conn.sources[m.producerId];
                    if (source) dropStream(source);
                    return;
                }
                default:
            }
        };

        const url = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws/live?class=${encodeURIComponent(classId)}`;
        const ws = new WebSocket(url);
        conn.ws = ws;
        ws.onmessage = onMessage;
        ws.onclose = () => { if (!conn.stopped) finish({ status: "lost", message: "" }); };
        ws.onerror = () => {};
        const keepAlive = setInterval(() => ws.readyState === 1 && request("ping").catch(() => {}), 20000);

        return () => {
            conn.stopped = true;
            conn.closed = true;
            clearInterval(keepAlive);
            for (const p of Object.values(conn.producers)) { p.track?.stop(); p.close(); }
            conn.send?.close();
            conn.recv?.close();
            ws.close();
            for (const { reject } of conn.pending.values()) reject(new Error("Disconnected"));
        };
    }, [classId, attempt, request]);

    // ---------- teacher: send camera, microphone, screen ----------

    const produce = async (source, track, options = {}) => {
        const conn = r.current;
        const producer = await conn.send.produce({ track, appData: { source }, ...options });
        conn.producers[source] = producer;
        return producer;
    };
    const stopSource = async (source) => {
        const conn = r.current;
        const producer = conn.producers[source];
        if (!producer) return;
        delete conn.producers[source];
        producer.track?.stop();
        producer.close();
        await request("closeProducer", { producerId: producer.id }).catch(() => {});
    };
    const sync = (patch) => {
        const next = { ...localRef.current, ...patch };
        localRef.current = next;
        setLocal(next);
        request("state", { mic: next.mic, cam: Boolean(next.cam), screen: Boolean(next.screen) }).catch(() => {});
    };

    const startCam = async () => {
        const media = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24 } } });
        const track = media.getVideoTracks()[0];
        await produce("cam", track, { encodings: CAM_ENCODINGS, codecOptions: { videoGoogleStartBitrate: 800 } });
        sync({ cam: media });
    };
    const stopCam = async () => { await stopSource("cam"); sync({ cam: null }); };

    const toggleMic = async () => {
        const conn = r.current;
        const producer = conn.producers.mic;
        if (!producer) {
            const media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
            await produce("mic", media.getAudioTracks()[0], { codecOptions: { opusDtx: true, opusFec: true } });
            return sync({ mic: true });
        }
        if (producer.paused) producer.resume(); else producer.pause();
        sync({ mic: !producer.paused });
    };

    const stopScreen = async () => {
        await stopSource("screen");
        await stopSource("screenAudio");
        sync({ screen: null });
    };
    const startScreen = async () => {
        const media = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15 } }, audio: true });
        const video = media.getVideoTracks()[0];
        await produce("screen", video, { encodings: [{ maxBitrate: 1500000 }], codecOptions: { videoGoogleStartBitrate: 1000 } });
        const audio = media.getAudioTracks()[0];
        if (audio) await produce("screenAudio", audio);
        // the browser's own "Stop sharing" button
        video.addEventListener("ended", () => stopScreen());
        sync({ screen: media });
    };

    // ---------- everyone ----------

    const setAudioOnly = async (on) => {
        const conn = r.current;
        conn.audioOnly = on;
        setAudioOnlyState(on);
        for (const consumer of Object.values(conn.consumers)) {
            if (consumer.kind !== "video") continue;
            if (on) { consumer.pause(); await request("pauseConsumer", { consumerId: consumer.id }).catch(() => {}); }
            else { await request("resumeConsumer", { consumerId: consumer.id }).catch(() => {}); consumer.resume(); }
        }
    };

    return {
        ...state, streams, local, audioOnly,
        reconnect: () => {
            setState((s) => ({ ...s, status: "connecting", message: "", code: "", peers: [], chat: [] }));
            setStreams({});
            localRef.current = { cam: null, screen: null, mic: false };
            setLocal(localRef.current);
            setAttempt((n) => n + 1);
        },
        sendChat: (text) => request("chat", { text }).then(() => "", (e) => e.message),
        raiseHand: (up) => request("hand", { up }).catch(() => {}),
        lowerHand: (peerId) => request("lowerHand", { peerId }).catch(() => {}),
        lockChat: (locked) => request("lockChat", { locked }).catch(() => {}),
        endClass: () => request("endClass").catch(() => {}),
        startCam, stopCam, toggleMic, startScreen, stopScreen, setAudioOnly
    };
};
