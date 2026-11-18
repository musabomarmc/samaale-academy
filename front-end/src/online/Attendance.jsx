import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarCheck, Download, Loader2, Lock, Printer, Unlock } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, Panel, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, FormField, inputClass, rateTone } from "./onlineKit.jsx";
import CourseBackLink from "./components/CourseBackLink.jsx";
import { useT } from "../i18n/online.js";

const STATUSES = [
    ["present", "Present", "P", "bg-emerald-600 text-white border-emerald-600"],
    ["absent", "Absent", "A", "bg-red-600 text-white border-red-600"],
    ["late", "Late", "L", "bg-amber-500 text-white border-amber-500"],
    ["excused", "Excused", "E", "bg-gray-600 text-white border-gray-600"]
];

const DAY = 24 * 60 * 60 * 1000;
// Somalia calendar day (UTC+3)
const somaliDay = (ms = Date.now()) => new Date(ms + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
const shiftDay = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
// The school week starts on Saturday
const weekStart = (day) => shiftDay(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 1) % 7));

const Counts = ({ counts }) => {
    const t = useT();
    return (<span className="text-xs text-gray-500 dark:text-gray-400">{t("{{present}} present · {{late}} late · {{absent}} absent · {{excused}} excused", counts)}</span>);
};

// ---------- mark ----------

