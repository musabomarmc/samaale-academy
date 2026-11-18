import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, BellRing, CalendarX2, CheckCircle2, ClipboardList, FileText, Loader2, MessageSquareWarning, Receipt, Search, ShieldAlert, ThumbsUp, Trash2, Send, FolderOpen } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, FormField, inputClass } from "./onlineKit.jsx";
import { Modal, Notice, PageHeading, primaryButton, secondaryButton, modalActions } from "./teachingKit.jsx";
import { useT, verbatim, formatDate } from "../i18n/online.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";

// ---------- shared ----------

const LEVEL = {
    critical: { label: "Needs action", tone: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300", ring: "border-red-300 dark:border-red-900", Icon: ShieldAlert },
    at_risk: { label: "At risk", tone: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300", ring: "border-amber-300 dark:border-amber-900", Icon: AlertTriangle },
    on_track: { label: "On track", tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300", ring: "border-gray-200/80 dark:border-gray-800", Icon: CheckCircle2 }
};

const LevelBadge = ({ level }) => {
    const t = useT();
    const { label, tone, Icon } = LEVEL[level];
    return <Badge tone={tone}><Icon className="mr-1 inline h-3 w-3" />{t(label)}</Badge>;
};

// What each flag says, with its number filled in
const FLAG_TEXT = {
    low_attendance: (t, v) => t("Attendance is {{value}}%", { value: v }),
    absent_streak: (t, v) => t("Missed the last {{value}} classes in a row", { value: v }),
    inactive: (t, v) => t("No activity for {{value}} days", { value: v }),
    fee_overdue: (t, v) => t("Course fee unpaid for {{value}} days", { value: v }),
    behind_lessons: (t, v) => t("Finished only {{value}}% of the lessons", { value: v }),
    missed_records: (t, v) => t("Recorded the attendance of only {{value}}% of the scheduled classes", { value: v }),
    late_records: (t, v) => t("{{value}}% of attendance records were sent more than a day late", { value: v }),
    no_new_lessons: (t, v) => t("{{value}} running course(s) got no new lesson in two weeks", { value: v }),
    grading_backlog: (t, v) => t("{{value}} assignment(s) have waited over a week for a grade", { value: v }),
    low_rating: (t, v) => t("Students rate the courses {{value}} / 5", { value: v }),
    low_student_attendance: (t, v) => t("Student attendance is only {{value}}%", { value: v }),
    students_at_risk: (t, v) => t("{{value}}% of the students are at risk", { value: v })
};

const Flags = ({ flags }) => {
    const t = useT();
    if (!flags.length) return <p className="text-sm text-emerald-700 dark:text-emerald-400">{t("Everything is in order.")}</p>;
    return (
        <ul className="space-y-1">
            {flags.map((f) => (
                <li key={f.code} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${f.level === "critical" ? "bg-red-500" : "bg-amber-500"}`} />
                    {FLAG_TEXT[f.code](t, f.value)}
                </li>
            ))}
        </ul>
    );
};

const Metric = ({ label, value, bad }) => (
    <span className="flex flex-col items-center rounded-xl bg-gray-50 px-2 py-2 text-center dark:bg-gray-800/60">
        <span className={`text-sm font-bold ${bad ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-white"}`}>{value}</span>
        <span className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</span>
    </span>
);

const Summary = ({ summary, level, onLevel }) => {
    const t = useT();
    const items = [["", t("All"), summary.total], ["critical", t("Needs action"), summary.critical], ["at_risk", t("At risk"), summary.atRisk], ["on_track", t("On track"), summary.onTrack]];
    return (
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900" role="group" aria-label={t("Show")}>
            {items.map(([key, label, n]) => (
                <button key={key || "all"} type="button" onClick={() => onLevel(key)} aria-pressed={level === key}
                    className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${level === key ? "bg-blue-600 text-white shadow" : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}>
                    {label} <span className="ml-1 opacity-70">{n}</span>
                </button>
            ))}
        </div>
    );
};

const KINDS = [
    ["reminder", "Reminder", BellRing],
    ["warning", "Warning (they must acknowledge it)", MessageSquareWarning],
    ["commendation", "Praise", ThumbsUp],
    ["note", "Internal note (only staff see it)", FileText]
];

const dateText = (date) => (date ? formatDate(date, { day: true, month: "short", year: true }) : "");

// ---------- write to someone ----------

const NoteDialog = ({ target, onClose, onDone }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [kind, setKind] = useState(target.suggest || "reminder");
    const [body, setBody] = useState(target.prefill || "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const send = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const res = await OnlineRequest("/accountability/notes", { body: { subject: target.subject, course: target.course, kind, text: body } });
        setBusy(false);
        if (res.success) onDone(res.message);
        else setError(res.message);
    };

    return (
        <Modal title={t("Write to {{name}}", { name: target.name })} Icon={Send} onClose={onClose}>
            <form onSubmit={send} className="space-y-4">
                <fieldset>
                    <legend className="mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">{t("What is this?")}</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                        {KINDS.map(([key, label, Icon]) => (
                            <label key={key} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${kind === key ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40" : "border-gray-200 dark:border-gray-700"}`}>
                                <input type="radio" name="kind" checked={kind === key} onChange={() => setKind(key)} className="sr-only" />
                                <Icon className="h-4 w-4 shrink-0" /> {t(label)}
                            </label>
                        ))}
                    </div>
                </fieldset>
                <FormField label={t("Message")} hint={kind === "note" ? t("Only teachers and admins can read this.") : t("They get this as a notification and an email.")}>
                    <textarea required rows={5} minLength={5} maxLength={1500} value={body} onChange={(e) => setBody(e.target.value)} className={inputClass} autoFocus />
                </FormField>
                {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{t(error)}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {kind === "note" ? t("Save note") : t("Send")}</button>
                </div>
            </form>
        </Modal>
    );
};

// ---------- someone's file ----------

const NOTE_LABEL = { reminder: "Reminder", warning: "Warning", commendation: "Praise", note: "Internal note" };
const NOTE_TONE = {
    reminder: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
    warning: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
    commendation: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    note: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
};

const NoteList = ({ notes, onAcknowledge, onDelete }) => {
    const t = useT();
    if (!notes.length) return <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">{t("Nothing recorded yet.")}</p>;
    return (
        <ul className="space-y-3">
            {notes.map((n) => (
                <li key={n._id} className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <Badge tone={NOTE_TONE[n.kind]}>{t(NOTE_LABEL[n.kind])}</Badge>
                        <span>{dateText(n.createdAt)}</span>
                        {n.by && <span>· {verbatim(n.by)}</span>}
                        {n.course && <span>· {verbatim(n.course)}</span>}
                        {n.kind === "warning" && (n.acknowledgedAt ? <span className="text-emerald-600 dark:text-emerald-400">· {t("Acknowledged {{date}}", { date: dateText(n.acknowledgedAt) })}</span> : <span className="font-semibold text-red-600 dark:text-red-400">· {t("Not acknowledged yet")}</span>)}
                        {onDelete && <button type="button" onClick={() => onDelete(n)} aria-label={t("Delete")} className="ml-auto rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"><Trash2 className="h-3.5 w-3.5" /></button>}
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm text-gray-800 dark:text-gray-200">{verbatim(n.text)}</p>
                    {onAcknowledge && n.kind === "warning" && !n.acknowledgedAt && (
                        <button type="button" onClick={() => onAcknowledge(n)} className={`${primaryButton} mt-3`}><CheckCircle2 className="h-4 w-4" /> {t("I have read this and will act on it")}</button>
                    )}
                </li>
            ))}
        </ul>
    );
};

const FileDialog = ({ target, onClose }) => {
    const t = useT();
    const { user, OnlineRequest } = useApi();
    const [notes, setNotes] = useState(null);
    useEffect(() => {
        OnlineRequest(`/accountability/notes?subject=${target.subject}`, { method: "GET" }).then((res) => setNotes(res.data || []));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [target.subject]);
    const remove = async (n) => {
        if (!await confirmDialog(t("Delete this note?"))) return;
        const res = await OnlineRequest(`/accountability/notes/${n._id}`, { method: "DELETE" });
        if (res.success) setNotes((list) => list.filter((x) => x._id !== n._id));
    };
    return (
        <Modal title={t("{{name}}'s file", { name: target.name })} Icon={FolderOpen} onClose={onClose} wide>
            {notes ? <NoteList notes={notes} onDelete={user.role === "admin" ? remove : null} /> : <div className="flex justify-center py-6 sm:py-10"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>}
        </Modal>
    );
};

// ---------- staff: students ----------

const StudentsView = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [result, setResult] = useState(null);
    const [course, setCourse] = useState("");
    const [level, setLevel] = useState("");
    const [q, setQ] = useState("");
    const [writing, setWriting] = useState(null);
    const [file, setFile] = useState(null);
    const [message, setMessage] = useState(null);
    const query = new URLSearchParams(Object.entries({ course, q }).filter(([, v]) => v)).toString();

    const load = useCallback(() => OnlineRequest(`/accountability/students${query ? `?${query}` : ""}`, { method: "GET" }).then(setResult), [query]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        const timer = setTimeout(load, q ? 300 : 0);
        return () => clearTimeout(timer);
    }, [load, q]);

    const reminderFor = (row) => [
        t("Hello {{name}}, here is where you stand in {{course}}:", { name: row.student.fullName.split(" ")[0], course: row.course.title }),
        ...row.flags.map((f) => `• ${FLAG_TEXT[f.code](t, f.value)}`),
        t("Please get back on track this week. Tell us if something is stopping you.")
    ].join("\n");

    const data = result?.data;
    const rows = (data?.rows || []).filter((r) => !level || r.level === level);

    return (
        <div className="space-y-5">
            <Notice message={message} />
            <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto]">
                <label className="relative">
                    <span className="sr-only">{t("Search students")}</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Student name or email")} className={`${inputClass} pl-9`} />
                </label>
                <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label={t("Course")} className={inputClass}>
                    <option value="">{t("All courses")}</option>
                    {(data?.courses || []).map((c) => <option key={c._id} value={c._id}>{verbatim(c.title)}</option>)}
                </select>
                {data && <Summary summary={data.summary} level={level} onLevel={setLevel} />}
            </div>

            {!result ? <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div> : !rows.length ? (
                <div className="rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={ClipboardList} title={t("No students to show")} text={t("Students appear here once their course has started.")} />
                </div>
            ) : (
                <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {rows.map((row) => (
                        <li key={row.applicationId} className={`flex flex-col rounded-2xl border bg-white p-4 dark:bg-gray-900 ${LEVEL[row.level].ring}`}>
                            <div className="flex items-start gap-3">
                                <Avatar user={row.student} size="md" />
                                <span className="min-w-0 flex-1">
                                    <Link to={`/online/students/${row.student._id}`} className="block truncate font-bold text-gray-900 hover:text-blue-700 dark:text-white">{row.student.fullName}</Link>
                                    <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{verbatim(row.course.title)}</span>
                                </span>
                                <LevelBadge level={row.level} />
                            </div>
                            <div className="mt-3 grid grid-cols-4 gap-2">
                                <Metric label={t("Attend.")} value={row.attendance.rate == null ? "—" : `${row.attendance.rate}%`} bad={row.flags.some((f) => f.code === "low_attendance")} />
                                <Metric label={t("Missed")} value={row.absentStreak} bad={row.flags.some((f) => f.code === "absent_streak")} />
                                <Metric label={t("Lessons")} value={`${row.lessons.done}/${row.lessons.total}`} bad={row.flags.some((f) => f.code === "behind_lessons")} />
                                <Metric label={t("Fee")} value={row.fee.daysDue ? t("{{n}} d", { n: row.fee.daysDue }) : "✓"} bad={row.flags.some((f) => f.code === "fee_overdue")} />
                            </div>
                            <div className="mt-3 flex-1"><Flags flags={row.flags} /></div>
                            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                                <button type="button" onClick={() => setWriting({ subject: row.student._id, name: row.student.fullName, course: row.course._id, suggest: row.flags.length ? "reminder" : "commendation", prefill: row.flags.length ? reminderFor(row) : "" })} className={secondaryButton}>
                                    <BellRing className="h-4 w-4" /> {row.flags.length ? t("Remind") : t("Write")}</button>
                                <button type="button" onClick={() => setFile({ subject: row.student._id, name: row.student.fullName })} className="text-sm font-semibold text-blue-600 hover:underline dark:text-sky-400">{t("File")}</button>
                                {row.openWarnings > 0 && <span className="ml-auto text-xs font-semibold text-red-600 dark:text-red-400">{t("{{n}} warning(s) not acknowledged", { n: row.openWarnings })}</span>}
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {writing && <NoteDialog target={writing} onClose={() => setWriting(null)} onDone={(text) => { setWriting(null); setMessage({ ok: true, text }); load(); }} />}
            {file && <FileDialog target={file} onClose={() => setFile(null)} />}
        </div>
    );
};

// ---------- admins: teachers ----------

const TeacherCard = ({ row, onWrite, onFile, self = false }) => {
    const t = useT();
    const has = (code) => row.flags.some((f) => f.code === code);
    return (
        <li className={`flex flex-col rounded-2xl border bg-white p-4 dark:bg-gray-900 ${LEVEL[row.level].ring}`}>
            <div className="flex items-start gap-3">
                <Avatar user={row.teacher} size="md" />
                <span className="min-w-0 flex-1">
                    {self ? <span className="block truncate font-bold text-gray-900 dark:text-white">{row.teacher.fullName}</span>
                        : <Link to={`/online/teachers/${row.teacher._id}`} className="block truncate font-bold text-gray-900 hover:text-blue-700 dark:text-white">{row.teacher.fullName}</Link>}
                    <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{row.runningCourses.length ? row.runningCourses.map((c) => verbatim(c.title)).join(", ") : t("No course running now")}</span>
                </span>
                <LevelBadge level={row.level} />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
                <Metric label={t("Classes")} value={row.classes.rate == null ? "—" : `${row.classes.rate}%`} bad={has("missed_records") || has("late_records")} />
                <Metric label={t("New lessons")} value={row.lessonsAdded} bad={has("no_new_lessons")} />
                <Metric label={t("To grade")} value={row.gradingBacklog} bad={has("grading_backlog")} />
                <Metric label={t("At risk")} value={`${row.students.flagged}/${row.students.total}`} bad={has("students_at_risk")} />
            </div>
            <div className="mt-3 flex-1"><Flags flags={row.flags} /></div>
            {!self && <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                <button type="button" onClick={() => onWrite(row)} className={secondaryButton}><BellRing className="h-4 w-4" /> {row.flags.length ? t("Remind") : t("Write")}</button>
                <button type="button" onClick={() => onFile(row)} className="text-sm font-semibold text-blue-600 hover:underline dark:text-sky-400">{t("File")}</button>
                {row.openWarnings > 0 && <span className="ml-auto text-xs font-semibold text-red-600 dark:text-red-400">{t("{{n}} warning(s) not acknowledged", { n: row.openWarnings })}</span>}
            </div>}
        </li>
    );
};

const TeachersView = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [result, setResult] = useState(null);
    const [level, setLevel] = useState("");
    const [writing, setWriting] = useState(null);
    const [file, setFile] = useState(null);
    const [message, setMessage] = useState(null);
    const load = useCallback(() => OnlineRequest("/accountability/teachers", { method: "GET" }).then(setResult), []); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { load(); }, [load]);
    const data = result?.data;
    const rows = (data?.rows || []).filter((r) => !level || r.level === level);
    const reminderFor = (row) => [
        t("Hello {{name}}, here is how your classes look this month:", { name: row.teacher.fullName.split(" ")[0] }),
        ...row.flags.map((f) => `• ${FLAG_TEXT[f.code](t, f.value)}`),
        t("Please fix this before your next class and tell us if you need support.")
    ].join("\n");

    return (
        <div className="space-y-5">
            <Notice message={message} />
            {data && <Summary summary={data.summary} level={level} onLevel={setLevel} />}
            {!result ? <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div> : !rows.length ? (
                <div className="rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={ClipboardList} title={t("No teachers to show")} text={t("Online teachers appear here with their scorecards.")} />
                </div>
            ) : (
                <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {rows.map((row) => (
                        <TeacherCard key={row.teacher._id} row={row}
                            onWrite={(r) => setWriting({ subject: r.teacher._id, name: r.teacher.fullName, suggest: r.flags.length ? "reminder" : "commendation", prefill: r.flags.length ? reminderFor(r) : "" })}
                            onFile={(r) => setFile({ subject: r.teacher._id, name: r.teacher.fullName })} />
                    ))}
                </ul>
            )}
            {data && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                    {t("Classes are checked over the last {{days}} days: a teacher should record attendance for at least {{rate}}% of the scheduled classes, within a day.", { days: data.rules.windowDays, rate: data.rules.recordsAtRisk })}
                </p>
            )}
            {writing && <NoteDialog target={writing} onClose={() => setWriting(null)} onDone={(text) => { setWriting(null); setMessage({ ok: true, text }); load(); }} />}
            {file && <FileDialog target={file} onClose={() => setFile(null)} />}
        </div>
    );
};

// ---------- my own file (students and teachers) ----------

const Commitments = ({ rules, teacher }) => {
    const t = useT();
    const items = teacher ? [
        t("Record the attendance of at least {{n}}% of your scheduled classes, within a day.", { n: rules.recordsAtRisk }),
        t("Add a new lesson to every running course at least every {{n}} days.", { n: rules.noLessonsDays }),
        t("Grade assignments within a week."),
        t("Keep student ratings above {{n}} / 5.", { n: rules.ratingAtRisk })
    ] : [
        t("Attend at least {{n}}% of your classes.", { n: rules.attendanceAtRisk }),
        t("Do not miss {{n}} classes in a row.", { n: rules.absentStreakAtRisk + 1 }),
        t("Open or finish a lesson at least every {{n}} days.", { n: rules.inactiveAtRisk }),
        t("Finish at least {{n}}% of the published lessons.", { n: rules.lessonsAtRisk }),
        t("Pay the monthly course fee within {{n}} days.", { n: rules.feeOverdueAtRisk })
    ];
    return (
        <section className="rounded-2xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <h2 className="font-bold text-gray-900 dark:text-white">{t("What is expected of you")}</h2>
            <ul className="mt-3 space-y-1.5 text-sm text-gray-700 dark:text-gray-300">
                {items.map((item) => <li key={item} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" /> {item}</li>)}
            </ul>
        </section>
    );
};

const MineView = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [result, setResult] = useState(null);
    const [message, setMessage] = useState(null);
    const load = useCallback(() => OnlineRequest("/accountability/me", { method: "GET" }).then(setResult), []); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { load(); }, [load]);

    const acknowledge = async (n) => {
        const res = await OnlineRequest(`/accountability/notes/${n._id}/acknowledge`, { body: {} });
        setMessage({ ok: res.success, text: res.message });
        if (res.success) load();
    };

    if (!result) return <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    if (!result.success) return <Notice message={{ ok: false, text: result.message }} />;
    const { data } = result;
    const unread = data.notes.filter((n) => n.kind === "warning" && !n.acknowledgedAt).length;
    const teacher = data.role === "teacher";

    return (
        <div className="space-y-6">
            <Notice message={message} />
            {unread > 0 && (
                <p className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
                    <MessageSquareWarning className="h-5 w-5" /> {t("You have {{n}} warning(s) to acknowledge below.", { n: unread })}
                </p>
            )}
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-4 lg:col-span-2">
                    {teacher ? (
                        <ul><TeacherCard row={data.card} self /></ul>
                    ) : data.rows.length ? (
                        <ul className="grid gap-4 sm:grid-cols-2">
                            {data.rows.map((row) => (
                                <li key={row.applicationId} className={`flex flex-col rounded-2xl border bg-white p-4 dark:bg-gray-900 ${LEVEL[row.level].ring}`}>
                                    <div className="flex items-start gap-2">
                                        <span className="min-w-0 flex-1 truncate font-bold text-gray-900 dark:text-white">{verbatim(row.course.title)}</span>
                                        <LevelBadge level={row.level} />
                                    </div>
                                    <div className="mt-3 grid grid-cols-4 gap-2">
                                        <Metric label={t("Attend.")} value={row.attendance.rate == null ? "—" : `${row.attendance.rate}%`} bad={row.flags.some((f) => f.code === "low_attendance")} />
                                        <Metric label={t("Missed")} value={row.absentStreak} bad={row.flags.some((f) => f.code === "absent_streak")} />
                                        <Metric label={t("Lessons")} value={`${row.lessons.done}/${row.lessons.total}`} bad={row.flags.some((f) => f.code === "behind_lessons")} />
                                        <Metric label={t("Fee")} value={row.fee.daysDue ? t("{{n}} d", { n: row.fee.daysDue }) : "✓"} bad={row.flags.some((f) => f.code === "fee_overdue")} />
                                    </div>
                                    <div className="mt-3"><Flags flags={row.flags} /></div>
                                    {row.fee.daysDue > 0 && <Link to={`/online/pay/${row.applicationId}`} className={`${primaryButton} mt-3 self-start`}><Receipt className="h-4 w-4" /> {t("Pay the course fee")}</Link>}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                            <EmptyState Icon={CalendarX2} title={t("Nothing to track yet")} text={t("Your accountability appears here once your online course has started.")}
                                action={<Link to="/online/courses" className={primaryButton}>{t("Available courses")}</Link>} />
                        </div>
                    )}
                </div>
                <div className="space-y-4">
                    <Commitments rules={data.rules} teacher={teacher} />
                    <section className="rounded-2xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                        <h2 className="mb-3 font-bold text-gray-900 dark:text-white">{t("Messages from your teachers")}</h2>
                        <NoteList notes={data.notes} onAcknowledge={acknowledge} />
                    </section>
                </div>
            </div>
        </div>
    );
};

// ---------- page ----------

// Online → Accountability. Students see their own commitments; teachers follow their students and see their own scorecard;
// admins follow every student and every online teacher.
const Accountability = () => {
    const t = useT();
    const { user } = useApi();
    const [tab, setTab] = useState(user.role === "student" ? "me" : "students");
    const tabs = user.role === "admin" ? [["students", "Students"], ["teachers", "Teachers"]] : user.role === "teacher" ? [["students", "My students"], ["me", "My scorecard"]] : [];

    return (
        <Page>
            <PageHeading eyebrow={t("Online")} title={user.role === "student" ? t("My accountability") : t("Accountability")}
                text={user.role === "student" ? t("What you committed to in your online courses, and how you are keeping it.") : user.role === "admin" ? t("Who is keeping their commitments and who needs help: students and online teachers.") : t("Follow your students and see how you are doing yourself.")} />
            {tabs.length > 0 && (
                <div role="tablist" className="inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900">
                    {tabs.map(([key, label]) => (
                        <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-5 py-1.5 text-sm font-semibold transition ${tab === key ? "bg-blue-600 text-white shadow" : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}>
                            {t(label)}</button>
                    ))}
                </div>
            )}
            {tab === "students" && <StudentsView />}
            {tab === "teachers" && <TeachersView />}
            {tab === "me" && <MineView />}
        </Page>
    );
};

export default Accountability;
