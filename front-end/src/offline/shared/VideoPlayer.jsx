import { useEffect, useRef, useState } from "react";
import { Check, FileText, Gauge, Maximize, Minimize, Pause, Play, RotateCcw, RotateCw, Volume1, Volume2, VolumeX } from "lucide-react";
import { useT } from "../../i18n/online.js";
import { useVideoLoading, VideoLoadingOverlay } from "../../components/VideoLoading.jsx";

// Lesson video with its own controls, made for both mouse and touch:
// - phones have no hover, so a tap shows the controls; they hide again 3 s after the video starts playing
// - buttons are at least 40 px (44 px for the main ones) so they are easy to tap
// - fullscreen keeps these controls (the whole frame goes fullscreen); iPhones use their own video fullscreen
// - works in portrait and landscape: the picture is never taller than the screen
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const HIDE_AFTER = 3000;

const clock = (value) => {
    if (!Number.isFinite(value) || value < 0) return "0:00";
    const s = Math.floor(value), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
};
const savedSpeed = () => {
    try { const v = Number(localStorage.getItem("samaale.videoSpeed")); return SPEEDS.includes(v) ? v : 1; } catch { return 1; }
};
const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
const isTouchScreen = () => window.matchMedia?.("(pointer: coarse)").matches;
// Turning the screen sideways: only some phone browsers allow it, and only in fullscreen; elsewhere nothing happens
const lockLandscape = async () => {
    try { await screen.orientation?.lock?.("landscape"); } catch { /* not supported here */ }
};
const unlockRotation = () => {
    try { screen.orientation?.unlock?.(); } catch { /* not supported here */ }
};

const RANGE = `w-full cursor-pointer appearance-none bg-transparent accent-(--solid) focus:outline-none
    [&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-transparent
    [&::-webkit-slider-thumb]:-mt-[5px] [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow [&::-webkit-slider-thumb]:ring-2 [&::-webkit-slider-thumb]:ring-(--solid)
    [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-transparent
    [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white`;
const ICON_BUTTON = "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/15 active:bg-white/25 sm:h-9 sm:w-9";

