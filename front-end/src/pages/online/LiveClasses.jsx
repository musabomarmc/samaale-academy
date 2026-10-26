import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Ban, CalendarClock, CalendarPlus, ExternalLink, Loader2, Pencil, Radio, RotateCcw, Trash2, Users, Video } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import Avatar from "../../components/Avatar.jsx";
import { Page, EmptyState } from "../../components/DashboardKit.jsx";
import { Badge, FormField, inputClass } from "./onlineKit.jsx";
import { Modal, Notice, PageHeading, primaryButton, secondaryButton, whenText } from "./teachingKit.jsx";
import { useT, verbatim } from "../../i18n/online.js";

const STATE = {
    upcoming: ["Scheduled", "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"],
    opening: ["Opening soon", "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"],
    live: ["Live now", "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"],
    ended: ["Ended", "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"],
    cancelled: ["Cancelled", "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"]
};

// Somalia calendar date and time for the form
const somaliParts = (date) => {
    const d = new Date(new Date(date).getTime() + 3 * 3600000).toISOString();
    return { date: d.slice(0, 10), time: d.slice(11, 16) };
};
const EMPTY = { course: "", title: "", date: "", time: "18:00", durationMinutes: 60, platform: "samaale", joinUrl: "", passcode: "", notes: "", recordingUrl: "" };

const ClassForm = ({ initial, courses, onClose, onSaved }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [form, setForm] = useState(initial);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const editing = Boolean(initial._id);
    const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
    const inside = form.platform === "samaale";

    const save = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const res = editing ? await OnlineRequest(`/live/${initial._id}`, { method: "PUT", body: form }) : await OnlineRequest("/live", { body: form });
        setBusy(false);
        if (res.success) onSaved(res.message);
        else setError(res.message);
    };

    return (
        <Modal title={editing ? t("Edit live class") : t("Schedule a live class")} onClose={onClose} wide>
            <form onSubmit={save} className="space-y-4">
                {!editing && (
                    <FormField label={t("Course")}>
                        <select required value={form.course} onChange={set("course")} className={inputClass}>
                            <option value="">{t("Choose a course")}</option>
                            {courses.map((c) => <option key={c._id} value={c._id}>{verbatim(c.title)}</option>)}
                        </select>
                    </FormField>
                )}
                <FormField label={t("Title")}><input required maxLength={120} value={form.title} onChange={set("title")} placeholder={t("e.g. Week 3: React state")} className={inputClass} /></FormField>
                <div className="grid gap-4 sm:grid-cols-3">
                    <FormField label={t("Date")}><input required type="date" value={form.date} onChange={set("date")} className={inputClass} /></FormField>
                    <FormField label={t("Time (Somalia)")}><input required type="time" value={form.time} onChange={set("time")} className={inputClass} /></FormField>
                    <FormField label={t("Minutes")}><input required type="number" min="10" max="480" value={form.durationMinutes} onChange={set("durationMinutes")} className={inputClass} /></FormField>
                </div>

                <fieldset>
                    <legend className="mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">{t("Where will the class be held?")}</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                        {[["samaale", t("Samaale live room"), t("Inside this website: no link, no other app.")], ["link", t("Zoom, Google Meet or another link"), t("Paste the meeting link.")]].map(([key, label, hint]) => (
                            <label key={key} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${(key === "samaale") === inside ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40" : "border-gray-200 dark:border-gray-700"}`}>
                                <input type="radio" name="platform" className="mt-1" checked={(key === "samaale") === inside} onChange={() => setForm((f) => ({ ...f, platform: key === "samaale" ? "samaale" : "other" }))} />
                                <span><span className="block font-semibold text-gray-900 dark:text-white">{label}</span><span className="block text-xs text-gray-500 dark:text-gray-400">{hint}</span></span>
                            </label>
                        ))}
                    </div>
                </fieldset>
                {!inside && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField label={t("Meeting link")}><input required type="url" value={form.joinUrl} onChange={set("joinUrl")} placeholder="https://" className={inputClass} /></FormField>
                        <FormField label={t("Passcode (optional)")}><input value={form.passcode} onChange={set("passcode")} className={inputClass} /></FormField>
                    </div>
                )}
                <FormField label={t("Note for the students (optional)")}><textarea rows={2} maxLength={1000} value={form.notes} onChange={set("notes")} className={inputClass} /></FormField>
                {editing && <FormField label={t("Recording link (after the class)")}><input type="url" value={form.recordingUrl} onChange={set("recordingUrl")} placeholder="https://" className={inputClass} /></FormField>}

                {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{t(error)}</p>}
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {editing ? t("Save changes") : t("Schedule class")}</button>
                </div>
            </form>
        </Modal>
    );
};

