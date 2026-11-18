import { useEffect, useState } from "react";
import { Award, BookOpen, Crown, Loader2, Mail, MapPin, Phone, Search, ShoppingBag, UserPlus, Users, GraduationCap } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, FormField, inputClass } from "../online/onlineKit.jsx";
import { Modal, Notice, PageHeading, primaryButton, secondaryButton, modalActions } from "../online/teachingKit.jsx";
import { useT, verbatim, formatDate } from "../i18n/online.js";

const EMPTY = { fullName: "", email: "", phone: "", gender: "", country: "", city: "", interest: "" };
const date = (d) => (d ? formatDate(d, { day: true, month: "short", year: true }) : "—");

const Bar = ({ value }) => (
    <span className="flex items-center gap-2">
        <span className="h-2 w-24 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><span className="block h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500" style={{ width: `${value}%` }} /></span>
        <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">{value}%</span>
    </span>
);

// One learner's self-paced studies: details, progress per course, plans, bought courses and certificates
const Profile = ({ id, onClose }) => {
    const t = useT();
    const { OfflineRequest } = useApi();
    const [data, setData] = useState(null);
    useEffect(() => {
        OfflineRequest(`/students/${id}`, { method: "GET" }).then((res) => setData(res.success ? res.data : { error: res.message }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);
    return (
        <Modal title={data?.student?.fullName || t("Student")} Icon={GraduationCap} onClose={onClose} wide>
            {!data ? <div className="flex justify-center py-6 sm:py-10"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>
                : data.error ? <p role="alert" className="text-sm text-red-600">{t(data.error)}</p> : (
                    <div className="space-y-5">
                        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                            {[
                                [t("Email"), data.student.email], [t("Phone"), data.student.phone], [t("Gender"), data.student.gender],
                                [t("Country"), data.student.country], [t("City"), data.student.city], [t("Student ID"), data.student.student?.studentId],
                                [t("Starting course"), data.student.student?.interest], [t("Member since"), date(data.student.createdAt)]
                            ].map(([label, value]) => (
                                <div key={label} className="flex justify-between gap-3 border-b border-gray-100 py-1.5 dark:border-gray-800">
                                    <dt className="text-gray-500 dark:text-gray-400">{label}</dt><dd className="text-right font-medium text-gray-900 dark:text-gray-100">{value || "—"}</dd>
                                </div>
                            ))}
                        </dl>
                        <section>
                            <h3 className="mb-2 font-bold text-gray-900 dark:text-white">{t("Progress")}</h3>
                            {data.progress.length ? (
                                <ul className="space-y-2">{data.progress.map((p) => (
                                    <li key={p.course} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                                        <span className="font-medium text-gray-800 dark:text-gray-200">{verbatim(p.name)} <span className="text-xs text-gray-500">{p.completed}/{p.total}</span></span><Bar value={p.percent} />
                                    </li>))}</ul>
                            ) : <p className="text-sm text-gray-500 dark:text-gray-400">{t("No course started yet.")}</p>}
                        </section>
                        <section>
                            <h3 className="mb-2 font-bold text-gray-900 dark:text-white">{t("Plans and bought courses")}</h3>
                            {data.plans.length + data.purchases.length ? (
                                <ul className="space-y-1.5 text-sm text-gray-700 dark:text-gray-300">
                                    {data.plans.map((p) => <li key={p._id}><Crown className="mr-1.5 inline h-3.5 w-3.5" /> {p.name} · {t(p.status)} · {date(p.startsAt)} → {date(p.expiresAt)}</li>)}
                                    {data.purchases.map((p) => <li key={p._id}><ShoppingBag className="mr-1.5 inline h-3.5 w-3.5" /> {verbatim(p.name)} · ${p.price} · {t(p.status)}</li>)}
                                </ul>
                            ) : <p className="text-sm text-gray-500 dark:text-gray-400">{t("No plan or purchase yet.")}</p>}
                        </section>
                        {data.certificates.length > 0 && (
                            <section>
                                <h3 className="mb-2 font-bold text-gray-900 dark:text-white">{t("Certificates")}</h3>
                                <ul className="space-y-1 text-sm text-gray-700 dark:text-gray-300">{data.certificates.map((c) => <li key={c._id}><Award className="mr-1.5 inline h-3.5 w-3.5" /> {verbatim(c.name)} · {date(c.issuedAt)} · <span className="font-mono text-xs">{c.code}</span></li>)}</ul>
                            </section>
                        )}
                    </div>
                )}
        </Modal>
    );
};

// Offline → Students: the learners of the self-paced courses (admins can add one). Online students are under Online → Students.
const OfflineStudents = () => {
    const t = useT();
    const { user, OfflineRequest } = useApi();
    const admin = user?.role === "admin";
    const [result, setResult] = useState(null);
    const [q, setQ] = useState("");
    const [status, setStatus] = useState("");
    const [adding, setAdding] = useState(null);
    const [open, setOpen] = useState(null);
    const [message, setMessage] = useState(null);
    const [busy, setBusy] = useState(false);
    const query = new URLSearchParams(Object.entries({ q, status }).filter(([, v]) => v)).toString();

    const load = () => OfflineRequest(`/students${query ? `?${query}` : ""}`, { method: "GET" }).then(setResult);
    useEffect(() => {
        const timer = setTimeout(load, q ? 300 : 0);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query]);

    const create = async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await OfflineRequest("/students", { body: adding });
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) {
            setAdding(null);
            load();
        }
    };
    const set = (field) => (e) => setAdding((f) => ({ ...f, [field]: e.target.value }));
    const list = result?.data || [];

    return (
        <Page>
            <PageHeading eyebrow={t("Self-paced courses")} title={t("Offline students")} text={t("Learners of the self-paced courses: their details, progress, plans and certificates.")}>
                {admin && <button type="button" onClick={() => setAdding(EMPTY)} className={primaryButton}><UserPlus className="h-4 w-4" /> {t("Add offline student")}</button>}
            </PageHeading>
            <Notice message={message} />

            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <label className="relative">
                    <span className="sr-only">{t("Search students")}</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Name, email, phone or STU-…")} className={`${inputClass} pl-9`} />
                </label>
                <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900" role="group" aria-label={t("Status")}>
                    {[["", "All"], ["active", "Active"], ["suspended", "Suspended"]].map(([key, label]) => (
                        <button key={key || "all"} type="button" onClick={() => setStatus(key)} aria-pressed={status === key}
                            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${status === key ? "bg-blue-600 text-white shadow" : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}>{t(label)}</button>
                    ))}
                </div>
            </div>

            {!result ? (
                <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : !list.length ? (
                <div className="rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={Users} title={t("No students found")} text={query ? t("Try another search.") : t("Learners appear here once they start a self-paced course.")} />
                </div>
            ) : (
                <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {list.map((s) => (
                        <li key={s._id}>
                            <button type="button" onClick={() => setOpen(s._id)} className="flex h-full w-full flex-col rounded-2xl border border-gray-200/80 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-blue-800">
                                <span className="flex items-start gap-3">
                                    <Avatar user={s} size="md" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-bold text-gray-900 dark:text-white">{s.fullName}</span>
                                        <span className="block truncate font-mono text-[11px] text-gray-400">{s.student?.studentId || ""}</span>
                                    </span>
                                    {s.status === "suspended" && <Badge tone="bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300">{t("Suspended")}</Badge>}
                                </span>
                                <span className="mt-3 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                                    <span className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{s.email}</span></span>
                                    {s.phone && <span className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0" /> {s.phone}</span>}
                                    {(s.city || s.country) && <span className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 shrink-0" /> {[s.city, s.country].filter(Boolean).join(", ")}</span>}
                                </span>
                                <span className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                                    <span className="rounded-xl bg-gray-50 py-2 dark:bg-gray-800/60"><BookOpen className="mx-auto h-3.5 w-3.5 text-gray-400" /><b className="block text-sm text-gray-900 dark:text-white">{s.courses.started}</b>{t("Started")}</span>
                                    <span className="rounded-xl bg-gray-50 py-2 dark:bg-gray-800/60"><Award className="mx-auto h-3.5 w-3.5 text-gray-400" /><b className="block text-sm text-gray-900 dark:text-white">{s.certificates}</b>{t("Certificates")}</span>
                                    <span className="rounded-xl bg-gray-50 py-2 dark:bg-gray-800/60"><ShoppingBag className="mx-auto h-3.5 w-3.5 text-gray-400" /><b className="block text-sm text-gray-900 dark:text-white">{s.purchases}</b>{t("Bought")}</span>
                                </span>
                                <span className="mt-3 flex-1 text-xs text-gray-500 dark:text-gray-400">
                                    {s.plan ? t("Plan: {{name}} until {{date}}", { name: s.plan.name, date: date(s.plan.expiresAt) }) : t("No active plan")}
                                    {s.lastActive && ` · ${t("Last studied {{date}}", { date: date(s.lastActive) })}`}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {open && <Profile id={open} onClose={() => setOpen(null)} />}

            {adding && (
                <Modal title={t("Add an offline student")} Icon={UserPlus} onClose={() => setAdding(null)}>
                    <form onSubmit={create} className="space-y-4">
                        <p className="text-sm text-gray-500 dark:text-gray-400">{t("An account is created and a temporary password is emailed to the student. They can then study the self-paced courses.")}</p>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <FormField label={t("Full name")}><input required value={adding.fullName} onChange={set("fullName")} className={inputClass} autoFocus /></FormField>
                            <FormField label={t("Email")}><input required type="email" value={adding.email} onChange={set("email")} className={inputClass} /></FormField>
                            <FormField label={t("Phone (optional)")}><input value={adding.phone} onChange={set("phone")} placeholder="+252 61…" className={inputClass} /></FormField>
                            <FormField label={t("Gender")}>
                                <select value={adding.gender} onChange={set("gender")} className={inputClass}>
                                    <option value="">{t("Not set")}</option><option value="Male">{t("Male")}</option><option value="Female">{t("Female")}</option>
                                </select>
                            </FormField>
                            <FormField label={t("Country")}><input value={adding.country} onChange={set("country")} className={inputClass} /></FormField>
                            <FormField label={t("City")}><input value={adding.city} onChange={set("city")} className={inputClass} /></FormField>
                        </div>
                        <FormField label={t("Starting course (optional)")}>
                            <select value={adding.interest} onChange={set("interest")} className={inputClass}>
                                <option value="">{t("Not chosen")}</option>
                                {(result?.courses || []).map((c) => <option key={c.id} value={c.id}>{verbatim(c.name)}</option>)}
                            </select>
                        </FormField>
                        <div className={modalActions}>
                            <button type="button" onClick={() => setAdding(null)} className={secondaryButton}>{t("Cancel")}</button>
                            <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {t("Create account")}</button>
                        </div>
                    </form>
                </Modal>
            )}
        </Page>
    );
};

export default OfflineStudents;
