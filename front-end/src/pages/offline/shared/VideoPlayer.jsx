import { FileText, Maximize, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from "lucide-react";
import { useT } from "../../../i18n/online.js";

const VideoPlayer = (
    {
        src, title, videoRef, frameRef,
        isPlaying, isMuted, progress,
        currentTime, duration, onTogglePlay,
        onToggleMute, onSeek, onSkip,
        onTimeUpdate, onLoadedMetadata, onPlay,
        onPause, onEnded, onFullscreen }
) => {
    const t = useT();

    return (
        <div
            ref={frameRef}
            tabIndex={-1}
            className="group relative rounded-2xl overflow-hidden bg-slate-950 dark:bg-black shadow-lg outline-none focus:ring-2 focus:ring-(--solid)/50"
        >
            {src ? (
                <>
                    <video
                        ref={videoRef}
                        src={src}
                        onClick={onTogglePlay}
                        onPlay={onPlay}
                        onPause={onPause}
                        onTimeUpdate={onTimeUpdate}
                        onLoadedMetadata={onLoadedMetadata}
                        onEnded={onEnded}
                        aria-label={title}
                        className="w-full aspect-video bg-black cursor-pointer"
                    />

                    {/* Controls overlay — fade in on hover / focus */}
                    <div className="absolute bottom-0 left-0 right-0 px-3 sm:px-4 pt-8 pb-3 bg-gradient-to-t from-black/80 via-black/50 to-transparent opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
                        {/* Progress bar */}
                        <input
                            aria-label={t("Video progress")}
                            type="range"
                            min="0"
                            max="100"
                            value={progress}
                            onChange={onSeek}
                            className="w-full h-1 bg-white/25 rounded-full cursor-pointer accent-(--solid)
                                       [&::-webkit-slider-thumb]:appearance-none
                                       [&::-webkit-slider-thumb]:w-3
                                       [&::-webkit-slider-thumb]:h-3
                                       [&::-webkit-slider-thumb]:rounded-full
                                       [&::-webkit-slider-thumb]:bg-(--solid)
                                       [&::-webkit-slider-thumb]:shadow
                                       [&::-webkit-slider-thumb]:transition
                                       [&::-webkit-slider-thumb]:hover:scale-110
                                       [&::-moz-range-thumb]:w-3
                                       [&::-moz-range-thumb]:h-3
                                       [&::-moz-range-thumb]:rounded-full
                                       [&::-moz-range-thumb]:bg-(--solid)
                                       [&::-moz-range-thumb]:border-0"
                        />

                        {/* Control row */}
                        <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center gap-1.5 sm:gap-2">
                                <button
                                    onClick={onTogglePlay}
                                    aria-label={isPlaying ? t("Pause video") : t("Play video")}
                                    className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-(--solid) hover:brightness-110 text-(--on-solid) transition shadow"
                                >
                                    {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                                </button>

                                <button
                                    onClick={() => onSkip(-10)}
                                    aria-label={t("Rewind 10 seconds")}
                                    className="inline-flex items-center justify-center w-8 h-8 rounded-full text-white/90 hover:bg-white/15 transition"
                                >
                                    <RotateCcw size={15} />
                                </button>

                                <button
                                    onClick={() => onSkip(10)}
                                    aria-label={t("Forward 10 seconds")}
                                    className="inline-flex items-center justify-center w-8 h-8 rounded-full text-white/90 hover:bg-white/15 transition"
                                >
                                    <RotateCw size={15} />
                                </button>

                                <button
                                    onClick={onToggleMute}
                                    aria-label={isMuted ? t("Unmute video") : t("Mute video")}
                                    className="inline-flex items-center justify-center w-8 h-8 rounded-full text-white/90 hover:bg-white/15 transition"
                                >
                                    {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                                </button>

                                <span className="ml-1 text-xs font-medium text-white/80 tabular-nums">
                                    {currentTime} / {duration}
                                </span>
                            </div>

                            <button
                                onClick={onFullscreen}
                                aria-label={t("Fullscreen")}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-white/90 hover:bg-white/15 transition"
                            >
                                <Maximize size={15} />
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