const VideoPlayer = (
    {
        src, title, videoRef, frameRef,
        isPlaying, isMuted, progress,
        currentTime, duration, onTogglePlay,
        onToggleMute, onSeek, onSkip,
        onTimeUpdate, onLoadedMetadata, onPlay,
        onPause, onEnded }
) => {
    const t = useT();
    const [shown, setShown] = useState(true);              // controls visible
    const [speed, setSpeed] = useState(savedSpeed);
    const [speedOpen, setSpeedOpen] = useState(false);
    const [volume, setVolume] = useState(1);
    const [showLeft, setShowLeft] = useState(false);        // time: total length or time remaining
    const [left, setLeft] = useState(0);
    const [buffered, setBuffered] = useState(0);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const hideTimer = useRef(null);
    const loader = useVideoLoading(videoRef);

    // controls stay while paused or while a menu is open; while playing they hide after a few seconds
    const wake = () => {
        setShown(true);
        clearTimeout(hideTimer.current);
        hideTimer.current = setTimeout(() => {
            if (videoRef.current && !videoRef.current.paused) { setShown(false); setSpeedOpen(false); }
        }, HIDE_AFTER);
    };
    useEffect(() => () => clearTimeout(hideTimer.current), []);

    // Fullscreen ended in any way (our button, the back gesture, the Esc key): the phone may turn freely again
    useEffect(() => {
        const onChange = () => {
            const full = Boolean(fullscreenElement()) && fullscreenElement() === frameRef.current;
            setIsFullscreen(full);
            if (!full) unlockRotation();
            setShown(true);
        };
        document.addEventListener("fullscreenchange", onChange);
        document.addEventListener("webkitfullscreenchange", onChange);
        return () => {
            document.removeEventListener("fullscreenchange", onChange);
            document.removeEventListener("webkitfullscreenchange", onChange);
        };
    }, [frameRef]);

    // Browsers without fullscreen for page elements (some in-app browsers): the player covers the page instead
    const [isPageFull, setIsPageFull] = useState(false);
    useEffect(() => {
        if (!isPageFull) return;
        const onKey = (e) => e.key === "Escape" && setIsPageFull(false);
        // only a real "back" closes it (React's development double-run leaves our own entry on top)
        const onBack = () => !window.history.state?.videoFull && setIsPageFull(false);
        document.addEventListener("keydown", onKey);
        window.history.pushState({ videoFull: true }, "");
        window.addEventListener("popstate", onBack);
        return () => {
            document.removeEventListener("keydown", onKey);
            window.removeEventListener("popstate", onBack);
            if (window.history.state?.videoFull) window.history.back();
        };
    }, [isPageFull]);

    const play = () => { onTogglePlay?.()?.catch?.(() => {}); wake(); };

    // A tap on the picture with a finger shows / hides the controls (play and pause are the big middle button);
    // a mouse click plays / pauses as before
    const onPictureTap = (event) => {
        if (event.pointerType === "mouse") { play(); return; }
        if (shown && isPlaying) { clearTimeout(hideTimer.current); setShown(false); setSpeedOpen(false); }
        else wake();
    };

    const changeSpeed = (value) => {
        setSpeed(value);
        setSpeedOpen(false);
        if (videoRef.current) videoRef.current.playbackRate = value;
        try { localStorage.setItem("samaale.videoSpeed", String(value)); } catch { /* private window */ }
        wake();
    };

    const changeVolume = (event) => {
        const value = Number(event.target.value);
        setVolume(value);
        if (!videoRef.current) return;
        videoRef.current.volume = value;
        if ((value === 0) !== videoRef.current.muted) onToggleMute();
    };

    // Fullscreen on phones:
    // - Android (Chrome, Samsung, Firefox…): the whole player fills the screen and the screen turns to landscape
    //   (orientation lock is only allowed while fullscreen); leaving fullscreen lets the phone turn freely again
    // - iPhone: Safari only lets the video itself go fullscreen, with Apple's own controls; turning the phone sideways rotates it
    // - browsers without any fullscreen: the player covers the page; the back button or ✕ closes it
    // The video keeps playing from the same second in every case. On computers the screen is never rotated.
    const toggleFullscreen = async () => {
        const frame = frameRef.current, video = videoRef.current;
        wake();
        if (isPageFull) { setIsPageFull(false); return; }
        if (fullscreenElement()) {
            try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch { /* already left */ }
            return;
        }
        const enter = frame?.requestFullscreen || frame?.webkitRequestFullscreen;
        if (enter) {
            try {
                await enter.call(frame, { navigationUI: "hide" });
                const portraitVideo = video && video.videoHeight > video.videoWidth;
                if (!portraitVideo && isTouchScreen()) await lockLandscape();
                return;
            } catch { /* refused: try the next way */ }
        }
        if (!enter && video?.webkitEnterFullscreen) {
            try {
                const opened = new Promise((resolve) => {
                    const done = (ok) => { video.removeEventListener("webkitbeginfullscreen", onBegin); resolve(ok); };
                    const onBegin = () => done(true);
                    video.addEventListener("webkitbeginfullscreen", onBegin);
                    setTimeout(() => done(Boolean(video.webkitDisplayingFullscreen)), 1200);
                });
                video.webkitEnterFullscreen();
                if (await opened) return;
            } catch { /* not allowed */ }
        }
        setIsPageFull(true);
        if (isTouchScreen()) lockLandscape();
    };

    const visible = shown || !isPlaying || speedOpen;
    const full = isFullscreen || isPageFull;
    const volumeIcon = isMuted || volume === 0 ? <VolumeX size={18} /> : volume < 0.5 ? <Volume1 size={18} /> : <Volume2 size={18} />;

    return (
        <div
            ref={frameRef}
            tabIndex={-1}
            onPointerMove={(e) => e.pointerType === "mouse" && wake()}
            onMouseLeave={() => isPlaying && !speedOpen && setShown(false)}
            className={`select-none overflow-hidden bg-slate-950 shadow-lg outline-none [touch-action:manipulation] focus:ring-2 focus:ring-(--solid)/50 dark:bg-black
                ${isPageFull ? "fixed inset-0 z-[1000] flex h-dvh w-screen items-center justify-center rounded-none" : isFullscreen ? "relative flex h-full w-full items-center justify-center rounded-none" : "relative rounded-2xl"}
                ${visible ? "" : "cursor-none"}`}
        >
            {src ? (
                <>
                    <video
                        ref={videoRef}
                        src={src}
                        playsInline
                        preload="metadata"
                        controlsList="nodownload"
                        onPointerUp={onPictureTap}
                        {...loader.events}
                        onPlay={() => { onPlay(); wake(); }}
                        onPause={() => { onPause(); setShown(true); loader.events.onPause(); }}
                        onTimeUpdate={(e) => {
                            onTimeUpdate(e);
                            const v = e.currentTarget;
                            setLeft(Math.max(0, (v.duration || 0) - v.currentTime));
                            if (v.buffered.length && v.duration) setBuffered((v.buffered.end(v.buffered.length - 1) / v.duration) * 100);
                        }}
                        onLoadedMetadata={(e) => {
                            e.currentTarget.playbackRate = speed;
                            setLeft(e.currentTarget.duration || 0);
                            onLoadedMetadata(e);
                        }}
                        onVolumeChange={(e) => !e.currentTarget.muted && setVolume(e.currentTarget.volume)}
                        onEnded={() => { onEnded(); setShown(true); }}
                        aria-label={title}
                        className={`block w-full bg-black object-contain ${full ? "h-full max-h-none" : "aspect-video max-h-[85svh]"}`}
                    />

                    {/* the video stopped to load more: a spinner, then help for a slow or dropped connection */}
                    <VideoLoadingOverlay {...loader} />

                    {/* Phones: big rewind / play / forward buttons in the middle */}
                    <div className={`pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center gap-8 transition-opacity duration-200 sm:gap-10 ${full ? "bottom-24" : "bottom-[4.75rem]"} sm:bottom-0 ${visible ? "opacity-100" : "opacity-0"}`}>
                        <button type="button" onClick={() => { onSkip(-10); wake(); }} aria-label={t("Rewind 10 seconds")} tabIndex={visible ? 0 : -1}
                            className={`inline-flex h-12 w-12 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm active:scale-95 sm:hidden ${visible ? "pointer-events-auto" : ""}`}>
                            <RotateCcw size={22} />
                        </button>
                        <button type="button" onClick={play} aria-label={isPlaying ? t("Pause video") : t("Play video")} tabIndex={visible ? 0 : -1}
                            className={`inline-flex h-14 w-14 items-center justify-center rounded-full bg-(--solid) text-(--on-solid) shadow-xl transition active:scale-95 sm:h-[4.5rem] sm:w-[4.5rem]
                                ${visible ? "pointer-events-auto" : ""} ${isPlaying ? "sm:hidden" : ""} ${loader.state !== "idle" ? "invisible" : ""}`}>
                            {isPlaying ? <Pause size={28} /> : <Play size={28} className="ml-1" />}
                        </button>
                        <button type="button" onClick={() => { onSkip(10); wake(); }} aria-label={t("Forward 10 seconds")} tabIndex={visible ? 0 : -1}
                            className={`inline-flex h-12 w-12 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm active:scale-95 sm:hidden ${visible ? "pointer-events-auto" : ""}`}>
                            <RotateCw size={22} />
                        </button>
                    </div>

                    {/* Bottom bar: progress, then buttons */}
                    <div
                        onPointerDown={wake}
                        className={`absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/55 to-transparent pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] pt-10 transition-opacity duration-200 sm:pb-3 ${full ? "sm:pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1rem,env(safe-area-inset-right))]" : "sm:pl-4 sm:pr-4"}
                            pointer-events-none ${visible ? "opacity-100" : "opacity-0"}`}
                    >
                        {/* progress: a tall invisible touch area around a thin bar (played / loaded / rest) */}
                        <div className={`relative flex h-7 items-center px-1 ${visible ? "pointer-events-auto" : ""}`}>
                            <div className="pointer-events-none absolute inset-x-1 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-white/25">
                                <div className="absolute inset-y-0 left-0 bg-white/35" style={{ width: `${buffered}%` }} />
                                <div className="absolute inset-y-0 left-0 bg-(--solid)" style={{ width: `${progress}%` }} />
                            </div>
                            <input
                                aria-label={t("Video progress")}
                                aria-valuetext={`${currentTime} / ${duration}`}
                                type="range" min="0" max="100" step="any"
                                value={progress || 0}
                                onChange={(e) => { onSeek(e); wake(); }}
                                tabIndex={visible ? 0 : -1}
                                className={`relative h-7 ${RANGE}`}
                            />
                        </div>

                        <div className={`mt-0.5 flex items-center gap-0.5 sm:gap-1.5 ${visible ? "pointer-events-auto" : ""}`}>
                            <button type="button" onClick={play} aria-label={isPlaying ? t("Pause video") : t("Play video")} tabIndex={visible ? 0 : -1}
                                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--solid) text-(--on-solid) shadow transition hover:brightness-110 sm:inline-flex">
                                {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                            </button>
                            <button type="button" onClick={() => { onSkip(-10); wake(); }} aria-label={t("Rewind 10 seconds")} tabIndex={visible ? 0 : -1} className={`${ICON_BUTTON} max-sm:hidden`}>
                                <RotateCcw size={16} />
                            </button>
                            <button type="button" onClick={() => { onSkip(10); wake(); }} aria-label={t("Forward 10 seconds")} tabIndex={visible ? 0 : -1} className={`${ICON_BUTTON} max-sm:hidden`}>
                                <RotateCw size={16} />
                            </button>

                            {/* volume: mute everywhere; the slider only with a mouse (phones use their own volume keys) */}
                            <div className="group/volume flex items-center">
                                <button type="button" onClick={() => { onToggleMute(); wake(); }} aria-label={isMuted ? t("Unmute video") : t("Mute video")} tabIndex={visible ? 0 : -1} className={ICON_BUTTON}>
                                    {volumeIcon}
                                </button>
                                <input
                                    aria-label={t("Volume")}
                                    type="range" min="0" max="1" step="0.05"
                                    value={isMuted ? 0 : volume}
                                    onChange={changeVolume}
                                    tabIndex={visible ? 0 : -1}
                                    style={{ background: `linear-gradient(to right, white ${(isMuted ? 0 : volume) * 100}%, rgb(255 255 255 / 0.3) 0)` }}
                                    className={`hidden h-1.5 w-0 rounded-full opacity-0 transition-all duration-200 pointer-fine:block pointer-fine:group-hover/volume:mx-1 pointer-fine:group-hover/volume:w-20 pointer-fine:group-hover/volume:opacity-100 pointer-fine:focus:mx-1 pointer-fine:focus:w-20 pointer-fine:focus:opacity-100 ${RANGE}`}
                                />
                            </div>

                            {/* time: tap to switch between the full length and the time left */}
                            <button type="button" onClick={() => { setShowLeft((v) => !v); wake(); }} tabIndex={visible ? 0 : -1}
                                aria-label={showLeft ? t("Show video length") : t("Show time remaining")}
                                className="min-w-0 truncate rounded-md px-1.5 py-2 text-xs font-medium tabular-nums text-white/90 hover:bg-white/10 sm:text-sm">
                                {currentTime} / {showLeft ? `-${clock(left)}` : duration}
                            </button>

                            <span className="flex-1" />

                            {/* playback speed */}
                            <div className="relative">
                                <button type="button" onClick={() => { setSpeedOpen((v) => !v); wake(); }} aria-label={t("Playback speed")} aria-expanded={speedOpen} aria-haspopup="menu" tabIndex={visible ? 0 : -1}
                                    className={`${ICON_BUTTON} w-auto min-w-10 gap-1 px-2 text-xs font-bold tabular-nums sm:w-auto`}>
                                    <Gauge size={16} className="hidden sm:block" />{speed}×
                                </button>
                                {speedOpen && (
                                    <div role="menu" className="absolute bottom-full right-0 mb-2 max-h-[60svh] w-32 overflow-y-auto rounded-xl bg-slate-900/95 p-1 text-sm text-white shadow-2xl ring-1 ring-white/10 backdrop-blur">
                                        <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-white/50">{t("Speed")}</p>
                                        {SPEEDS.map((value) => (
                                            <button key={value} type="button" role="menuitemradio" aria-checked={speed === value} onClick={() => changeSpeed(value)}
                                                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left tabular-nums hover:bg-white/10 sm:py-1.5 ${speed === value ? "font-bold text-(--solid)" : ""}`}>
                                                {value === 1 ? t("Normal") : `${value}×`}
                                                {speed === value && <Check size={14} />}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <button type="button" onClick={toggleFullscreen} aria-label={full ? t("Exit fullscreen") : t("Fullscreen")} tabIndex={visible ? 0 : -1} className={ICON_BUTTON}>
                                {full ? <Minimize size={18} /> : <Maximize size={18} />}
                            </button>
                        </div>
                    </div>
                </>
            ) : (
                <div className="flex flex-col items-center justify-center text-center gap-3 aspect-video px-6 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                    <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-(--solid)/15 dark:bg-(--solid)/20 text-(--ink) dark:text-(--ink-dark)">
                        <FileText size={26} />
                    </span>
                    <strong className="text-base font-semibold text-slate-900 dark:text-slate-50">{t("Notes-first lesson")}</strong>
                    <span className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">{t("Read through the lesson, then try the checkpoint in your own editor.")}</span>
                </div>
            )}
        </div>
    );
};

export default VideoPlayer;
