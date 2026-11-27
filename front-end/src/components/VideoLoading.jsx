/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";
import { useT } from "../i18n/online.js";

// When an uploaded video stops to load more (slow or dropped connection), the viewer sees why instead of a frozen picture:
//   loading → a spinner ("Loading video…")
//   slow    → after SLOW_AFTER still waiting: "Your connection is slow…" and a Try again button
//   failed  → the video could not load: a message and Try again
// Try again reconnects and carries on from the same second.
//   const loader = useVideoLoading(videoRef);
//   <video ref={videoRef} {...loader.events} />   <VideoLoadingOverlay {...loader} />
const SLOW_AFTER = 8000;
// readyState 3 = HAVE_FUTURE_DATA: the browser has enough to keep playing
const HAS_DATA = 3;

export const useVideoLoading = (videoRef) => {
    const [state, setState] = useState("idle");
    const slowTimer = useRef(null);
    useEffect(() => () => clearTimeout(slowTimer.current), []);

    const clearSlow = () => { clearTimeout(slowTimer.current); slowTimer.current = null; };
    const stop = () => {
        clearSlow();
        setState((s) => (s === "failed" ? s : "idle"));
    };
    const start = () => {
        const v = videoRef.current;
        // a paused video that is not jumping to a new place is not waiting for anything
        if (!v || (v.paused && !v.seeking) || (v.readyState >= HAS_DATA && !v.seeking)) return;
        setState((s) => (s === "idle" ? "loading" : s));
        // counted from when the waiting began: the browser repeats "waiting" / "stalled" while it keeps trying
        if (!slowTimer.current) slowTimer.current = setTimeout(() => setState((s) => (s === "loading" ? "slow" : s)), SLOW_AFTER);
    };
    const retry = () => {
        const v = videoRef.current;
        if (!v) return;
        const at = v.currentTime || 0;
        clearSlow();
        setState("loading");
        // back to the same second once the video answers again; it keeps "playing", so pausing still works meanwhile
        v.addEventListener("loadedmetadata", () => {
            try { v.currentTime = at; } catch { /* not seekable yet */ }
        }, { once: true });
        v.load();
        v.play().catch(() => { /* paused, or the load failed: "pause" / "error" set the state */ });
    };

    return {
        state, retry,
        events: {
            onWaiting: start, onStalled: start, onSeeking: start,
            onPlaying: () => { clearSlow(); setState("idle"); },
            onCanPlay: stop, onSeeked: stop, onPause: stop,
            onError: () => { clearSlow(); setState("failed"); }
        }
    };
};

// `native`: the video has the browser's own controls, which already show a spinner; only the slow / failed help is added
export const VideoLoadingOverlay = ({ state, retry, native = false }) => {
    const t = useT();
    if (state === "idle" || (native && state === "loading")) return null;
    const failed = state === "failed";
    const message = failed ? t("The video stopped loading. Check your connection and try again.")
        : state === "slow" ? t("Your connection is slow. The video is still loading…") : t("Loading video…");
    return (
        <div role="status" aria-live="polite"
            className={`pointer-events-none absolute inset-0 z-[5] flex flex-col items-center justify-center gap-3 p-4 text-center text-white ${native ? "" : "bg-black/30"}`}>
            {failed
                ? <AlertTriangle className="h-10 w-10 text-amber-300 drop-shadow" />
                : !native && <span aria-hidden className="h-12 w-12 animate-spin rounded-full border-4 border-white/25 border-t-white" />}
            <p className="max-w-xs rounded-2xl bg-black/65 px-3.5 py-1.5 text-xs font-medium leading-snug backdrop-blur-sm sm:text-sm">{message}</p>
            {state !== "loading" && (
                <button type="button" onClick={retry}
                    className="pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-gray-900 shadow-lg transition hover:bg-gray-100 active:scale-95">
                    <RotateCw className="h-4 w-4" /> {t("Try again")}
                </button>
            )}
        </div>
    );
};
