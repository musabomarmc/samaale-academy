import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, BellRing, CalendarCheck, Check, Flag, ListPlus, Loader2, Map as MapIcon, Pencil, Plus, Route, Sparkles, Trash2, Undo2 } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { inputClass } from "../onlineKit.jsx";
import { Modal, primaryButton, secondaryButton, modalActions } from "../teachingKit.jsx";
import { useT, formatDate, verbatim } from "../../i18n/online.js";

// The course plan on the course page (TeachCourse.jsx): topics from 1 to n as rounded boxes. Ticked boxes are what the
// class has learned, the glowing one is next, the rest is still to come. After each class the teacher ticks what they
// covered; if a class ended with nothing ticked, a reminder shows here (and the server sends a notification).
// Server: back-end/controllers/coursePlan.controller.js.

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// "2026-11-17" → "Tue · 17 Nov"
const useDayLabel = () => {
    const t = useT();
    return (day) => (day ? `${t(WEEKDAYS[new Date(`${day}T12:00:00Z`).getUTCDay()])} · ${formatDate(`${day}T12:00:00Z`, { day: true, month: "short", timeZone: "UTC" })}` : "");
};

// The animated tick inside a done box (it draws itself)
const Tick = ({ className = "h-4 w-4" }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M5 12.5l4.5 4.5L19 7.5" className="plan-tick" />
    </svg>
);

// A short burst of dots around a box that was just ticked
const Burst = () => (
    <span className="pointer-events-none absolute left-7 top-7" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="plan-burst absolute h-1.5 w-1.5 rounded-full"
                style={{ "--a": `${i * 36}deg`, background: ["#10b981", "#3b82f6", "#f59e0b", "#ec4899", "#8b5cf6"][i % 5], left: -3, top: -3 }} />
        ))}
    </span>
);

// Progress ring in the header
const Ring = ({ percent }) => {
    const r = 34, full = 2 * Math.PI * r;
    return (
        <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90" aria-hidden>
            <circle cx="40" cy="40" r={r} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="7" />
            <circle key={percent} cx="40" cy="40" r={r} fill="none" stroke="url(#plan-ring)" strokeWidth="7" strokeLinecap="round"
                strokeDasharray={full} strokeDashoffset={full * (1 - percent / 100)} className="plan-ring" style={{ "--ring-full": full }} />
            <defs><linearGradient id="plan-ring" x1="0" x2="1"><stop offset="0" stopColor="#34d399" /><stop offset="1" stopColor="#22d3ee" /></linearGradient></defs>
        </svg>
    );
};

