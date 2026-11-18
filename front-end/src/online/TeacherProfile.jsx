import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft, Ban, BookOpen, CalendarCheck, CalendarDays, Clock, GraduationCap, Loader2, Mail, MessageSquareQuote, Pencil, PlaySquare,
    BadgeCheck, Send, ShieldCheck, Star, Trash2, UserMinus, Users, Wallet
} from "lucide-react";
import TeacherVideoAccess from "../components/TeacherVideoAccess.jsx";
import CoursePayPicker, { emptyPay, payTerm, usePayLine } from "./components/CoursePay.jsx";
import TeacherPaymentDialog from "./components/TeacherPaymentDialog.jsx";
import { confirmDialog } from "../components/ConfirmDialog.jsx";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, Panel, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, DAYS, FormField, dateLabel, inputClass, rateTone } from "./onlineKit.jsx";
import { Modal, Notice, PAYOUT_METHODS, PAY_STATUS, Ring, Stars, money, monthLabel, primaryButton, secondaryButton, modalActions } from "./teachingKit.jsx";
import { useT } from "../i18n/online.js";
const COURSE_COLORS = [
    "from-blue-500 to-indigo-600", "from-emerald-500 to-teal-600", "from-fuchsia-500 to-pink-600",
    "from-amber-500 to-orange-600", "from-sky-500 to-cyan-600", "from-violet-500 to-purple-600"
];

