import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Ban, CheckCircle2, Loader2, Mail, Pencil, Send, ShieldCheck } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, Panel, EmptyState, InfoRow } from "../components/DashboardKit.jsx";
import { Badge, FEE_STATUS, FormField, GROUPS, dateLabel, inputClass, rateTone } from "./onlineKit.jsx";
import { useT } from "../i18n/online.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";

const ATTENDANCE_TONES = {
    present: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    late: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    absent: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
    excused: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
};

// Online → Students → a student: details, courses, attendance, payments and progress
const StudentProfile = () => {
    const t = useT();
    const { id } = useParams();
    const { OnlineRequest } = useApi();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState(null);
    const [round, setRound] = useState(0);
    const [editing, setEditing] = useState(null);   // { fullName, phone, country } while editing
    const [mail, setMail] = useState({ subject: "", message: "" });
    const [courses, setCourses] = useState([]);
    const [moving, setMoving] = useState(null);     // enrollment id being moved

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/students/${id}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) setData(res.data);
            else setError(res.message);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, round]);

    useEffect(() => {
        if (!data?.canManage) return;
        let cancelled = false;
        OnlineRequest("/manage/courses", { method: "GET" }).then((res) => !cancelled && setCourses(res.data || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data?.canManage]);

    if (error) return <Page><p className="text-gray-600 dark:text-gray-400">{error} <Link to="/online/students" className="text-blue-600 underline">{t("Back to students")}</Link></p></Page>;
    if (!data) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    const { student, enrollments, attendance, payments, progress, canManage } = data;
    const act = async (promise, refresh = true) => {
        const res = await promise;
        setMessage({ ok: res.success, text: res.message });
        if (res.success && refresh) setRound((n) => n + 1);
        return res.success;
    };
    const saveDetails = async (e) => {
        e.preventDefault();
        if (await act(OnlineRequest(`/students/${id}`, { method: "PATCH", body: editing }))) setEditing(null);
    };
    const setStatus = async (status) => {
        if (status === "suspended" && !await confirmDialog(t("Suspend {{fullName}}? They will be signed out and cannot sign in until reactivated.", { fullName: student.fullName }))) return;
        act(OnlineRequest(`/students/${id}/status`, { method: "PATCH", body: { status } }));
    };
    const remove = (e) => {
        const note = window.prompt(`Remove ${student.fullName} from ${e.course.title}? Reason (sent to the student):`);
        if (note === null) return;
        act(OnlineRequest(`/enrollments/${e._id}/remove`, { body: { note } }));
    };
    const complete = async (e) => await confirmDialog(t("Mark {{title}} as completed for {{fullName}}?", { title: e.course.title, fullName: student.fullName })) && act(OnlineRequest(`/enrollments/${e._id}/complete`, { body: {} }));
    const move = async (e, courseId) => {
        if (!courseId) return;
        if (await act(OnlineRequest(`/enrollments/${e._id}/move`, { body: { courseId } }))) setMoving(null);
    };
    const send = async (e) => {
        e.preventDefault();
        if (await act(OnlineRequest(`/students/${id}/message`, { body: mail }), false)) setMail({ subject: "", message: "" });
    };

    return (
        <Page>
            <Link to="/online/students" className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {t("Students")}</Link>

            <section className="flex flex-col gap-5 rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 text-white sm:flex-row sm:items-center">
                <Avatar user={student} size="lg" className="ring-4 ring-white/10" />
                <div className="min-w-0 flex-1">
                    <h1 className="truncate text-2xl font-extrabold">{student.fullName}</h1>
                    <p className="text-sm text-blue-100/80">{student.email}{student.phone ? ` · ${student.phone}` : ""}</p>
                    <p className="mt-1 text-xs text-blue-200/70">{t("Student since {{date}}", { date: dateLabel(student.createdAt) })} · {student.status === "suspended" ? <span className="font-semibold text-red-300">{t("Suspended")}</span> : t("Active account")}</p>
                </div>
                {canManage && (
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setEditing({ fullName: student.fullName, phone: student.phone || "", country: student.country || "" })} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20"><Pencil className="h-4 w-4" /> {t("Edit")}</button>
                        {student.status === "suspended"
                            ? <button type="button" onClick={() => setStatus("active")} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-sm font-semibold hover:bg-emerald-600"><ShieldCheck className="h-4 w-4" /> {t("Reactivate")}</button>
                            : <button type="button" onClick={() => setStatus("suspended")} className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/90 px-3 py-2 text-sm font-semibold hover:bg-red-600"><Ban className="h-4 w-4" /> {t("Suspend")}</button>}
                    </div>
                )}
            </section>

            {message && <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"}`}>{message.text}</p>}

            {editing && (
                <Panel title={t("Edit student details")}>
                    <form onSubmit={saveDetails} className="grid gap-4 sm:grid-cols-3">
                        <FormField label={t("Full name")}><input value={editing.fullName} onChange={(e) => setEditing({ ...editing, fullName: e.target.value })} className={inputClass} /></FormField>
                        <FormField label={t("Phone")}><input value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} className={inputClass} /></FormField>
                        <FormField label={t("Country")}><input value={editing.country} onChange={(e) => setEditing({ ...editing, country: e.target.value })} className={inputClass} /></FormField>
                        <div className="flex gap-2 sm:col-span-3">
                            <button type="submit" className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">{t("Save")}</button>
                            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-gray-200 dark:border-gray-700 px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-200">{t("Cancel")}</button>
                        </div>
                    </form>
                </Panel>
            )}

            <Panel title={t("Courses")}>
                {!enrollments.length ? <EmptyState Icon={CheckCircle2} title={t("No online courses")} /> : (
                    <ul className="divide-y divide-gray-100 dark:divide-gray-800 -my-2">
                        {enrollments.map((e) => (
                            <li key={e._id} className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center">
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-gray-900 dark:text-white">{e.course.title}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400"><span className="font-mono">{e.code}</span>{e.change?.note ? ` · ${e.change.note}` : ""}</p>
                                    <div className="mt-2 flex flex-wrap gap-1.5">{e.groups.map((g) => <Badge key={g} tone={GROUPS[g].tone}>{GROUPS[g].label}</Badge>)}{e.fee && e.fee.status !== "none" && FEE_STATUS[e.fee.status] && <Badge tone={FEE_STATUS[e.fee.status].tone}>{FEE_STATUS[e.fee.status].label} · ${e.fee.amount}</Badge>}</div>
                                </div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">
                                    <span className={`text-lg font-bold ${rateTone(e.attendance.rate)}`}>{e.attendance.rate === null ? "—" : `${e.attendance.rate}%`}</span>
                                    <span className="ml-2">{t("{{present}} present · {{late}} late · {{absent}} absent · {{excused}} excused", e.attendance)}</span>
                                </div>
                                {e.status === "approved" && (
                                    <div className="flex flex-wrap gap-2">
                                        <button type="button" onClick={() => complete(e)} className="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800">{t("Mark completed")}</button>
                                        {canManage && <button type="button" onClick={() => setMoving(moving === e._id ? null : e._id)} className="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800">{t("Move to another course")}</button>}
                                        {canManage && <button type="button" onClick={() => remove(e)} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40">{t("Remove from course")}</button>}
                                    </div>
                                )}
                                {moving === e._id && (
                                    <select aria-label={t("Move to course")} defaultValue="" onChange={(ev) => move(e, ev.target.value)} className={`${inputClass} lg:w-64`}>
                                        <option value="">{t("Choose a course…")}</option>
                                        {courses.filter((c) => c._id !== e.course._id).map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
                                    </select>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </Panel>

            <div className="grid gap-6 lg:grid-cols-2">
                <Panel title={t("Attendance history")}>
                    {!attendance.length ? <EmptyState Icon={CheckCircle2} title={t("No classes recorded yet")} /> : (
                        <ul className="max-h-96 divide-y divide-gray-100 overflow-y-auto dark:divide-gray-800 -my-2">
                            {attendance.map((a) => (
                                <li key={a._id} className="flex items-center gap-3 py-2.5 text-sm">
                                    <span className="w-24 flex-shrink-0 text-gray-500 dark:text-gray-400">{a.date}</span>
                                    <span className="min-w-0 flex-1 truncate text-gray-800 dark:text-gray-200">{a.course}{a.topic ? ` · ${a.topic}` : ""}{a.note ? ` — ${a.note}` : ""}</span>
                                    <Badge tone={ATTENDANCE_TONES[a.status]}>{t(a.status)}</Badge>
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>

                <div className="space-y-6">
                    <Panel title={t("Send a message")}>
                        <form onSubmit={send} className="space-y-3">
                            <input value={mail.subject} onChange={(e) => setMail({ ...mail, subject: e.target.value })} placeholder={t("Subject")} aria-label={t("Subject")} maxLength={120} className={inputClass} />
                            <textarea value={mail.message} onChange={(e) => setMail({ ...mail, message: e.target.value })} placeholder={t("Your message (sent by email)")} aria-label={t("Message")} rows={3} className={inputClass} />
                            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"><Send className="h-4 w-4" /> {t("Send email")}</button>
                        </form>
                    </Panel>
                    {canManage && (
                        <Panel title={t("Plan payments")}>
                            {!payments.length ? <p className="text-sm text-gray-500 dark:text-gray-400">{t("No plan payments.")}</p> : (
                                <dl>{payments.map((p) => <InfoRow key={p._id} label={`${p.plan} · ${dateLabel(p.at)}`} value={`$${p.amount} · ${p.status}`} />)}</dl>
                            )}
                        </Panel>
                    )}
                    <Panel title={t("Self-paced course progress")}>
                        {!progress.length ? <p className="text-sm text-gray-500 dark:text-gray-400">{t("No self-paced lessons started.")}</p> : (
                            <ul className="space-y-3">
                                {progress.map((p) => {
                                    const pct = p.total ? Math.round((p.completed / p.total) * 100) : 0;
                                    return (
                                        <li key={p.course}>
                                            <div className="flex justify-between text-sm"><span className="font-medium text-gray-800 dark:text-gray-200">{p.course}</span><span className="text-gray-500">{t("{{done}}/{{total}} lessons", { done: p.completed, total: p.total ?? "?" })}</span></div>
                                            <div className="mt-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800"><div className="h-2 rounded-full bg-blue-600" style={{ width: `${pct}%` }} /></div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </Panel>
                </div>
            </div>
            <p className="text-xs text-gray-400"><Mail className="mr-1 inline h-3.5 w-3.5" />{t("Messages and notices are sent by email. In-app notifications arrive in Part 4.")}</p>
        </Page>
    );
};

export default StudentProfile;
