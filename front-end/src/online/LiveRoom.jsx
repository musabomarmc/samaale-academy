import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Hand, Loader2, MessageSquare, Mic, MicOff, Maximize2, Monitor, MonitorOff, PhoneOff, Radio, RefreshCw, Send, Users, Video, VideoOff, Volume2, VolumeX, WifiOff, Headphones } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { useLiveRoom } from "./useLiveRoom.js";
import { useT, verbatim } from "../i18n/online.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";

// Plays a MediaStream (the teacher's camera or screen, or a preview of your own)
const Player = ({ stream, muted = true, className = "", contain = false }) => {
    const ref = useRef(null);
    useEffect(() => {
        if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream || null;
    }, [stream]);
    return <video ref={ref} autoPlay playsInline muted={muted} className={`${className} ${contain ? "object-contain" : "object-cover"}`} />;
};

// Plays sound only (the teacher's microphone, or sound from a shared screen). Browsers may block it until the person taps.
const Sound = ({ stream, volume, onBlocked }) => {
    const ref = useRef(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.srcObject = stream || null;
        el.volume = volume;
        if (stream) el.play().catch(() => onBlocked(true));
    }, [stream, volume, onBlocked]);
    return <audio ref={ref} autoPlay />;
};

const timeText = (ms) => new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const Dot = ({ on }) => <span className={`inline-block h-2 w-2 rounded-full ${on ? "bg-emerald-500" : "bg-gray-400"}`} />;