// Monday-style week grid (Sat → Fri) built from each assigned course's class days and time
const WeekSchedule = ({ courses }) => {
    const t = useT();
    const running = courses.filter((c) => c.schedule?.days?.length);
    if (!running.length) return <EmptyState Icon={CalendarDays} title={t("No class days set")} text={t("Class days come from the schedules of the assigned courses.")} />;
    return (
        <div className="-mx-1 overflow-x-auto px-1">
            <div className="grid min-w-[640px] grid-cols-7 gap-2">
                {DAYS.map((day) => {
                    const today = new Date().toLocaleDateString("en-US", { weekday: "short", timeZone: "Africa/Mogadishu" }) === day;
                    const classes = running.filter((c) => c.schedule.days.includes(day));
                    return (
                        <div key={day} className={`rounded-2xl p-2 ${today ? "bg-blue-50 ring-1 ring-blue-200 dark:bg-blue-950/40 dark:ring-blue-900" : "bg-gray-50 dark:bg-gray-800/50"}`}>
                            <p className={`mb-2 text-center text-xs font-bold uppercase tracking-wider ${today ? "text-blue-700 dark:text-blue-300" : "text-gray-500 dark:text-gray-400"}`}>{t(day)}{today && ` · ${t("today")}`}</p>
                            <div className="space-y-1.5">
                                {classes.map((c) => (
                                    <div key={c._id} className={`rounded-xl bg-gradient-to-br p-2 text-white shadow-sm ${COURSE_COLORS[courses.indexOf(c) % COURSE_COLORS.length]}`}>
                                        <p className="line-clamp-2 text-[11px] font-semibold leading-tight">{c.title}</p>
                                        {c.schedule.time && <p className="mt-1 text-[10px] opacity-90">{c.schedule.time}</p>}
                                    </div>
                                ))}
                                {!classes.length && <p className="py-3 text-center text-[11px] text-gray-400">—</p>}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

// The teacher's assigned courses and how each pays: { [courseId]: { type, amount } } (no choice yet = monthly salary)
const termsOf = (data) => Object.fromEntries(data.performance.courses.map((c) => {
    const term = (data.teacher.teacher?.coursePay || []).find((x) => String(x.course) === String(c._id));
    return [c._id, term && term.type !== "salary" ? { type: term.type, amount: String(term.amount ?? "") } : { ...emptyPay }];
}));
// For comparing: ids in order, amounts as numbers
const normal = (terms) => Object.keys(terms).sort().map((k) => [k, terms[k].type, terms[k].type === "salary" ? 0 : Number(terms[k].amount || 0)]);

// Online → Teachers → a teacher (admins)
const TeacherProfile = () => {
    const t = useT();
    const { id } = useParams();
    const { OnlineRequest } = useApi();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [round, setRound] = useState(0);
    const [message, setMessage] = useState(null);
    const [editing, setEditing] = useState(null);
    const [mail, setMail] = useState(null);
    const [assigned, setAssigned] = useState(null);   // { [courseId]: { type, amount } } while editing assignments
    const payLine = usePayLine();
    const navigate = useNavigate();
    const [paying, setPaying] = useState(null);       // { month, expected, breakdown, payment, status } while the payment dialog is open
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/teachers/${id}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) {
                setData(res.data);
                setAssigned(termsOf(res.data));
            } else setError(res.message);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, round]);

    if (error) return <Page><p className="text-gray-600 dark:text-gray-400">{error} <Link to="/online/teachers" className="text-blue-600 underline">{t("Back to teachers")}</Link></p></Page>;
    if (!data) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    const { teacher, performance: p, feedback, payments, allCourses } = data;
    const act = async (promise, after) => {
        setBusy(true);
        const res = await promise;
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) {
            after?.();
            setRound((n) => n + 1);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const setStatus = (status) => {
        const note = window.prompt(status === "suspended" ? `Suspend ${teacher.fullName}? They will be signed out. Reason (emailed to the teacher, optional):` : `Reactivate ${teacher.fullName}? Note (optional):`);
        if (note === null) return;
        act(OnlineRequest(`/teachers/${id}/status`, { method: "PATCH", body: { status, note } }));
    };
    const remove = () => {
        const note = window.prompt(`Remove ${teacher.fullName} from every online course? Their account stays, and their salary is set to $0. Reason (optional):`);
        if (note === null) return;
        act(OnlineRequest(`/teachers/${id}/remove`, { body: { note } }));
    };
    const changed = assigned && JSON.stringify(normal(assigned)) !== JSON.stringify(normal(termsOf(data)));
    const saveAssignments = () => act(OnlineRequest(`/teachers/${id}/courses`, { method: "PUT", body: { courses: Object.entries(assigned).map(([course, pay]) => payTerm(course, pay)) } }));
    const pay = data.pay;
    const thisMonth = payments.find((x) => x.month === data.month);
    const payThisMonth = () => setPaying({ month: data.month, expected: pay?.total || 0, breakdown: pay, payment: thisMonth, status: "paid" });
    const editPayment = (x) => setPaying(x.month === data.month
        ? { month: x.month, expected: pay?.total || 0, breakdown: pay, payment: x, status: x.status }
        : { month: x.month, expected: x.breakdown?.total ?? x.amount, breakdown: x.breakdown, payment: x, status: x.status });
    const deleteTeacher = async () => {
        if (!await confirmDialog({
            title: t("Delete {{name}}?", { name: teacher.fullName }),
            message: t("The account is deleted: they leave every course and can no longer sign in. Paid salaries stay in the books; unpaid salary records are removed. This cannot be undone."),
            confirmLabel: t("Delete teacher"), tone: "danger"
        })) return;
        setBusy(true);
        const res = await OnlineRequest(`/teachers/${id}`, { method: "DELETE" });
        setBusy(false);
        if (res.success) navigate("/online/teachers");
        else setMessage({ ok: false, text: res.message });
    };
    const paidTotal = payments.filter((x) => x.status === "paid").reduce((n, x) => n + x.amount, 0);

    const STATS = [
        { Icon: Users, label: t("Students"), value: p.students, hint: t("Enrolled in their courses") },
        { Icon: CalendarCheck, label: t("Attendance"), value: p.attendance == null ? "—" : `${p.attendance}%`, hint: (p.sessions === 1 ? t("1 class marked") : t("{{n}} classes marked", { n: p.sessions })), ring: p.attendance, tone: rateTone(p.attendance) },
        { Icon: GraduationCap, label: t("Completion"), value: p.completion == null ? "—" : `${p.completion}%`, hint: t("Completed vs dropped"), ring: p.completion },
        { Icon: Star, label: t("Student rating"), value: p.rating ? p.rating.average.toFixed(1) : "—", hint: p.rating ? (p.rating.count === 1 ? t("1 review") : t("{{n}} reviews", { n: p.rating.count })) : t("No reviews yet"), ring: p.rating ? p.rating.average * 20 : null },
        { Icon: PlaySquare, label: t("Lessons published"), value: p.lessons, hint: t("Visible to students") }
    ];

    return (
        <Page>
            <Link to="/online/teachers" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {t("Teachers")}</Link>

            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 text-white sm:p-8">
                <div aria-hidden className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
                <div aria-hidden className="absolute -bottom-28 left-10 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />
                <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center">
                    <Avatar user={teacher} size="xl" className="ring-4 ring-white/10" />
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="truncate text-2xl font-extrabold sm:text-3xl">{teacher.fullName}</h1>
                            <Badge tone={teacher.status === "active" ? "bg-emerald-400/20 text-emerald-200" : "bg-red-400/20 text-red-200"}>{teacher.status === "active" ? t("Active") : t("Suspended")}</Badge>
                        </div>
                        <p className="mt-1 text-blue-100/90">{teacher.teacher?.specialization || t("Teacher")}</p>
                        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-blue-200/70">
                            <span>{teacher.email}</span>
                            {teacher.phone && <span>{teacher.phone}</span>}
                            {teacher.teacher?.employeeId && <span className="font-mono">{teacher.teacher.employeeId}</span>}
                            <span>{t("Since {{date}}", { date: dateLabel(teacher.createdAt) })}</span>
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setEditing({ fullName: teacher.fullName, phone: teacher.phone || "", specialization: teacher.teacher?.specialization || "", bio: teacher.teacher?.bio || "", salary: teacher.teacher?.salary ?? 0, payout: { method: teacher.teacher?.payout?.method || "", number: teacher.teacher?.payout?.number || "" } })}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold backdrop-blur hover:bg-white/20"><Pencil className="h-4 w-4" /> {t("Edit")}</button>
                        <button type="button" onClick={() => setMail({ subject: "", message: "" })} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold backdrop-blur hover:bg-white/20"><Mail className="h-4 w-4" /> {t("Message")}</button>
                        {teacher.status === "suspended"
                            ? <button type="button" onClick={() => setStatus("active")} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-sm font-semibold hover:bg-emerald-600"><ShieldCheck className="h-4 w-4" /> {t("Reactivate")}</button>
                            : <button type="button" onClick={() => setStatus("suspended")} className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/90 px-3 py-2 text-sm font-semibold hover:bg-red-600"><Ban className="h-4 w-4" /> {t("Suspend")}</button>}
                        <button type="button" disabled={busy} onClick={deleteTeacher} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold backdrop-blur hover:bg-red-600"><Trash2 className="h-4 w-4" /> {t("Delete teacher")}</button>
                        {p.courses.length > 0 && <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold backdrop-blur hover:bg-red-500/80"><UserMinus className="h-4 w-4" /> {t("Remove from program")}</button>}
                    </div>
                </div>
                {teacher.teacher?.bio && <p className="relative mt-5 max-w-3xl text-sm leading-relaxed text-blue-100/80">{teacher.teacher.bio}</p>}
            </section>

            <Notice message={message} />

            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
                {STATS.map((s) => (
                    <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-gray-200/80 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                        {s.ring !== undefined ? (
                            <Ring value={s.ring} size={52} tone={s.ring == null ? "text-gray-300" : s.ring >= 80 ? "text-emerald-500" : s.ring >= 60 ? "text-amber-500" : "text-red-500"}><s.Icon className="h-4 w-4 text-gray-500" /></Ring>
                        ) : (
                            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"><s.Icon className="h-5 w-5" /></span>
                        )}
                        <span className="min-w-0">
                            <span className={`block text-2xl font-extrabold ${s.tone || "text-gray-900 dark:text-white"}`}>{s.value}</span>
                            <span className="block text-sm text-gray-600 dark:text-gray-300">{s.label}</span>
                            <span className="block truncate text-xs text-gray-400">{s.hint}</span>
                        </span>
                    </div>
                ))}
            </div>

            <TeacherVideoAccess key={teacher._id} teacher={teacher} className="bg-white dark:bg-gray-900 sm:max-w-xl" />

            <Panel title={t("Weekly schedule")} action={<span className="inline-flex items-center gap-1 text-xs text-gray-500"><Clock className="h-3.5 w-3.5" /> {t("Somalia time")}</span>}>
                <WeekSchedule courses={p.courses} />
            </Panel>

            <div className="grid gap-6 lg:grid-cols-5">
                <Panel title={t("Assigned courses")} className="lg:col-span-3"
                    action={changed && <button type="button" disabled={busy} onClick={saveAssignments} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{t("Save assignments")}</button>}>
                    {!allCourses.length ? <EmptyState Icon={BookOpen} title={t("No online courses yet")} action={<Link to="/online/manage/new" className={secondaryButton}>{t("Create a course")}</Link>} /> : (
                        <ul className="grid items-start gap-2 sm:grid-cols-2">
                            {allCourses.map((c) => {
                                const on = Boolean(assigned?.[c._id]);
                                return (
                                    <li key={c._id} className={`rounded-2xl border transition ${on ? "border-blue-400 bg-blue-50/70 shadow-sm shadow-blue-500/10 dark:border-blue-800 dark:bg-blue-950/30" : "border-gray-200 hover:border-gray-300 dark:border-gray-800 dark:hover:border-gray-700"}`}>
                                        <label className="flex cursor-pointer items-center gap-3 p-3">
                                            <input type="checkbox" checked={on} disabled={teacher.status !== "active" && !on} className="h-4 w-4 rounded accent-blue-600"
                                                onChange={(e) => setAssigned(e.target.checked ? { ...assigned, [c._id]: { ...emptyPay } } : Object.fromEntries(Object.entries(assigned).filter(([x]) => x !== c._id)))} />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{c.title}</span>
                                                <span className="block text-xs text-gray-500 dark:text-gray-400">{c.published ? t("Published · {{availability}}", { availability: t(c.availability) }) : t("Draft")}{c.price > 0 && ` · ${money(c.price)} ${t("/ month")}`}</span>
                                            </span>
                                        </label>
                                        {on && (
                                            <div className="border-t border-blue-200/70 px-3 pb-3 pt-2.5 dark:border-blue-900/60">
                                                <CoursePayPicker value={assigned[c._id]} onChange={(v) => setAssigned({ ...assigned, [c._id]: v })} salary={teacher.teacher?.salary || 0} price={c.price} />
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    {teacher.status !== "active" && <p className="mt-3 text-xs text-gray-500">{t("Reactivate this teacher to assign new courses.")}</p>}
                    {changed && <p className="mt-3 text-xs font-medium text-amber-700 dark:text-amber-400">{t("You have unsaved changes. Save assignments to apply them.")}</p>}
                </Panel>

                <Panel title={t("Pay")} className="lg:col-span-2" action={<Link to="/online/payments" className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("All salaries")}</Link>}>
                    <div className="flex items-end justify-between gap-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 p-4 dark:from-emerald-950/40 dark:to-teal-950/30">
                        <span>
                            <span className="block text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-300">{t("Monthly salary")}</span>
                            <span className="block text-3xl font-extrabold text-gray-900 dark:text-white">{money(teacher.teacher?.salary)}</span>
                        </span>
                        <span className="text-right text-xs text-gray-600 dark:text-gray-300">
                            {teacher.teacher?.payout?.method ? <>{PAYOUT_METHODS[teacher.teacher.payout.method]}<br /><span className="font-mono">{teacher.teacher.payout.number}</span></> : t("Payout method not set")}
                        </span>
                    </div>
                    {pay && (
                        <div className="mt-3 rounded-2xl border border-gray-100 p-3 text-sm dark:border-gray-800">
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">{t("Earned in {{month}}", { month: monthLabel(data.month) })}</p>
                            <ul className="space-y-1.5">
                                <li className="flex justify-between gap-3"><span className="text-gray-600 dark:text-gray-300">{t("Monthly salary")}</span><span className="font-semibold text-gray-900 dark:text-white">{money(pay.salary)}</span></li>
                                {pay.courses.map((line) => (
                                    <li key={line.course} className="flex justify-between gap-3">
                                        <span className="min-w-0">
                                            <span className="block truncate text-gray-600 dark:text-gray-300">{line.title}</span>
                                            <span className="block text-xs text-gray-400">{payLine(line)}</span>
                                        </span>
                                        <span className="font-semibold text-gray-900 dark:text-white">{line.type === "salary" ? "—" : money(line.earned)}</span>
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-2 flex justify-between border-t border-gray-100 pt-2 font-bold text-gray-900 dark:border-gray-800 dark:text-white"><span>{t("Total")}</span><span>{money(pay.total)}</span></p>
                            {pay.courses.some((l) => l.type === "share") && <p className="mt-1 text-xs text-gray-400">{t("Percentage pay grows as course fees come in during the month.")}</p>}
                        </div>
                    )}
                    {thisMonth?.status === "paid" ? (
                        <p className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"><BadgeCheck className="h-4 w-4" /> {t("{{month}} is paid: {{amount}}", { month: monthLabel(data.month), amount: money(thisMonth.amount) })}</p>
                    ) : (
                        <button type="button" onClick={payThisMonth} disabled={!(pay?.total > 0) && !thisMonth}
                            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:opacity-50">
                            <BadgeCheck className="h-5 w-5" /> {t("Pay {{month}}: {{amount}}", { month: monthLabel(data.month, "short"), amount: money(thisMonth?.amount ?? pay?.total) })}
                        </button>
                    )}
                    <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{t("Paid in total:")} <strong className="text-gray-800 dark:text-gray-200">{money(paidTotal)}</strong></p>
                    {!payments.length ? <p className="mt-4 text-sm text-gray-500">{t("No salary records yet.")}</p> : (
                        <ul className="mt-3 max-h-72 divide-y divide-gray-100 overflow-y-auto dark:divide-gray-800">
                            {payments.map((x) => (
                                <li key={x._id} className="flex items-center gap-3 py-2.5 text-sm">
                                    <Wallet className="h-4 w-4 flex-shrink-0 text-gray-400" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block font-medium text-gray-900 dark:text-white">{monthLabel(x.month)}</span>
                                        <span className="block truncate text-xs text-gray-500">{x.status === "paid" ? `${PAYOUT_METHODS[x.method] || ""}${x.reference ? ` · ${x.reference}` : ""} · ${dateLabel(x.paidAt)}` : x.note || t("Not paid yet")}</span>
                                    </span>
                                    <span className="text-right">
                                        <span className="block font-bold text-gray-900 dark:text-white">{money(x.amount)}</span>
                                        <Badge tone={PAY_STATUS[x.status].tone}>{PAY_STATUS[x.status].label}</Badge>
                                    </span>
                                    <button type="button" onClick={() => editPayment(x)} aria-label={t("Edit payment")} title={t("Edit or delete")} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"><Pencil className="h-4 w-4" /></button>
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>
            </div>

            <Panel title={t("What students say")}>
                {!feedback.length ? <EmptyState Icon={MessageSquareQuote} title={t("No reviews yet")} text={t("Students can rate a course from their classroom.")} /> : (
                    <ul className="grid gap-4 md:grid-cols-2">
                        {feedback.map((f) => (
                            <li key={f._id} className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                                <div className="flex items-center gap-3">
                                    <Avatar user={f.student} size="sm" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{f.student?.fullName}</span>
                                        <span className="block truncate text-xs text-gray-500">{f.course} · {dateLabel(f.at)}</span>
                                    </span>
                                    <Stars value={f.rating} />
                                </div>
                                {f.comment && <p className="mt-3 text-sm leading-relaxed text-gray-700 dark:text-gray-300">“{f.comment}”</p>}
                            </li>
                        ))}
                    </ul>
                )}
            </Panel>

            {editing && (
                <Modal title={t("Edit teacher")} Icon={Pencil} onClose={() => setEditing(null)}>
                    <form onSubmit={(e) => { e.preventDefault(); act(OnlineRequest(`/teachers/${id}`, { method: "PATCH", body: { ...editing, salary: Number(editing.salary || 0) } }), () => setEditing(null)); }} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <FormField label={t("Full name")}><input required value={editing.fullName} onChange={(e) => setEditing({ ...editing, fullName: e.target.value })} className={inputClass} /></FormField>
                            <FormField label={t("Phone")}><input value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} className={inputClass} /></FormField>
                        </div>
                        <FormField label={t("Subject / specialization")}><input value={editing.specialization} onChange={(e) => setEditing({ ...editing, specialization: e.target.value })} className={inputClass} /></FormField>
                        <FormField label={t("Short biography")}><textarea rows={3} value={editing.bio} onChange={(e) => setEditing({ ...editing, bio: e.target.value })} className={inputClass} /></FormField>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <FormField label={t("Monthly salary (USD)")}><input type="number" min="0" value={editing.salary} onChange={(e) => setEditing({ ...editing, salary: e.target.value })} className={inputClass} /></FormField>
                            <FormField label={t("Paid by")}>
                                <select value={editing.payout.method} onChange={(e) => setEditing({ ...editing, payout: { ...editing.payout, method: e.target.value } })} className={inputClass}>
                                    <option value="">{t("Not set")}</option>
                                    {Object.entries(PAYOUT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                                </select>
                            </FormField>
                            <FormField label={t("Number / account")}><input value={editing.payout.number} onChange={(e) => setEditing({ ...editing, payout: { ...editing.payout, number: e.target.value } })} placeholder="61…" className={inputClass} /></FormField>
                        </div>
                        <div className={modalActions}>
                            <button type="button" onClick={() => setEditing(null)} className={secondaryButton}>{t("Cancel")}</button>
                            <button type="submit" disabled={busy} className={primaryButton}>{t("Save")}</button>
                        </div>
                    </form>
                </Modal>
            )}

            {paying && (
                <TeacherPaymentDialog teacher={teacher} {...paying} onClose={() => setPaying(null)}
                    onDone={(text) => { setMessage({ ok: true, text }); setRound((n) => n + 1); }} />
            )}

            {mail && (
                <Modal title={t("Message {{fullName}}", { fullName: teacher.fullName })} Icon={Mail} onClose={() => setMail(null)}>
                    <form onSubmit={(e) => { e.preventDefault(); act(OnlineRequest(`/teachers/${id}/message`, { body: mail }), () => setMail(null)); }} className="space-y-3">
                        <input required value={mail.subject} onChange={(e) => setMail({ ...mail, subject: e.target.value })} placeholder={t("Subject")} aria-label={t("Subject")} maxLength={120} className={inputClass} />
                        <textarea required value={mail.message} onChange={(e) => setMail({ ...mail, message: e.target.value })} placeholder={t("Your message (sent by email)")} aria-label={t("Message")} rows={5} className={inputClass} />
                        <div className={modalActions}>
                            <button type="button" onClick={() => setMail(null)} className={secondaryButton}>{t("Cancel")}</button>
                            <button type="submit" disabled={busy} className={primaryButton}><Send className="h-4 w-4" /> {t("Send email")}</button>
                        </div>
                    </form>
                </Modal>
            )}
        </Page>
    );
};

export default TeacherProfile;
