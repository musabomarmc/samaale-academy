/* eslint-disable react-refresh/only-export-components */
// Pieces shared by Teachers, Lessons & videos, the Classroom and Teacher payments
import { useEffect, useRef } from "react";
import { PlayCircle, Star, X } from "lucide-react";
import { useT, tr, formatDate, languageHeaders } from "../i18n/online.js";
import { useVideoLoading, VideoLoadingOverlay } from "../components/VideoLoading.jsx";

// ---------- videos ----------

// A lesson's video link (utils/videoLink.js): the address of its player (direct MP4 / WebM links play in <video>)
export const embedUrl = (video) => {
    if (!video?.id || video.provider === "file") return null;
    if (video.provider === "youtube") return `https://www.youtube-nocookie.com/embed/${video.id}?rel=0&modestbranding=1`;
    if (video.provider === "drive") return `https://drive.google.com/file/d/${video.id}/preview`;
    return `https://player.vimeo.com/video/${video.id}?dnt=1${video.hash ? `&h=${video.hash}` : ""}`;
};



// Videos and lesson materials are served only to authenticated, enrolled students and course staff
export const lessonFileUrl = (file) => (file?.url && !file.url.startsWith("/videos/") ? file.url : `/api/online/files/${file?.filename}`);

// Sends a multipart form, reporting upload progress (videos can be large). Resolves to the server's { success, message, data }.
export const uploadWithProgress = (url, form, onProgress) => new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.withCredentials = true;
    xhr.setRequestHeader("X-Language", languageHeaders()["X-Language"]);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
        let body = {};
        try { body = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
        resolve({ ...body, success: xhr.status < 300 && body.success !== false, message: tr(body.message || `Upload failed (${xhr.status})`) });
    };
    xhr.onerror = () => resolve({ success: false, message: tr("Could not reach the server. Check your connection and try again.") });
    xhr.send(form);
});
export const fileSize = (bytes = 0) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

// An uploaded (or direct MP4 / WebM) lesson video with the browser's controls, plus help when it stops to load
const FileVideo = ({ src, title }) => {
    const videoRef = useRef(null);
    const loader = useVideoLoading(videoRef);
    return (
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-xl shadow-blue-950/20 ring-1 ring-black/5">
            {/* preload="metadata": only the first bytes load until the student presses play (low-bandwidth friendly) */}
            <video ref={videoRef} src={src} title={title} controls preload="metadata" playsInline controlsList="nodownload" className="absolute inset-0 h-full w-full" {...loader.events} />
            <VideoLoadingOverlay {...loader} native />
        </div>
    );
};

// 16:9 player for a lesson video: the uploaded MP4 / WebM (or, for lessons saved before uploads, privacy-enhanced YouTube or Vimeo)
export const VideoEmbed = ({ video, file, title }) => {
    const t = useT();
    const src = embedUrl(video);
    // the uploaded video plays first; a direct MP4 / WebM link plays in the same player
    const direct = !file?.filename && video?.provider === "file" ? video.id : null;
    if (file?.filename || direct) return <FileVideo src={direct || lessonFileUrl(file)} title={title || t("Lesson video")} />;
    if (!src) {
        return (
            <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-blue-100/70">
                <PlayCircle className="h-12 w-12 opacity-50" />
                <span className="text-sm">{t("No video for this lesson")}</span>
            </div>
        );
    }
    return (
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-xl shadow-blue-950/20 ring-1 ring-black/5">
            <iframe src={src} title={title || t("Lesson video")} className="absolute inset-0 h-full w-full" loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        </div>
    );
};

export const videoThumb = (video) => (video?.provider === "youtube" ? `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg` : null);

// ---------- money and months ----------

export const PAYOUT_METHODS = { evc: "EVC Plus", zaad: "Zaad", sahal: "Sahal", edahab: "eDahab", get bank() { return tr("Bank transfer"); }, get cash() { return tr("Cash"); } };

export const PAY_STATUS = {
    paid: { get label() { return tr("Paid"); }, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300", dot: "bg-emerald-500" },
    pending: { get label() { return tr("Pending"); }, tone: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300", dot: "bg-amber-500" },
    delayed: { get label() { return tr("Delayed"); }, tone: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300", dot: "bg-red-500" },
    unpaid: { get label() { return tr("Not recorded"); }, tone: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300", dot: "bg-gray-400" }
};

// "8 Oct 2026, 18:00" in the reader's language
export const whenText = (date) => formatDate(date, { day: true, month: "short", year: true, time: true });
// A lesson length in minutes as "45 min", "1 h" or "1 h 30 min"
export const durationText = (minutes) => {
    const h = Math.floor(minutes / 60), m = minutes % 60;
    return h ? (m ? tr("{{h}} h {{m}} min", { h, m }) : tr("{{h}} h", { h })) : tr("{{n}} min", { n: m });
};
export const money = (n) => `$${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
export const monthLabel = (month, style = "long") => formatDate(`${month}-01T00:00:00Z`, { month: style, year: true, timeZone: "UTC" });
export const shiftMonth = (month, by) => {
    const [y, m] = month.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};

// ---------- small UI ----------

export const Stars = ({ value = 0, size = "h-4 w-4" }) => {
    const t = useT();

    return (
        <span className="inline-flex items-center gap-0.5" aria-label={t("{{value}} out of 5", { value })}>
            {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className={`${size} ${n <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-gray-300 dark:text-gray-700"}`} />
            ))}
        </span>
    );
};