const MarkAttendance = ({ courses, course, setCourse, date, setDate, isAdmin }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [roster, setRoster] = useState(null);
    const [marks, setMarks] = useState({});   // studentId → { status, note }
    const [topic, setTopic] = useState("");
    const [lock, setLock] = useState(true);
    const [busy, setBusy] = useState(null);
    const [message, setMessage] = useState(null);
    const [round, setRound] = useState(0);
    const [rules, setRules] = useState(null);

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/settings", { method: "GET" }).then((res) => !cancelled && res.success && setRules(res.data.attendance));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!course) return;
        let cancelled = false;
        OnlineRequest(`/attendance/roster?course=${course}&date=${date}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (!res.success) return setMessage({ ok: false, text: res.message });
            setRoster(res.data);
            setTopic(res.data.session?.topic || "");
            setMarks(Object.fromEntries(res.data.students.map((s) => [s._id, { status: s.status, note: s.note }])));
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [course, date, round]);

    const locked = roster?.session?.locked;
    const readOnly = locked && !isAdmin;
    const counts = { present: 0, absent: 0, late: 0, excused: 0 };
    Object.values(marks).forEach((m) => m.status && counts[m.status]++);
    const marked = Object.values(marks).filter((m) => m.status).length;

    const mark = (id, status) => {
        setMarks((m) => ({ ...m, [id]: { ...m[id], status } }));
        if (message && !message.ok) setMessage(null);
    };
    const save = async (submit) => {
        setBusy(submit ? "submit" : "draft");
        const records = Object.entries(marks).filter(([, m]) => m.status).map(([student, m]) => ({ student, status: m.status, note: m.note || "" }));
        const res = await OnlineRequest("/attendance", { method: "PUT", body: { course, date, topic, records, submit, lock } });
        setBusy(null);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) setRound((n) => n + 1);
    };
    const unlock = async () => {
        const res = await OnlineRequest(`/attendance/${roster.session._id}/unlock`, { body: {} });
        setMessage({ ok: res.success, text: res.message });
        if (res.success) setRound((n) => n + 1);
    };

    return (
        <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
                <FormField label={t("Course")}>
                    <select value={course} onChange={(e) => { if (e.target.value === course) return; setCourse(e.target.value); setRoster(null); setMessage(null); }} className={inputClass}>
                        <option value="">{t("Choose a course…")}</option>
                        {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
                    </select>
                </FormField>
                <FormField label={t("Date")}><input type="date" value={date} max={somaliDay()} onChange={(e) => { setDate(e.target.value); setMessage(null); }} className={inputClass} /></FormField>
                <FormField label={t("Topic (optional)")}><input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={120} disabled={readOnly} placeholder={t("e.g. Flexbox and Grid")} className={inputClass} /></FormField>
            </div>
            {rules && (
                <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                    <span><strong className="text-gray-700 dark:text-gray-300">{t("Late")}</strong> = {rules.lateWeight === 0.5 ? t("joined more than {{n}} min after the start (counts as half a class)", { n: rules.lateAfterMinutes }) : t("joined more than {{n}} min after the start", { n: rules.lateAfterMinutes })}</span>
                    {rules.excusedLimit > 0 && <span><strong className="text-gray-700 dark:text-gray-300">{t("Excused")}</strong>: {t("up to {{n}} per student per course; more count as absences", { n: rules.excusedLimit })}</span>}
                    {rules.emailAbsentStudents && <span>{t("Absent students are emailed on submission")}</span>}
                </p>
            )}

            {message && <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"}`}>{message.text}</p>}

            {!course ? (
                <EmptyState Icon={CalendarCheck} title={t("Choose a course")} text={t("Pick a course and a date to open its register.")} />
            ) : !roster ? (
                <div className="flex justify-center py-8 sm:py-12"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>
            ) : !roster.students.length ? (
                <EmptyState Icon={CalendarCheck} title={t("No students enrolled yet")} text={t("Approve applications for this course first.")} />
            ) : (
                <>
                    {locked && (
                        <div className="flex flex-col gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-900 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between">
                            <span className="flex items-center gap-2"><Lock className="h-4 w-4" /> {roster.session.markedBy ? t("Submitted by {{name}} and locked.", { name: roster.session.markedBy }) : t("Submitted and locked.")} {isAdmin ? t("You can unlock it to make changes.") : t("Ask an admin to unlock it.")}</span>
                            {isAdmin && <button type="button" onClick={unlock} className="inline-flex items-center gap-1.5 rounded-lg bg-white/70 dark:bg-gray-900 px-3 py-1.5 font-semibold"><Unlock className="h-4 w-4" /> {t("Unlock")}</button>}
                        </div>
                    )}
                    {!locked && roster.session?.submittedAt && <p className="text-sm text-gray-500 dark:text-gray-400">{roster.session.markedBy ? t("Submitted by {{name}}. You can still correct it.", { name: roster.session.markedBy }) : t("Submitted. You can still correct it.")}</p>}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-gray-600 dark:text-gray-400">{t("{{marked}} of {{total}} marked", { marked, total: roster.students.length })} · <Counts counts={counts} /></p>
                        {!readOnly && (
                            <button type="button" onClick={() => setMarks((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { ...v, status: v.status || "present" }])))}
                                className="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800">{t("Mark everyone else present")}</button>
                        )}
                    </div>

                    <ul className="divide-y divide-gray-100 dark:divide-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900">
                        {roster.students.map((s) => (
                            <li key={s._id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                                <span className="flex min-w-0 flex-1 items-center gap-3">
                                    <Avatar user={s} size="sm" />
                                    <span className="truncate font-medium text-gray-900 dark:text-white">{s.fullName}</span>
                                </span>
                                <div role="radiogroup" aria-label={t("Attendance for {{fullName}}", { fullName: s.fullName })} className="flex gap-1.5">
                                    {STATUSES.map(([value, label, letter, on]) => {
                                        const checked = marks[s._id]?.status === value;
                                        return (
                                            <button key={value} type="button" role="radio" aria-checked={checked} aria-label={t(label)} title={t(label)} disabled={readOnly}
                                                onClick={() => mark(s._id, value)}
                                                className={`h-9 min-w-9 rounded-lg border px-2.5 text-sm font-bold transition disabled:cursor-not-allowed ${checked ? on : "border-gray-200 dark:border-gray-700 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800"}`}>
                                                <span className="sm:hidden">{letter}</span><span className="hidden sm:inline">{t(label)}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <input value={marks[s._id]?.note || ""} onChange={(e) => setMarks((m) => ({ ...m, [s._id]: { ...m[s._id], note: e.target.value } }))} disabled={readOnly}
                                    placeholder={t("Note")} aria-label={t("Note for {{fullName}}", { fullName: s.fullName })} maxLength={200} className={`${inputClass} sm:w-48`} />
                            </li>
                        ))}
                    </ul>

                    {!readOnly && (
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                <input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} className="h-4 w-4 accent-blue-600" /> {t("Lock after submitting")}</label>
                            <div className="flex gap-2 sm:ml-auto">
                                <button type="button" onClick={() => save(false)} disabled={!!busy} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-60">
                                    {busy === "draft" && <Loader2 className="h-4 w-4 animate-spin" />} {t("Save draft")}</button>
                                <button type="button" onClick={() => save(true)} disabled={!!busy} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                                    {busy === "submit" && <Loader2 className="h-4 w-4 animate-spin" />} {t("Submit attendance")}</button>
                            </div>
                        </div>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("Students marked absent are emailed when you submit.")}</p>
                </>
            )}
        </div>
    );
};

// ---------- sessions ----------

const Sessions = ({ courses, onOpen }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [course, setCourse] = useState("");
    const [from, setFrom] = useState(shiftDay(somaliDay(), -29));
    const [to, setTo] = useState(somaliDay());
    const [list, setList] = useState(null);

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/attendance/sessions?from=${from}&to=${to}${course ? `&course=${course}` : ""}`, { method: "GET" }).then((res) => !cancelled && setList(res.data || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [course, from, to]);

    return (
        <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
                <select aria-label={t("Course")} value={course} onChange={(e) => setCourse(e.target.value)} className={inputClass}>
                    <option value="">{t("All courses")}</option>
                    {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
                <input type="date" aria-label={t("From")} value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
                <input type="date" aria-label={t("To")} value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} />
            </div>
            {!list ? <div className="flex justify-center py-8 sm:py-12"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div> : !list.length ? (
                <EmptyState Icon={CalendarCheck} title={t("No sessions in this period")} />
            ) : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900">
                    {list.map((s) => (
                        <li key={s._id}>
                            <button type="button" onClick={() => onOpen(s.course._id, s.date)} className="flex w-full flex-col gap-2 p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-800/50 sm:flex-row sm:items-center">
                                <span className="w-28 font-mono text-sm text-gray-600 dark:text-gray-400">{s.date}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-semibold text-gray-900 dark:text-white">{s.course?.title}{s.topic ? ` · ${s.topic}` : ""}</span>
                                    <Counts counts={s.counts} />
                                </span>
                                <span className="flex items-center gap-2">
                                    {!s.submitted && <Badge tone="bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300">{t("Draft")}</Badge>}
                                    {s.locked && <Badge tone="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">{t("Locked")}</Badge>}
                                    <span className={`w-14 text-right font-bold ${rateTone(s.rate)}`}>{s.rate === null ? "—" : `${s.rate}%`}</span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

// ---------- reports ----------

const Reports = ({ courses }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const today = somaliDay();
    const presets = { today: [today, today], week: [weekStart(today), today], month: [`${today.slice(0, 8)}01`, today] };
    const [preset, setPreset] = useState("week");
    const [range, setRange] = useState(presets.week);
    const [course, setCourse] = useState("");
    const [report, setReport] = useState(null);
    const query = `from=${range[0]}&to=${range[1]}${course ? `&course=${course}` : ""}`;

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/attendance/report?${query}`, { method: "GET" }).then((res) => !cancelled && setReport(res.data || null));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query]);

    const choose = (key) => {
        setPreset(key);
        if (presets[key]) setRange(presets[key]);
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-end gap-3 print:hidden">
                <div className="flex gap-1 rounded-xl bg-gray-100 dark:bg-gray-800/60 p-1">
                    {[["today", "Today"], ["week", "This week"], ["month", "This month"], ["custom", "Custom"]].map(([key, label]) => (
                        <button key={key} type="button" onClick={() => choose(key)} aria-pressed={preset === key}
                            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${preset === key ? "bg-white dark:bg-gray-900 shadow text-gray-900 dark:text-white" : "text-gray-600 dark:text-gray-400"}`}>{t(label)}</button>
                    ))}
                </div>
                {preset === "custom" && (
                    <>
                        <input type="date" aria-label={t("From")} value={range[0]} onChange={(e) => setRange([e.target.value, range[1]])} className={`${inputClass} w-auto`} />
                        <input type="date" aria-label={t("To")} value={range[1]} onChange={(e) => setRange([range[0], e.target.value])} className={`${inputClass} w-auto`} />
                    </>
                )}
                <select aria-label={t("Course")} value={course} onChange={(e) => setCourse(e.target.value)} className={`${inputClass} w-auto`}>
                    <option value="">{t("All courses")}</option>
                    {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
                <div className="ml-auto flex gap-2">
                    <a href={`/api/online/attendance/report?${query}&format=csv`} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"><Download className="h-4 w-4" /> {t("Excel (CSV)")}</a>
                    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"><Printer className="h-4 w-4" /> {t("Print or PDF")}</button>
                </div>
            </div>

            {!report ? <div className="flex justify-center py-8 sm:py-12"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div> : (
                <>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t("Attendance")} {report.range.from === report.range.to ? t("on {{from}}", { from: report.range.from }) : t("from {{from}} to {{to}}", { from: report.range.from, to: report.range.to })}</h2>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                        {[["Attendance", report.totals.rate === null ? "—" : `${report.totals.rate}%`], ["Present", report.totals.present], ["Late", report.totals.late], ["Absent", report.totals.absent], ["Excused", report.totals.excused]].map(([label, value]) => (
                            <div key={label} className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 p-4">
                                <p className="text-2xl font-extrabold text-gray-900 dark:text-white">{value}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{t(label)}</p>
                            </div>
                        ))}
                    </div>
                    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
                        <Panel title={t("By student")}>
                            {!report.rows.length ? <p className="text-sm text-gray-500">{t("No attendance recorded in this period.")}</p> : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead><tr className="text-left text-xs uppercase tracking-wider text-gray-500"><th className="py-2 pr-3">{t("Student")}</th><th className="pr-3">{t("Course")}</th><th className="pr-2 text-right">P</th><th className="pr-2 text-right">L</th><th className="pr-2 text-right">A</th><th className="pr-2 text-right">E</th><th className="text-right">%</th></tr></thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                            {report.rows.map((r) => (
                                                <tr key={`${r.courseId}:${r.studentId}`} className="text-gray-800 dark:text-gray-200">
                                                    <td className="py-2 pr-3 font-medium">{r.student}</td><td className="pr-3 text-gray-500">{r.course}</td>
                                                    <td className="pr-2 text-right">{r.present}</td><td className="pr-2 text-right">{r.late}</td><td className="pr-2 text-right">{r.absent}</td><td className="pr-2 text-right">{r.excused}</td>
                                                    <td className={`text-right font-bold ${rateTone(r.rate)}`}>{r.rate === null ? "—" : `${r.rate}%`}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </Panel>
                        <Panel title={t("By day")}>
                            {!report.days.length ? <p className="text-sm text-gray-500">{t("No classes recorded.")}</p> : (
                                <ul className="space-y-2 text-sm">
                                    {report.days.map((d) => (
                                        <li key={d.date} className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-gray-600 dark:text-gray-400">{d.date}</span>
                                            <span className="text-xs text-gray-500">{d.present}P · {d.late}L · {d.absent}A · {d.excused}E</span>
                                            <span className={`font-bold ${rateTone(d.rate)}`}>{d.rate === null ? "—" : `${d.rate}%`}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Panel>
                    </div>
                </>
            )}
        </div>
    );
};

// Online → Attendance
const Attendance = () => {
    const t = useT();
    const { user, OnlineRequest } = useApi();
    const [params, setParams] = useSearchParams();
    const [courses, setCourses] = useState([]);
    const tab = params.get("tab") || "mark";
    const [course, setCourse] = useState(params.get("course") || "");
    const [date, setDate] = useState(params.get("date") || somaliDay());

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/manage/courses", { method: "GET" }).then((res) => !cancelled && setCourses(res.data || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const setTab = (next) => setParams({ tab: next }, { replace: true });
    const open = (courseId, day) => {
        setCourse(courseId);
        setDate(day);
        setParams({ tab: "mark" }, { replace: true });
    };

    return (
        <Page>
            <div className="print:hidden"><CourseBackLink courseId={course} /></div>
            <div className="print:hidden">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">{t("Online program")}</p>
                <h1 className="mt-1 text-3xl font-extrabold text-gray-900 dark:text-white">{t("Attendance")}</h1>
            </div>
            <div className="flex gap-1 rounded-2xl bg-gray-100 dark:bg-gray-800/60 p-1 w-fit print:hidden" role="tablist">
                {[["mark", "Mark attendance"], ["sessions", "Sessions"], ["reports", "Reports"]].map(([key, label]) => (
                    <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === key ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow" : "text-gray-600 dark:text-gray-400"}`}>{t(label)}</button>
                ))}
            </div>
            {tab === "mark" && <MarkAttendance courses={courses} course={course} setCourse={setCourse} date={date} setDate={setDate} isAdmin={user?.role === "admin"} />}
            {tab === "sessions" && <Sessions courses={courses} onOpen={open} />}
            {tab === "reports" && <Reports courses={courses} />}
        </Page>
    );
};

export default Attendance;