// Online → Live classes (teachers and admins): schedule classes, open the live room, see who came
const LiveClasses = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [when, setWhen] = useState("upcoming");
    const [course, setCourse] = useState("");
    const [result, setResult] = useState(null);
    const [form, setForm] = useState(null);
    const [joined, setJoined] = useState(null);
    const [message, setMessage] = useState(null);
    const [now, setNow] = useState(() => Date.now());

    const load = () => OnlineRequest(`/live?when=${when}${course ? `&course=${course}` : ""}`, { method: "GET" }).then(setResult);
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [when, course]);
    // a class opens by itself: refresh the buttons every minute
    useEffect(() => {
        const timer = setInterval(() => { setNow(Date.now()); load(); }, 60000);
        return () => clearInterval(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [when, course]);

    const done = (text) => { setForm(null); setMessage({ ok: true, text }); load(); };
    const act = async (promise) => { const res = await promise; setMessage({ ok: res.success, text: res.message }); load(); };
    const showJoined = async (item) => {
        const res = await OnlineRequest(`/live/${item._id}/joined`, { method: "GET" });
        setJoined({ item, list: res.data || [] });
    };
    const edit = (item) => {
        const p = somaliParts(item.startsAt);
        setForm({ ...EMPTY, ...item, course: item.course?._id, date: p.date, time: p.time, joinUrl: item.joinUrl || "", passcode: item.passcode || "", notes: item.notes || "", recordingUrl: item.recordingUrl || "", platform: item.platform });
    };
    const list = result?.data || [];

    return (
        <Page>
            <PageHeading title={t("Live classes")} text={t("Teach your students live, inside Samaale Academy or on Zoom / Google Meet.")}>
                <button type="button" onClick={() => setForm({ ...EMPTY })} className={primaryButton}><CalendarPlus className="h-4 w-4" /> {t("Schedule a class")}</button>
            </PageHeading>
            <Notice message={message} />

            <div className="flex flex-wrap items-center gap-3">
                <div role="tablist" className="inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900">
                    {[["upcoming", t("Upcoming")], ["past", t("Past")]].map(([key, label]) => (
                        <button key={key} type="button" role="tab" aria-selected={when === key} onClick={() => { setWhen(key); setResult(null); }}
                            className={`rounded-lg px-5 py-1.5 text-sm font-semibold transition ${when === key ? "bg-blue-600 text-white shadow" : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}>{label}</button>
                    ))}
                </div>
                <select value={course} onChange={(e) => { setCourse(e.target.value); setResult(null); }} aria-label={t("Course")} className={`${inputClass} !w-auto`}>
                    <option value="">{t("All courses")}</option>
                    {(result?.courses || []).map((c) => <option key={c._id} value={c._id}>{verbatim(c.title)}</option>)}
                </select>
            </div>

            {!result ? <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div> : !list.length ? (
                <div className="rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={CalendarClock} title={when === "upcoming" ? t("No live classes scheduled") : t("No past classes yet")} text={t("Schedule a class: your students are told by email and notification.")}
                        action={<button type="button" onClick={() => setForm({ ...EMPTY })} className={primaryButton}><CalendarPlus className="h-4 w-4" /> {t("Schedule a class")}</button>} />
                </div>
            ) : (
                <ul className="space-y-4">
                    {list.map((item) => {
                        const [label, tone] = STATE[item.state];
                        const inside = item.platform === "samaale";
                        const canOpen = inside && !item.cancelled && item.state !== "ended" && new Date(item.startsAt).getTime() - now < 3600000;
                        return (
                            <li key={item._id} className="flex flex-col gap-4 rounded-2xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 lg:flex-row lg:items-center">
                                <span className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl ${inside ? "bg-blue-50 text-blue-600 dark:bg-blue-950/60" : "bg-violet-50 text-violet-600 dark:bg-violet-950/60"}`}>{inside ? <Radio className="h-6 w-6" /> : <Video className="h-6 w-6" />}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center gap-2">
                                        <strong className="text-gray-900 dark:text-white">{verbatim(item.title)}</strong>
                                        <Badge tone={tone}>{t(label)}</Badge>
                                        <Badge tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">{inside ? t("Samaale live room") : item.platform === "meet" ? "Google Meet" : item.platform === "zoom" ? "Zoom" : item.platform === "teams" ? "Teams" : t("Link")}</Badge>
                                    </span>
                                    <span className="mt-0.5 block text-sm text-gray-500 dark:text-gray-400">{verbatim(item.course?.title)} · {whenText(item.startsAt)} · {t("{{n}} minutes", { n: item.durationMinutes })}</span>
                                    {item.state === "ended" && <span className="mt-0.5 block text-xs text-gray-500">{t("{{n}} student(s) joined", { n: item.joinedCount })}</span>}
                                </span>
                                <span className="flex flex-wrap gap-2">
                                    {canOpen && <Link to={`/online/live/${item._id}/room`} className={primaryButton}><Radio className="h-4 w-4" /> {item.state === "live" || item.startedAt ? t("Open room") : t("Start class")}</Link>}
                                    {!inside && !item.cancelled && item.state !== "ended" && item.joinUrl && <a href={item.joinUrl} target="_blank" rel="noreferrer noopener" className={secondaryButton}><ExternalLink className="h-4 w-4" /> {t("Open link")}</a>}
                                    {item.joinedCount > 0 && <button type="button" onClick={() => showJoined(item)} className={secondaryButton}><Users className="h-4 w-4" /> {item.joinedCount}</button>}
                                    {item.state !== "ended" && !item.cancelled && <button type="button" onClick={() => edit(item)} className={secondaryButton}><Pencil className="h-4 w-4" /> {t("Edit")}</button>}
                                    {item.state === "ended" && <button type="button" onClick={() => edit(item)} className={secondaryButton}><Pencil className="h-4 w-4" /> {t("Recording")}</button>}
                                    {item.cancelled
                                        ? <button type="button" onClick={() => act(OnlineRequest(`/live/${item._id}/cancel`, { body: { cancelled: false } }))} className={secondaryButton}><RotateCcw className="h-4 w-4" /> {t("Restore")}</button>
                                        : item.state !== "ended" && <button type="button" onClick={() => window.confirm(t("Cancel this class? The students are told.")) && act(OnlineRequest(`/live/${item._id}/cancel`, { body: { cancelled: true } }))} className={secondaryButton}><Ban className="h-4 w-4" /> {t("Cancel class")}</button>}
                                    {(item.cancelled || item.state === "ended") && <button type="button" onClick={() => window.confirm(t("Delete this class?")) && act(OnlineRequest(`/live/${item._id}`, { method: "DELETE" }))} aria-label={t("Delete")} className="rounded-xl p-2.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>}
                                </span>
                            </li>
                        );
                    })}
                </ul>
            )}

            {form && <ClassForm initial={form} courses={result?.courses || []} onClose={() => setForm(null)} onSaved={done} />}
            {joined && (
                <Modal title={t("Who joined: {{title}}", { title: joined.item.title })} onClose={() => setJoined(null)}>
                    {joined.list.length ? (
                        <ul className="space-y-2">
                            {joined.list.map((j) => (
                                <li key={j.student._id} className="flex items-center gap-3 text-sm">
                                    <Avatar user={j.student} size="sm" />
                                    <span className="flex-1 font-medium text-gray-900 dark:text-white">{j.student.fullName}</span>
                                    {j.minutes != null && <span className="text-gray-500">{t("{{n}} min", { n: j.minutes })}</span>}
                                    <span className="text-xs text-gray-400">{whenText(j.at)}</span>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="text-sm text-gray-500">{t("Nobody has joined yet.")}</p>}
                </Modal>
            )}
        </Page>
    );
};

export default LiveClasses;