const Control = ({ Icon, label, on, danger, onClick, disabled }) => (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} title={label}
        className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${danger ? "bg-red-600 text-white hover:bg-red-700" : on ? "bg-white text-gray-900" : "bg-white/10 text-white hover:bg-white/20"}`}>
        <Icon className="h-4 w-4" /> <span className="hidden sm:inline">{label}</span>
    </button>
);

// A full-screen message (cannot enter, class ended, connection lost)
const Notice = ({ icon: Icon, title, text, children }) => (
    <div className="flex min-h-dvh items-center justify-center bg-gray-950 p-6 text-center text-white">
        <div className="max-w-md">
            <Icon className="mx-auto h-12 w-12 text-blue-400" />
            <h1 className="mt-4 text-2xl font-extrabold">{title}</h1>
            {text && <p className="mt-2 text-gray-300">{text}</p>}
            <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
        </div>
    </div>
);

// The live room: our own live class. The teacher sends camera, microphone and screen; students watch, chat and raise a hand.
const LiveRoom = () => {
    const t = useT();
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useApi();
    const room = useLiveRoom(id);
    const [tab, setTab] = useState("chat");
    const [text, setText] = useState("");
    const [chatError, setChatError] = useState("");
    const [volume, setVolume] = useState(1);
    const [soundBlocked, setSoundBlocked] = useState(false);
    const [problem, setProblem] = useState("");
    const [busy, setBusy] = useState("");
    const stage = useRef(null);
    const chatEnd = useRef(null);
    const back = user?.role === "student" ? "/online/classroom" : "/online/lessons";

    useEffect(() => { chatEnd.current?.scrollIntoView({ block: "end" }); }, [room.chat.length, tab]);
    const hand = Boolean(room.peers.find((p) => p.id === room.peerId)?.hand);

    if (room.status === "denied") {
        const messages = { NOT_OPEN: t("The class is not open yet. Come back a little later."), ENDED: t("This class has ended."), CANCELLED: t("This class was cancelled."), FEE_DUE: t("Pay the course fee to open your classroom."), ROOM_FULL: t("This class is full."), NOT_FOUND: t("This live class was not found.") };
        return <Notice icon={WifiOff} title={t("You cannot enter this class")} text={messages[room.code] || t(room.message)}><Link to={back} className="rounded-xl bg-blue-600 px-5 py-2.5 font-semibold hover:bg-blue-700">{t("Back")}</Link></Notice>;
    }
    if (room.status === "closed") return <Notice icon={Radio} title={t("The class has ended")} text={t("Thank you for joining!")}><Link to={back} className="rounded-xl bg-blue-600 px-5 py-2.5 font-semibold hover:bg-blue-700">{t("Back")}</Link></Notice>;
    if (room.status === "replaced") return <Notice icon={Users} title={t("You joined this class somewhere else")} text={t("Only one device at a time can be in the class.")}><button type="button" onClick={room.reconnect} className="rounded-xl bg-blue-600 px-5 py-2.5 font-semibold hover:bg-blue-700">{t("Use this device instead")}</button></Notice>;
    if (room.status === "lost") return <Notice icon={WifiOff} title={t("Connection lost")} text={t("Check your internet connection and try again.")}><button type="button" onClick={room.reconnect} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 font-semibold hover:bg-blue-700"><RefreshCw className="h-4 w-4" /> {t("Rejoin")}</button><Link to={back} className="rounded-xl bg-white/10 px-5 py-2.5 font-semibold hover:bg-white/20">{t("Leave")}</Link></Notice>;
    if (room.status === "connecting") return <div className="flex min-h-dvh items-center justify-center bg-gray-950"><Loader2 className="h-10 w-10 animate-spin text-blue-400" /></div>;

    const viewers = room.peers.filter((p) => p.role === "viewer");
    const host = room.peers.find((p) => p.role === "host");
    // what the stage shows: the shared screen if there is one (with the camera as a small picture), otherwise the camera
    const main = room.host ? room.local.screen || room.local.cam : room.streams.screen || room.streams.cam;
    const small = (room.host ? room.local.screen && room.local.cam : room.streams.screen && room.streams.cam) ? (room.host ? room.local.cam : room.streams.cam) : null;
    const showVideo = main && !room.audioOnly;

    const run = async (name, action) => {
        setBusy(name);
        setProblem("");
        try { await action(); } catch (error) { setProblem(error?.name === "NotAllowedError" ? t("Allow the camera, microphone or screen in your browser, then try again.") : error?.name === "NotFoundError" ? t("No camera or microphone was found.") : error?.message || t("Something went wrong")); }
        setBusy("");
    };
    const send = async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        const error = await room.sendChat(text);
        setChatError(error);
        if (!error) setText("");
    };
    const leave = () => navigate(back);
    const end = async () => {
        if (!await confirmDialog(t("End the class for everyone?"))) return;
        await room.endClass();
    };

    return (
        <div className="flex min-h-dvh flex-col bg-gray-950 text-white lg:h-dvh">
            <header className="flex flex-wrap items-center gap-3 border-b border-white/10 px-4 py-3">
                <Link to={back} onClick={(e) => { e.preventDefault(); leave(); }} aria-label={t("Leave")} className="rounded-lg p-2 text-gray-300 hover:bg-white/10"><ArrowLeft className="h-5 w-5" /></Link>
                <div className="min-w-0 flex-1">
                    <h1 className="truncate text-lg font-bold">{verbatim(room.info?.title)}</h1>
                    <p className="text-xs text-gray-400">{room.info && `${timeText(room.info.startsAt)} · ${t("{{n}} minutes", { n: room.info.durationMinutes })}`}</p>
                </div>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${room.hostPresent ? "bg-red-600" : "bg-gray-700"}`}>
                    <Radio className="h-3.5 w-3.5" /> {room.hostPresent ? t("LIVE") : t("Waiting")}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm text-gray-300"><Users className="h-4 w-4" /> {viewers.length}</span>
            </header>

            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <main className="flex min-h-0 flex-1 flex-col">
                    <div ref={stage} className="relative flex flex-1 items-center justify-center bg-black lg:min-h-0" style={{ minHeight: "42vh" }}>
                        {showVideo ? (
                            <>
                                <Player stream={main} muted contain={Boolean(room.streams.screen || room.local.screen)} className="absolute inset-0 h-full w-full" />
                                {small && <Player stream={small} muted className="absolute bottom-3 right-3 h-28 w-44 rounded-xl border border-white/20 shadow-lg" />}
                            </>
                        ) : (
                            <div className="p-6 text-center text-gray-300">
                                {room.audioOnly && room.hostPresent ? <><Headphones className="mx-auto h-12 w-12 text-blue-400" /><p className="mt-3 font-semibold">{t("Audio only: video is off to save data")}</p></>
                                    : room.host ? <><Video className="mx-auto h-12 w-12 text-blue-400" /><p className="mt-3 font-semibold">{t("Turn on your camera or share your screen to start teaching")}</p></>
                                        : room.hostPresent ? <><Loader2 className="mx-auto h-10 w-10 animate-spin text-blue-400" /><p className="mt-3 font-semibold">{t("The teacher has not turned on the camera yet")}</p></>
                                            : <><Radio className="mx-auto h-12 w-12 text-blue-400" /><p className="mt-3 text-lg font-bold">{t("Waiting for the teacher to start")}</p><p className="mt-1 text-sm">{t("The class begins as soon as your teacher joins.")}</p></>}
                            </div>
                        )}
                        {!room.host && host && <span className="absolute left-3 top-3 rounded-lg bg-black/60 px-2.5 py-1 text-xs font-semibold">{verbatim(host.name)} {host.mic ? <Mic className="ml-1 inline h-3 w-3" /> : <MicOff className="ml-1 inline h-3 w-3 text-red-400" />}</span>}
                        {!room.host && <Sound stream={room.streams.mic} volume={volume} onBlocked={setSoundBlocked} />}
                        {!room.host && <Sound stream={room.streams.screenAudio} volume={volume} onBlocked={setSoundBlocked} />}
                        {soundBlocked && !room.host && (
                            <button type="button" onClick={() => { document.querySelectorAll("audio").forEach((a) => a.play().catch(() => {})); setSoundBlocked(false); }} className="absolute inset-x-0 top-12 mx-auto w-fit rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold shadow-lg">
                                <Volume2 className="mr-1.5 inline h-4 w-4" /> {t("Tap to turn the sound on")}
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 border-t border-white/10 px-3 py-3">
                        {room.host ? (
                            <>
                                <Control Icon={room.local.mic ? Mic : MicOff} label={room.local.mic ? t("Mute") : t("Microphone")} on={room.local.mic} disabled={busy === "mic"} onClick={() => run("mic", room.toggleMic)} />
                                <Control Icon={room.local.cam ? Video : VideoOff} label={room.local.cam ? t("Stop camera") : t("Camera")} on={Boolean(room.local.cam)} disabled={busy === "cam"} onClick={() => run("cam", room.local.cam ? room.stopCam : room.startCam)} />
                                <Control Icon={room.local.screen ? MonitorOff : Monitor} label={room.local.screen ? t("Stop sharing") : t("Share screen")} on={Boolean(room.local.screen)} disabled={busy === "screen"} onClick={() => run("screen", room.local.screen ? room.stopScreen : room.startScreen)} />
                                <Control Icon={MessageSquare} label={room.chatLocked ? t("Allow chat") : t("Pause chat")} on={room.chatLocked} onClick={() => room.lockChat(!room.chatLocked)} />
                                <Control Icon={PhoneOff} label={t("End class")} danger onClick={end} />
                            </>
                        ) : (
                            <>
                                <Control Icon={Hand} label={hand ? t("Lower hand") : t("Raise hand")} on={hand} onClick={() => room.raiseHand(!hand)} />
                                <Control Icon={Headphones} label={t("Audio only")} on={room.audioOnly} onClick={() => room.setAudioOnly(!room.audioOnly)} />
                                <Control Icon={volume ? Volume2 : VolumeX} label={volume ? t("Mute") : t("Unmute")} on={!volume} onClick={() => setVolume(volume ? 0 : 1)} />
                                <Control Icon={Maximize2} label={t("Full screen")} onClick={() => stage.current?.requestFullscreen?.()} />
                                <Control Icon={PhoneOff} label={t("Leave")} danger onClick={leave} />
                            </>
                        )}
                    </div>
                    {problem && <p role="alert" className="border-t border-white/10 bg-red-950/50 px-4 py-2 text-center text-sm text-red-200">{problem}</p>}
                </main>

                <aside className="flex h-80 w-full flex-col border-t border-white/10 bg-gray-900 lg:h-auto lg:w-80 lg:border-l lg:border-t-0">
                    <div role="tablist" className="flex border-b border-white/10">
                        {[["chat", t("Chat"), MessageSquare], ["people", t("People ({{n}})", { n: viewers.length + (host ? 1 : 0) }), Users]].map(([key, label, Icon]) => (
                            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                                className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-3 text-sm font-semibold ${tab === key ? "border-b-2 border-blue-500 text-white" : "text-gray-400 hover:text-white"}`}>
                                <Icon className="h-4 w-4" /> {label}
                                {key === "people" && room.host && viewers.some((p) => p.hand) && <Hand className="h-3.5 w-3.5 text-amber-400" />}
                            </button>
                        ))}
                    </div>

                    {tab === "chat" ? (
                        <>
                            <ol className="flex-1 space-y-2.5 overflow-y-auto p-3 text-sm" aria-live="polite">
                                {!room.chat.length && <li className="py-6 text-center text-gray-500">{t("No messages yet.")}</li>}
                                {room.chat.map((m) => (
                                    <li key={m.id}>
                                        <span className={`font-semibold ${m.role === "host" ? "text-amber-300" : "text-blue-300"}`}>{verbatim(m.name)}</span>
                                        <span className="ml-1.5 text-[11px] text-gray-500">{timeText(m.at)}</span>
                                        <p className="break-words text-gray-100">{verbatim(m.text)}</p>
                                    </li>
                                ))}
                                <li ref={chatEnd} />
                            </ol>
                            <form onSubmit={send} className="border-t border-white/10 p-3">
                                {chatError && <p role="alert" className="mb-1.5 text-xs text-red-300">{t(chatError)}</p>}
                                {room.chatLocked && !room.host && <p className="mb-1.5 text-xs text-amber-300">{t("The teacher has paused the chat")}</p>}
                                <div className="flex gap-2">
                                    <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} disabled={room.chatLocked && !room.host} placeholder={t("Write a message…")} aria-label={t("Message")}
                                        className="min-w-0 flex-1 rounded-xl border border-white/10 bg-gray-800 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:opacity-50" />
                                    <button type="submit" disabled={room.chatLocked && !room.host} aria-label={t("Send")} className="rounded-xl bg-blue-600 px-3 hover:bg-blue-700 disabled:opacity-50"><Send className="h-4 w-4" /></button>
                                </div>
                            </form>
                        </>
                    ) : (
                        <ul className="flex-1 space-y-1 overflow-y-auto p-3 text-sm">
                            {host && <li className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2"><Dot on={host.mic} /> <span className="flex-1 truncate font-semibold text-amber-300">{verbatim(host.name)}</span><span className="text-xs text-gray-400">{t("Teacher")}</span></li>}
                            {[...viewers].sort((a, b) => Number(b.hand) - Number(a.hand)).map((p) => (
                                <li key={p.id} className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-white/5">
                                    <Dot on />
                                    <span className="flex-1 truncate">{verbatim(p.name)}{p.id === room.peerId && ` (${t("you")})`}</span>
                                    {p.hand && (room.host
                                        ? <button type="button" onClick={() => room.lowerHand(p.id)} className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-1 text-xs font-semibold text-amber-300" title={t("Lower hand")}><Hand className="h-3.5 w-3.5" /> {t("Lower")}</button>
                                        : <Hand className="h-4 w-4 text-amber-400" />)}
                                </li>
                            ))}
                            {!viewers.length && <li className="py-6 text-center text-gray-500">{t("No students yet.")}</li>}
                        </ul>
                    )}
                </aside>
            </div>
        </div>
    );
};

export default LiveRoom;
