/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Ban, CalendarClock, ExternalLink, Loader2, PlayCircle, Radio, RotateCcw, Trash2, Video } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { inputClass } from "./onlineKit.jsx";
import { durationText, secondaryButton, whenText } from "./teachingKit.jsx";
import { useT, verbatim } from "../i18n/online.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";

// A lesson's live class (back-end: onlineLive.controller.js). It is part of the lesson, like the video and documents:
// scheduled in the lesson editor, shown on the lesson's row for staff, and inside the lesson for students with a
// countdown (HH : MM : SS, on the server's clock) and a Join button that works from 15 minutes before the start.

// The server's time, ticking every second. serverNow = the server's clock when the data was loaded.
export const useServerClock = (serverNow) => {
    const offset = useRef(0);
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        if (serverNow) offset.current = serverNow - Date.now();
        const tick = () => setNow(Date.now() + offset.current);
        tick();
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [serverNow]);
    return now;
};

// "02 : 05 : 09" (hours keep counting past 24)
export const hms = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(Math.floor(s / 3600))} : ${pad(Math.floor((s % 3600) / 60))} : ${pad(s % 60)}`;
};

// Where the class stands at `now` (the same rules as the server)
export const liveState = (live, now) => {
    if (!live) return null;
    if (live.cancelled) return "cancelled";
    if (live.endedAt) return "ended";
    const start = new Date(live.startsAt).getTime(), end = new Date(live.endsAt).getTime();
    if (now < start - 15 * 60000) return "upcoming";
    if (now <= end + 15 * 60000) return now < start ? "opening" : "live";
    return "ended";
};

// ---------- staff: the badge on a lesson's row ----------

export const LessonLiveBadge = ({ live, now }) => {
    const t = useT();
    const state = liveState(live, now);
    if (!state) return null;
    if (state === "cancelled") return <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-400"><Ban className="h-3 w-3" /> {t("Live class cancelled")}</span>;
    if (state === "ended") return <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300"><Radio className="h-3 w-3" /> {t("Live class held")}</span>;
    if (state === "live") {
        return live.platform === "samaale"
            ? <Link to={`/online/live/${live._id}/room`} className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white hover:bg-red-700"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> {t("Live now · open room")}</Link>
            : <a href={live.joinUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white hover:bg-red-700"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> {t("Live now · open link")}</a>;
    }
    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300" title={whenText(live.startsAt)}>
            <Radio className="h-3 w-3" /> {t("Live in")} <span className="font-mono tabular-nums">{hms(new Date(live.startsAt).getTime() - now)}</span>
        </span>
    );
};

// ---------- students: the live class inside the lesson ----------

export const LessonLiveCard = ({ live, serverNow }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const navigate = useNavigate();
    const now = useServerClock(serverNow);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [passcode, setPasscode] = useState("");
    if (!live) return null;
    const state = liveState(live, now);
    const left = new Date(live.startsAt).getTime() - now;

    const join = async () => {
        setBusy(true);
        setError("");
        const res = await OnlineRequest(`/classroom/live/${live._id}/join`, { body: {} });
        setBusy(false);
        if (!res.success) return setError(res.message);
        if (res.data.room) return navigate(res.data.room);
        setPasscode(res.data.passcode || "");
        window.open(res.data.url, "_blank", "noopener,noreferrer");
    };

    if (state === "cancelled") {
        return <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"><Ban className="h-5 w-5 text-gray-400" /> {t("The live class of this lesson ({{when}}) was cancelled.", { when: whenText(live.startsAt) })}</div>;
    }
    if (state === "ended") {
        return (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <Radio className="h-5 w-5 text-gray-400" />
                <span className="min-w-0 flex-1 text-sm text-gray-600 dark:text-gray-300">{t("Live class held on {{when}}", { when: whenText(live.startsAt) })}</span>
                {live.recordingUrl && <a href={live.recordingUrl} target="_blank" rel="noreferrer noopener" className={secondaryButton}><PlayCircle className="h-4 w-4" /> {t("Watch the recording")} <ExternalLink className="h-3.5 w-3.5" /></a>}
            </div>
        );
    }
    const open = state === "opening" || state === "live";
    return (
        <div className={`relative overflow-hidden rounded-3xl p-5 text-white shadow-xl sm:p-6 ${state === "live" ? "bg-gradient-to-br from-red-500 via-rose-500 to-fuchsia-600 shadow-rose-500/25" : "bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950"}`}>
            <div aria-hidden className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-white/80">
                        {state === "live" ? <><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" /></span> {t("Live now")}</> : <><Radio className="h-4 w-4" /> {t("Live class")}</>}
                    </p>
                    <p className="mt-1 text-lg font-extrabold">{verbatim(live.title)}</p>
                    <p className="mt-0.5 text-sm text-white/75">{whenText(live.startsAt)} · {durationText(live.durationMinutes)} · {live.platform === "samaale" ? t("Inside Samaale Academy") : t("Video call link")}</p>
                    {live.notes && <p className="mt-1 text-sm text-white/80">{verbatim(live.notes)}</p>}
                    {passcode && <p className="mt-1 text-sm font-bold text-amber-200">{t("Passcode: {{code}}", { code: passcode })}</p>}
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                    {left > 0 && (
                        <div className="text-left sm:text-right">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-white/60">{t("Starts in")}</p>
                            <p className="font-mono text-3xl font-black tabular-nums sm:text-4xl" aria-live="off">{hms(left)}</p>
                        </div>
                    )}
                    {left <= 0 && state !== "live" && <p className="text-lg font-extrabold">{t("Starting now")}</p>}
                    {open ? (
                        <button type="button" onClick={join} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 font-bold text-gray-900 shadow-lg transition hover:bg-slate-100 active:scale-[0.98]">
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />} {t("Join class")}
                        </button>
                    ) : <p className="text-xs text-white/60">{t("The join button opens at {{time}}", { time: whenText(live.opensAt) })}</p>}
                </div>
            </div>
            {error && <p role="alert" className="relative mt-3 rounded-xl bg-white/15 px-3 py-2 text-sm">{t(error)}</p>}
        </div>
    );
};

// ---------- staff: the "Live class" part of the lesson editor ----------

// Somalia date and time of a class, for the form
const somaliParts = (date) => {
    const iso = new Date(new Date(date).getTime() + 3 * 3600000).toISOString();
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
};
export const liveFormOf = (live) => live ? {
    on: true, ...somaliParts(live.startsAt), durationMinutes: live.durationMinutes, inside: live.platform === "samaale",
    joinUrl: live.joinUrl || "", passcode: live.passcode || "", notes: live.notes || "", recordingUrl: live.recordingUrl || ""
} : { on: false, date: "", time: "18:00", durationMinutes: 60, inside: true, joinUrl: "", passcode: "", notes: "", recordingUrl: "" };
export const livePayload = (form) => ({
    date: form.date, time: form.time, durationMinutes: Number(form.durationMinutes) || 60, platform: form.inside ? "samaale" : "other",
    joinUrl: form.inside ? "" : form.joinUrl, passcode: form.inside ? "" : form.passcode, notes: form.notes, recordingUrl: form.recordingUrl
});

/**
 * value / onChange: the live form (liveFormOf). saved = the lesson's live class as saved (to cancel / restore it).
 * onSaved(live) after a cancel or restore.
 */
export const LessonLiveSection = ({ value, onChange, saved, lessonId, onSaved, onError }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [busy, setBusy] = useState(false);
    const set = (patch) => onChange({ ...value, ...patch });
    const hours = Math.floor((Number(value.durationMinutes) || 0) / 60), minutes = (Number(value.durationMinutes) || 0) % 60;
    const setLength = (h, m) => set({ durationMinutes: Math.max(0, Number(h) || 0) * 60 + Math.max(0, Math.min(59, Number(m) || 0)) });
    const [today] = useState(() => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10));   // Somalia date

    const toggleCancel = async () => {
        const cancelled = !saved.cancelled;
        if (cancelled && !await confirmDialog({ title: t("Cancel this live class?"), message: t("The students are told it is cancelled."), confirmLabel: t("Cancel the class"), tone: "danger" })) return;
        setBusy(true);
        const res = await OnlineRequest(`/lessons/${lessonId}/live/cancel`, { body: { cancelled } });
        setBusy(false);
        if (res.success) onSaved(res.data);
        else onError(res.message);
    };
    const remove = async () => {
        if (saved && !await confirmDialog({ title: t("Remove the live class from this lesson?"), message: t("If it has not happened yet, the students are told it is cancelled."), confirmLabel: t("Remove"), tone: "danger" })) return;
        set({ on: false });
    };

    if (!value.on) {
        return (
            <button type="button" onClick={() => set({ on: true, date: value.date || today })} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 py-3 text-sm font-semibold text-gray-600 transition hover:border-red-400 hover:text-red-600 dark:border-gray-700 dark:text-gray-300">
                <Radio className="h-4 w-4" /> {t("Schedule a live class for this lesson")}
            </button>
        );
    }
    return (
        <div className={`space-y-4 rounded-2xl border p-4 ${saved?.cancelled ? "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900" : "border-red-200 bg-red-50/40 dark:border-red-900/50 dark:bg-red-950/10"}`}>
            {saved?.cancelled && <p className="flex items-center gap-2 text-sm font-semibold text-gray-600 dark:text-gray-300"><Ban className="h-4 w-4" /> {t("This live class is cancelled. Restore it, or choose a new time and save.")}</p>}
            <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-sm"><span className="mb-1 block font-semibold text-gray-700 dark:text-gray-300">{t("Date")}</span>
                    <input type="date" required min={saved ? undefined : today} value={value.date} onChange={(e) => set({ date: e.target.value })} className={inputClass} /></label>
                <label className="block text-sm"><span className="mb-1 block font-semibold text-gray-700 dark:text-gray-300">{t("Time (Somalia)")}</span>
                    <input type="time" required value={value.time} onChange={(e) => set({ time: e.target.value })} className={inputClass} /></label>
                <div className="text-sm"><span className="mb-1 block font-semibold text-gray-700 dark:text-gray-300">{t("Length")}</span>
                    <span className="flex gap-2">
                        <span className="relative block"><input type="number" min={0} max={8} value={hours || ""} onChange={(e) => setLength(e.target.value, minutes)} placeholder="1" aria-label={t("Hours")} className={`${inputClass} w-20 pr-8`} /><span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">{t("h")}</span></span>
                        <span className="relative block"><input type="number" min={0} max={59} value={minutes || ""} onChange={(e) => setLength(hours, e.target.value)} placeholder="0" aria-label={t("Minutes")} className={`${inputClass} w-24 pr-10`} /><span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">{t("min")}</span></span>
                    </span>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-white p-1 ring-1 ring-gray-200 dark:bg-gray-900 dark:ring-gray-700" role="radiogroup" aria-label={t("Where")}>
                {[[true, t("Inside Samaale Academy")], [false, t("Zoom / Google Meet link")]].map(([inside, label]) => (
                    <button key={String(inside)} type="button" role="radio" aria-checked={value.inside === inside} onClick={() => set({ inside })}
                        className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${value.inside === inside ? "bg-red-600 text-white" : "text-gray-600 hover:text-gray-900 dark:text-gray-300"}`}>{label}</button>
                ))}
            </div>
            {!value.inside && (
                <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
                    <input type="url" required value={value.joinUrl} onChange={(e) => set({ joinUrl: e.target.value })} placeholder="https://zoom.us/j/…" aria-label={t("Meeting link")} className={inputClass} />
                    <input value={value.passcode} onChange={(e) => set({ passcode: e.target.value })} placeholder={t("Passcode (optional)")} aria-label={t("Passcode (optional)")} className={inputClass} />
                </div>
            )}
            <textarea rows={2} maxLength={1000} value={value.notes} onChange={(e) => set({ notes: e.target.value })} placeholder={t("Note for students (optional)")} aria-label={t("Note for students (optional)")} className={inputClass} />
            {saved && <input type="url" value={value.recordingUrl} onChange={(e) => set({ recordingUrl: e.target.value })} placeholder={t("Recording link, after the class (optional)")} aria-label={t("Recording link")} className={inputClass} />}
            <div className="flex flex-wrap gap-2">
                {saved && <button type="button" disabled={busy} onClick={toggleCancel} className={secondaryButton}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : saved.cancelled ? <RotateCcw className="h-4 w-4" /> : <Ban className="h-4 w-4" />} {saved.cancelled ? t("Restore the class") : t("Cancel the class")}</button>}
                <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /> {t("Remove the live class")}</button>
                {value.date && value.time && <span className="ml-auto inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400"><CalendarClock className="h-3.5 w-3.5" /> {t("Students see a countdown in the lesson")}</span>}
            </div>
        </div>
    );
};