const CoursePlan = ({ courseId }) => {
    const t = useT();
    const dayLabel = useDayLabel();
    const { OnlineRequest } = useApi();
    const section = useRef(null);
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [open, setOpen] = useState(null);         // the topic whose window is open
    const [logging, setLogging] = useState(null);   // { day } — "what did you cover?" for a class day
    const [editing, setEditing] = useState(false);
    const [justTicked, setJustTicked] = useState([]);

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/teach/${courseId}/plan`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) setData(res.data);
            else setError(res.message);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId]);

    // Opened from the reminder notification (…/teach/<id>#plan): bring the plan into view
    useEffect(() => {
        if (data && window.location.hash === "#plan") section.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, [data]);

    const call = async (path, options) => {
        const res = await OnlineRequest(`/teach/${courseId}/plan${path}`, options);
        if (res.success) setData(res.data);
        return res;
    };
    const tick = async (ids, done, day, note) => {
        let res;
        for (const id of ids) res = await call(`/${id}`, { method: "PATCH", body: { done, day, note } });
        if (res?.success && done) {
            setJustTicked(ids);
            setTimeout(() => setJustTicked([]), 900);
        }
        return res;
    };

    if (error) return null;   // not this teacher's course, or no access: the page shows nothing here
    if (!data) return <div className="flex justify-center rounded-3xl border border-gray-200/80 bg-white py-10 sm:py-16 dark:border-gray-800 dark:bg-gray-900"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>;

    const { plan, lastClass } = data;
    const done = plan.filter((p) => p.doneAt).length;
    const percent = plan.length ? Math.round((done / plan.length) * 100) : 0;
    const nextIndex = plan.findIndex((p) => !p.doneAt);
    const last = [...plan].filter((p) => p.doneAt).sort((a, b) => (a.doneDay < b.doneDay ? 1 : a.doneDay > b.doneDay ? -1 : new Date(b.doneAt) - new Date(a.doneAt)))[0];
    const needsLog = plan.length > 0 && lastClass && !lastClass.logged;

    return (
        <section id="plan" ref={section} className="scroll-mt-24 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white"><Route className="h-5 w-5 text-blue-600 dark:text-sky-400" /> {t("Course plan")}</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{t("What the class has learned, and what is still to come. Tick topics after each class.")}</p>
                </div>
                {plan.length > 0 && <button type="button" onClick={() => setEditing(true)} className={secondaryButton}><Pencil className="h-4 w-4" /> {t("Edit plan")}</button>}
            </div>

            {!plan.length ? (
                /* Nothing planned yet */
                <div className="plan-rise relative overflow-hidden rounded-3xl border border-dashed border-blue-200 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-5 sm:p-8 text-center dark:border-blue-900/60 dark:from-blue-950/30 dark:via-gray-900 dark:to-indigo-950/30">
                    <div className="mx-auto flex w-fit gap-2" aria-hidden>
                        {[1, 2, 3, 4, 5].map((n, i) => (
                            <span key={n} className={`plan-rise flex h-11 w-11 items-center justify-center rounded-2xl text-sm font-bold ${i < 2 ? "bg-emerald-500 text-white" : i === 2 ? "bg-white text-blue-600 ring-2 ring-blue-500 dark:bg-gray-900" : "border-2 border-dashed border-gray-300 text-gray-400 dark:border-gray-700"}`}
                                style={{ animationDelay: `${i * 90}ms` }}>{i < 2 ? <Tick /> : n}</span>
                        ))}
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-gray-900 dark:text-white">{t("Plan this course topic by topic")}</h3>
                    <p className="mx-auto mt-1 max-w-md text-sm text-gray-500 dark:text-gray-400">{t("List what you will teach from 1 to the end. After each class, tick what you covered: you always see where the class is, and you get a reminder if you forget.")}</p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                        {data.roadmap.length > 0 && (
                            <button type="button" onClick={() => call("", { method: "PUT", body: { topics: data.roadmap.map((title) => ({ title })) } })} className={primaryButton}>
                                <MapIcon className="h-4 w-4" /> {data.roadmap.length === 1 ? t("Start from the roadmap (1 step)") : t("Start from the roadmap ({{n}} steps)", { n: data.roadmap.length })}
                            </button>
                        )}
                        <button type="button" onClick={() => setEditing(true)} className={data.roadmap.length ? secondaryButton : primaryButton}><ListPlus className="h-4 w-4" /> {t("Write the topics")}</button>
                    </div>
                </div>
            ) : (
                <>
                    {/* Progress */}
                    <div className="plan-rise relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-5 text-white shadow-xl sm:p-6">
                        <div aria-hidden className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl" />
                        <div aria-hidden className="absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-blue-500/20 blur-3xl" />
                        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
                            <div className="relative flex-shrink-0 self-center">
                                <Ring percent={percent} />
                                <span className="absolute inset-0 flex flex-col items-center justify-center">
                                    <span className="text-2xl font-extrabold tabular-nums">{percent}%</span>
                                </span>
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-300">{t("Progress")}</p>
                                <p className="mt-1 text-2xl font-extrabold">{t("{{done}} of {{total}} topics covered", { done, total: plan.length })}</p>
                                <div className="relative mt-3 h-2.5 overflow-hidden rounded-full bg-white/10">
                                    <div className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-[width] duration-1000 ease-out" style={{ width: `${percent}%` }}>
                                        <span className="plan-shimmer absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                                    </div>
                                </div>
                                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                                    <p className="min-w-0 truncate text-slate-300">
                                        <span className="text-slate-400">{t("Next:")}</span> {nextIndex >= 0 ? <strong className="text-white">{nextIndex + 1}. {verbatim(plan[nextIndex].title)}</strong> : <strong className="text-emerald-300">{t("Everything is covered")}</strong>}
                                    </p>
                                    {last && <p className="min-w-0 truncate text-slate-300"><span className="text-slate-400">{t("Last taught:")}</span> {dayLabel(last.doneDay)} · {verbatim(last.title)}</p>}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* The reminder: a class ended and nothing was ticked */}
                    {needsLog && (
                        <div className="plan-rise flex flex-col gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-4 dark:border-amber-900/50 dark:from-amber-950/40 dark:to-orange-950/30 sm:flex-row sm:items-center">
                            <span className="plan-glow flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white"><BellRing className="h-5 w-5" /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block font-bold text-amber-900 dark:text-amber-200">{t("Your class on {{day}} has ended. What did you cover?", { day: dayLabel(lastClass.day) })}</span>
                                <span className="block text-sm text-amber-800/80 dark:text-amber-300/80">{t("Tick the topics so the plan stays up to date.")}</span>
                            </span>
                            <span className="flex flex-wrap gap-2">
                                <button type="button" onClick={() => setLogging({ day: lastClass.day })} className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition hover:bg-amber-600 active:scale-[0.98]"><Check className="h-4 w-4" /> {t("Tick topics")}</button>
                                <button type="button" onClick={() => call("/skip", { body: { day: lastClass.day } })} className="rounded-xl px-3 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/40">{t("No new topic")}</button>
                            </span>
                        </div>
                    )}

                    {/* 1 … n */}
                    <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {plan.map((topic, i) => {
                            const isDone = Boolean(topic.doneAt);
                            const isNext = i === nextIndex;
                            const fresh = justTicked.includes(topic._id);
                            return (
                                <li key={topic._id} className="plan-rise" style={{ animationDelay: `${Math.min(i, 16) * 45}ms` }}>
                                    <button type="button" onClick={() => setOpen(topic)}
                                        className={`group relative flex h-full w-full items-center gap-3 overflow-hidden rounded-2xl border p-3.5 text-left transition duration-300 hover:-translate-y-0.5 hover:shadow-lg ${isDone
                                            ? "border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/60 hover:shadow-emerald-500/10 dark:border-emerald-900/60 dark:from-emerald-950/40 dark:to-teal-950/20"
                                            : isNext
                                                ? "plan-glow border-blue-400 bg-white dark:border-blue-600 dark:bg-gray-900"
                                                : "border-dashed border-gray-300 bg-white/60 hover:border-gray-400 dark:border-gray-700 dark:bg-gray-900/60"}`}>
                                        {fresh && <Burst />}
                                        <span className={`relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl text-sm font-extrabold transition ${isDone
                                            ? `bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/30 ${fresh ? "plan-pop" : ""}`
                                            : isNext ? "bg-blue-600 text-white shadow-md shadow-blue-600/30" : "bg-gray-100 text-gray-500 group-hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400"}`}>
                                            {isDone ? <Tick /> : i + 1}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className={`block text-[11px] font-bold uppercase tracking-wider ${isDone ? "text-emerald-700 dark:text-emerald-400" : isNext ? "text-blue-600 dark:text-sky-400" : "text-gray-400"}`}>
                                                {isDone ? `${i + 1} · ${dayLabel(topic.doneDay)}` : isNext ? `${i + 1} · ${t("Next")}` : `${i + 1} · ${t("Coming")}`}
                                            </span>
                                            <span className={`block truncate text-sm font-semibold ${isDone ? "text-gray-900 dark:text-white" : isNext ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-gray-400"}`}>{verbatim(topic.title)}</span>
                                            {isDone && topic.note && <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{verbatim(topic.note)}</span>}
                                        </span>
                                        {isNext && <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-blue-500"><span className="absolute inset-0 animate-ping rounded-full bg-blue-400" /></span>}
                                    </button>
                                </li>
                            );
                        })}
                        {/* The finish line */}
                        <li className="plan-rise" style={{ animationDelay: `${Math.min(plan.length, 16) * 45}ms` }}>
                            <div className={`flex h-full items-center gap-3 rounded-2xl p-3.5 ${percent === 100 ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-orange-500/25" : "border border-dashed border-gray-200 text-gray-400 dark:border-gray-800"}`}>
                                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${percent === 100 ? "plan-pop bg-white/20" : "bg-gray-50 dark:bg-gray-800/60"}`}>{percent === 100 ? <Sparkles className="h-5 w-5" /> : <Flag className="h-4 w-4" />}</span>
                                <span className="text-sm font-bold">{percent === 100 ? t("Course plan complete!") : t("Finish")}</span>
                            </div>
                        </li>
                    </ol>
                </>
            )}

            {open && (
                <TopicWindow topic={open} number={plan.findIndex((p) => p._id === open._id) + 1} lastClass={lastClass} today={data.today}
                    onClose={() => setOpen(null)} onTick={async (done, day, note) => { const res = await tick([open._id], done, day, note); if (res?.success) setOpen(null); return res; }} />
            )}
            {logging && (
                <LogClassWindow day={logging.day} plan={plan} onClose={() => setLogging(null)}
                    onSave={async (ids, note) => { const res = await tick(ids, true, logging.day, note); if (res?.success) setLogging(null); return res; }} />
            )}
            {editing && <EditPlanWindow plan={plan} roadmap={data.roadmap} onClose={() => setEditing(false)} onSave={async (topics) => { const res = await call("", { method: "PUT", body: { topics } }); if (res.success) setEditing(false); return res; }} />}
        </section>
    );
};

// ---------- one topic: tick it (which class day, a note) or untick it ----------

const TopicWindow = ({ topic, number, lastClass, today, onClose, onTick }) => {
    const t = useT();
    const dayLabel = useDayLabel();
    const [day, setDay] = useState(lastClass && !lastClass.logged ? lastClass.day : today);
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const run = async (...args) => {
        setBusy(true);
        const res = await onTick(...args);
        setBusy(false);
        if (!res?.success) setError(res?.message || t("Something went wrong. Please try again."));
    };

    return (
        <Modal title={`${number}. ${topic.title}`} Icon={topic.doneAt ? CalendarCheck : Route} onClose={onClose}>
            {topic.doneAt ? (
                <div className="space-y-4">
                    <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-950/40">
                        <span className="plan-pop flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white"><Tick className="h-5 w-5" /></span>
                        <span>
                            <span className="block font-bold text-emerald-900 dark:text-emerald-200">{t("Taught on {{day}}", { day: dayLabel(topic.doneDay) })}</span>
                            {topic.note ? <span className="mt-1 block whitespace-pre-wrap text-sm text-emerald-900/80 dark:text-emerald-200/80">{verbatim(topic.note)}</span> : <span className="block text-sm text-emerald-800/70 dark:text-emerald-300/70">{t("No note")}</span>}
                        </span>
                    </div>
                    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                    <div className={modalActions}>
                        <button type="button" onClick={onClose} className={secondaryButton}>{t("Close")}</button>
                        <button type="button" disabled={busy} onClick={() => run(false)} className={secondaryButton}><Undo2 className="h-4 w-4" /> {t("Mark as not taught")}</button>
                    </div>
                </div>
            ) : (
                <form onSubmit={(e) => { e.preventDefault(); run(true, day, note); }} className="space-y-4">
                    <label className="block">
                        <span className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-300">{t("Taught in the class on")}</span>
                        <input type="date" required value={day} max={today} onChange={(e) => setDay(e.target.value)} className={`${inputClass} sm:w-56`} />
                    </label>
                    <label className="block">
                        <span className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-300">{t("Note (optional)")}</span>
                        <textarea rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("e.g. Finished the examples; homework: exercise 3")} className={inputClass} />
                    </label>
                    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                    <div className={modalActions}>
                        <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                        <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-600 disabled:opacity-60">
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {t("Mark as taught")}
                        </button>
                    </div>
                </form>
            )}
        </Modal>
    );
};

// ---------- after a class: tick several topics at once ----------

const LogClassWindow = ({ day, plan, onClose, onSave }) => {
    const t = useT();
    const dayLabel = useDayLabel();
    const remaining = plan.map((p, i) => ({ ...p, number: i + 1 })).filter((p) => !p.doneAt);
    const [chosen, setChosen] = useState(remaining.slice(0, 1).map((p) => p._id));
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const toggle = (id) => setChosen(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);

    return (
        <Modal title={t("Class on {{day}}", { day: dayLabel(day) })} Icon={CalendarCheck} onClose={onClose}>
            <form onSubmit={async (e) => {
                e.preventDefault();
                if (!chosen.length) return setError(t("Choose at least one topic, or close and press \"No new topic\"."));
                setBusy(true);
                const res = await onSave(remaining.filter((p) => chosen.includes(p._id)).map((p) => p._id), note);
                setBusy(false);
                if (!res?.success) setError(res?.message || t("Something went wrong. Please try again."));
            }} className="space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-300">{t("Which topics did you cover in this class?")}</p>
                {!remaining.length ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">{t("Every topic is already covered.")}</p> : (
                    <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                        {remaining.map((p) => {
                            const on = chosen.includes(p._id);
                            return (
                                <li key={p._id}>
                                    <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${on ? "border-emerald-400 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40" : "border-gray-200 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"}`}>
                                        <input type="checkbox" checked={on} onChange={() => toggle(p._id)} className="sr-only" />
                                        <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-sm font-bold transition ${on ? "plan-pop bg-emerald-500 text-white" : "bg-gray-100 text-gray-500 dark:bg-gray-800"}`}>{on ? <Tick /> : p.number}</span>
                                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-900 dark:text-white">{verbatim(p.title)}</span>
                                    </label>
                                </li>
                            );
                        })}
                    </ul>
                )}
                <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-300">{t("Note (optional)")}</span>
                    <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("e.g. Finished the examples; homework: exercise 3")} className={inputClass} />
                </label>
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    {remaining.length > 0 && (
                        <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-600 disabled:opacity-60">
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {chosen.length === 1 ? t("Tick 1 topic") : t("Tick {{n}} topics", { n: chosen.length })}
                        </button>
                    )}
                </div>
            </form>
        </Modal>
    );
};

// ---------- the list itself: add, rename, reorder, remove ----------

let draftKey = 0;
const EditPlanWindow = ({ plan, roadmap, onClose, onSave }) => {
    const t = useT();
    const [rows, setRows] = useState(() => plan.map((p) => ({ key: p._id, _id: p._id, title: p.title, done: Boolean(p.doneAt) })));
    const [bulk, setBulk] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const newRow = (title = "") => ({ key: `new-${++draftKey}`, title, done: false });
    const set = (i, title) => setRows(rows.map((r, j) => (j === i ? { ...r, title } : r)));
    const move = (i, by) => {
        const next = [...rows];
        [next[i], next[i + by]] = [next[i + by], next[i]];
        setRows(next);
    };
    const addBulk = () => {
        const titles = bulk.split("\n").map((s) => s.replace(/^\s*(\d+[.)-]|[-•*])\s*/, "").trim()).filter(Boolean);
        if (titles.length) setRows([...rows, ...titles.map((title) => newRow(title))]);
        setBulk("");
    };

    return (
        <Modal title={t("Edit the course plan")} Icon={Pencil} onClose={onClose} wide>
            <form onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                const res = await onSave(rows.filter((r) => r.title.trim()).map((r) => ({ ...(r._id && { _id: r._id }), title: r.title.trim() })));
                setBusy(false);
                if (!res?.success) setError(res?.message || t("Something went wrong. Please try again."));
            }} className="space-y-4">
                {rows.length > 0 ? (
                    <ol className="space-y-2">
                        {rows.map((r, i) => (
                            <li key={r.key} className="flex items-center gap-2">
                                <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl text-sm font-bold ${r.done ? "bg-emerald-500 text-white" : "bg-gray-100 text-gray-500 dark:bg-gray-800"}`}>{r.done ? <Check className="h-4 w-4" /> : i + 1}</span>
                                <input value={r.title} maxLength={160} onChange={(e) => set(i, e.target.value)} placeholder={t("Topic {{n}}", { n: i + 1 })} aria-label={t("Topic {{n}}", { n: i + 1 })} className={`${inputClass} py-2`} />
                                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t("Move up")} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-20 dark:hover:bg-gray-800"><ArrowUp className="h-4 w-4" /></button>
                                <button type="button" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={t("Move down")} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-20 dark:hover:bg-gray-800"><ArrowDown className="h-4 w-4" /></button>
                                <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={t("Remove topic {{n}}", { n: i + 1 })} className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
                            </li>
                        ))}
                    </ol>
                ) : roadmap.length > 0 && (
                    <button type="button" onClick={() => setRows(roadmap.map((title) => newRow(title)))} className={secondaryButton}><MapIcon className="h-4 w-4" /> {t("Start from the roadmap ({{n}} steps)", { n: roadmap.length })}</button>
                )}
                <button type="button" onClick={() => setRows([...rows, newRow()])} className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-gray-300 py-2.5 text-sm font-semibold text-gray-600 hover:border-blue-400 hover:text-blue-600 dark:border-gray-700 dark:text-gray-300">
                    <Plus className="h-4 w-4" /> {t("Add a topic")}
                </button>
                <details className="rounded-2xl border border-gray-200 p-3 dark:border-gray-800">
                    <summary className="cursor-pointer text-sm font-semibold text-gray-700 dark:text-gray-300">{t("Add many at once")}</summary>
                    <textarea rows={5} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={t("One topic per line, e.g.\nIntroduction\nComponents and props\nState and hooks")} className={`${inputClass} mt-2`} />
                    <button type="button" onClick={addBulk} disabled={!bulk.trim()} className={`${secondaryButton} mt-2`}><ListPlus className="h-4 w-4" /> {t("Add these topics")}</button>
                </details>
                <p className="text-xs text-gray-500 dark:text-gray-400">{t("Ticked topics keep their tick when you rename or move them. Removing a topic removes its tick.")}</p>
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {t("Save plan")}</button>
                </div>
            </form>
        </Modal>
    );
};

export default CoursePlan;
