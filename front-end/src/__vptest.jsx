// TEMPORARY test page for VideoPlayer (deleted after the check)
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import VideoPlayer from "./offline/shared/VideoPlayer.jsx";
const fmt = (v) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, "0")}`;
const App = () => {
    const videoRef = useRef(null), frameRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false), [isMuted, setIsMuted] = useState(false);
    const [progress, setProgress] = useState(0), [cur, setCur] = useState("0:00"), [dur, setDur] = useState("0:00");
    window.__v = videoRef;
    return (
        <div style={{ "--solid": "#2563eb", "--on-solid": "#fff" }} className="p-3">
            <h1 className="mb-3 text-lg font-bold">Lesson</h1>
            <VideoPlayer src="/__vp.mp4" title="Test" videoRef={videoRef} frameRef={frameRef} isPlaying={isPlaying} isMuted={isMuted}
                progress={progress} currentTime={cur} duration={dur}
                onTogglePlay={async () => { const v = videoRef.current; if (v.paused) await v.play(); else v.pause(); }}
                onToggleMute={() => { videoRef.current.muted = !videoRef.current.muted; setIsMuted(videoRef.current.muted); }}
                onSeek={(e) => { videoRef.current.currentTime = (Number(e.target.value) / 100) * videoRef.current.duration; }}
                onSkip={(s) => { const v = videoRef.current; v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + s)); }}
                onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)}
                onTimeUpdate={() => { const v = videoRef.current; setCur(fmt(v.currentTime)); setProgress((v.currentTime / v.duration) * 100 || 0); }}
                onLoadedMetadata={() => setDur(fmt(videoRef.current.duration))} onEnded={() => setIsPlaying(false)} />
            <p className="mt-4">Text under the video.</p>
        </div>
    );
};
createRoot(document.getElementById("root")).render(<App />);