// Circular progress (0–100)
export const Ring = ({ value, size = 56, stroke = 6, tone = "text-emerald-500", children }) => {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const pct = Math.max(0, Math.min(100, value ?? 0));
    return (
        <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-gray-200 dark:stroke-gray-800" />
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" stroke="currentColor"
                    className={`${tone} transition-[stroke-dashoffset] duration-700 ease-out`} strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} />
            </svg>
            <span className="absolute text-xs font-bold text-gray-900 dark:text-white">{children ?? `${Math.round(pct)}%`}</span>
        </span>
    );
};

// Horizontal bar with a label (used for lesson and performance numbers)
export const Meter = ({ label, value, max = 100, display, tone = "bg-blue-600" }) => {
    const pct = max ? Math.min(100, Math.round(((value || 0) / max) * 100)) : 0;
    return (
        <div>
            <div className="flex justify-between text-xs"><span className="text-gray-500 dark:text-gray-400">{label}</span><span className="font-semibold text-gray-800 dark:text-gray-200">{display ?? `${pct}%`}</span></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><div className={`h-full rounded-full ${tone} transition-all duration-700`} style={{ width: `${pct}%` }} /></div>
        </div>
    );
};

export const Notice = ({ message }) => message && (
    <p role="status" className={`animate-fade-in rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"}`}>{message.text}</p>
);

// Dialog over the page; closes on Escape or the backdrop.
// Icon and subtitle are optional; put the form's buttons in <div className={modalActions}> so they stay in view.
export const Modal = ({ title, subtitle, Icon, onClose, children, wide }) => {
    const t = useT();
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = overflow;
        };
    }, [onClose]);
    return (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div role="dialog" aria-modal="true" aria-label={title}
                className={`animate-fade-in flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl ring-1 ring-black/5 dark:bg-gray-900 dark:ring-white/10 sm:rounded-3xl ${wide ? "sm:max-w-3xl" : "sm:max-w-xl"}`}>
                <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-600 px-6 pb-5 pt-6 text-white">
                    <span className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-white/10" aria-hidden />
                    <span className="pointer-events-none absolute -bottom-20 right-20 h-36 w-36 rounded-full bg-white/[0.06]" aria-hidden />
                    <div className="relative flex items-center gap-4">
                        {Icon && (
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
                                <Icon className="h-5 w-5" aria-hidden />
                            </span>
                        )}
                        <div className="min-w-0 flex-1">
                            <h2 className="truncate text-lg font-bold leading-tight">{title}</h2>
                            {subtitle && <p className="mt-0.5 text-sm text-blue-100">{subtitle}</p>}
                        </div>
                        <button type="button" onClick={onClose} aria-label={t("Close")}
                            className="shrink-0 rounded-xl p-2 text-white/80 transition hover:bg-white/15 hover:text-white"><X className="h-5 w-5" /></button>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto overscroll-contain p-6">{children}</div>
            </div>
        </div>
    );
};

export const PageHeading = ({ eyebrow = "Online program", title, text, children }) => (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">{eyebrow}</p>
            <h1 className="mt-1 text-3xl font-extrabold text-gray-900 dark:text-white">{title}</h1>
            {text && <p className="mt-1 text-gray-500 dark:text-gray-400">{text}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
);

export const primaryButton =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 " +
    "transition duration-150 hover:from-blue-700 hover:to-indigo-700 hover:shadow-blue-600/35 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60";
export const secondaryButton =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm shadow-gray-900/[0.03] " +
    "transition duration-150 hover:border-gray-300 hover:bg-gray-50 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 " +
    "dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-gray-600 dark:hover:bg-gray-800";
// The buttons row at the end of a form inside <Modal>: sticks to the bottom of the dialog while the form scrolls
export const modalActions =
    "sticky -bottom-6 z-10 -mx-6 -mb-6 mt-6 flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/95 px-6 py-4 backdrop-blur " +
    "dark:border-gray-800 dark:bg-gray-950/90 sm:flex-row sm:justify-end";
