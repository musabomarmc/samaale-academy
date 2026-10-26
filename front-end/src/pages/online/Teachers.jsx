import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, CalendarCheck, GraduationCap, Loader2, Presentation, Search, Star, UserPlus, Users, Wallet } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import Avatar from "../../components/Avatar.jsx";
import { Page, EmptyState } from "../../components/DashboardKit.jsx";
import { Badge, FormField, inputClass, rateTone } from "./onlineKit.jsx";
import { Modal, Notice, PAY_STATUS, PageHeading, money, monthLabel, primaryButton, secondaryButton } from "./teachingKit.jsx";
import { useT } from "../../i18n/online.js";

const Metric = ({ Icon, label, value, tone = "text-gray-900 dark:text-white" }) => (
    <span className="flex flex-col items-center rounded-xl bg-gray-50 px-2 py-2.5 text-center dark:bg-gray-800/60">
        <Icon className="h-3.5 w-3.5 text-gray-400" />
        <span className={`mt-1 text-sm font-bold ${tone}`}>{value}</span>
        <span className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</span>
    </span>
);

const EMPTY_FORM = { fullName: "", email: "", phone: "", specialization: "", salary: "", courses: [] };

// Online → Teachers (admins): every online teacher with their courses, performance and this month's salary
const Teachers = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const navigate = useNavigate();
    const [result, setResult] = useState(null);
    const [q, setQ] = useState("");
    const [status, setStatus] = useState("");
    const [adding, setAdding] = useState(null);
    const [courses, setCourses] = useState([]);
    const [message, setMessage] = useState(null);
    const [busy, setBusy] = useState(false);
    const query = new URLSearchParams(Object.entries({ q, status }).filter(([, v]) => v)).toString();

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(() => OnlineRequest(`/teachers${query ? `?${query}` : ""}`, { method: "GET" }).then((res) => !cancelled && setResult(res)), q ? 300 : 0);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query]);

    const openAdd = async () => {
        setAdding(EMPTY_FORM);
        if (!courses.length) {
            const res = await OnlineRequest("/manage/courses", { method: "GET" });
            setCourses(res.data || []);
        }
    };

    const create = async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await OnlineRequest("/teachers", { body: { ...adding, salary: Number(adding.salary || 0) } });
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) {
            setAdding(null);
            navigate(`/online/teachers/${res.data._id}`);
        }
    };

    const list = result?.data || [];
    const active = list.filter((item) => item.status === "active");
    const totals = {
        teachers: active.length,
        courses: new Set(list.flatMap((item) => item.performance?.courses.map((c) => c._id) || [])).size,
        payroll: active.reduce((n, teacher) => n + (teacher.teacher?.salary || 0), 0),
        rated: list.filter((item) => item.performance?.rating)
    };
    const avgRating = totals.rated.length ? totals.rated.reduce((n, item) => n + item.performance.rating.average, 0) / totals.rated.length : null;

    return (
        <Page>
            <PageHeading title={t("Online teachers")} text={t("Teachers of the live online courses, the courses they teach, how their classes are going and their monthly salary.")}>
                <Link to="/online/accountability" className={secondaryButton}><CalendarCheck className="h-4 w-4" /> {t("Accountability")}</Link>
                <Link to="/online/payments" className={secondaryButton}><Wallet className="h-4 w-4" /> {t("Salaries")}</Link>
                <button type="button" onClick={openAdd} className={primaryButton}><UserPlus className="h-4 w-4" /> {t("Add teacher")}</button>
            </PageHeading>

            <Notice message={message} />

            {result?.pendingApplicants > 0 && (
                <Link to="/admin/approvals" className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                    <Presentation className="h-5 w-5" /> {result.pendingApplicants === 1 ? t("1 instructor application is waiting for approval.") : t("{{n}} instructor applications are waiting for approval.", { n: result.pendingApplicants })} <span className="ml-auto font-semibold underline">{t("Review")}</span>
                </Link>
            )}

            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 text-white">
                <div aria-hidden className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
                <div aria-hidden className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-blue-500/20 blur-3xl" />
                <dl className="relative grid grid-cols-2 gap-6 lg:grid-cols-4">
                    {[
                        ["Active teachers", totals.teachers],
                        ["Courses covered", totals.courses],
                        ["Monthly payroll", money(totals.payroll)],
                        ["Average rating", avgRating ? `${avgRating.toFixed(1)} / 5` : "—"]
                    ].map(([label, value]) => (
                        <div key={label}>
                            <dt className="text-xs uppercase tracking-widest text-blue-200/70">{t(label)}</dt>
                            <dd className="mt-1 text-3xl font-extrabold">{result ? value : "–"}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <label className="relative">
                    <span className="sr-only">{t("Search teachers")}</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Name, email, subject or EMP-…")} className={`${inputClass} pl-9`} />
                </label>
                <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900" role="group" aria-label={t("Status")}>
                    {[["", "All"], ["active", "Active"], ["suspended", "Suspended"]].map(([key, label]) => (
                        <button key={key || "all"} type="button" onClick={() => setStatus(key)} aria-pressed={status === key}
                            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${status === key ? "bg-blue-600 text-white shadow" : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}>{t(label)}</button>
                    ))}
                </div>
            </div>

            {!result ? (
                <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : !list.length ? (
                <div className="rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={Presentation} title={t("No teachers found")} text={query ? t("Try another search.") : t("Add a teacher or approve an instructor application.")}
                        action={<button type="button" onClick={openAdd} className={primaryButton}><UserPlus className="h-4 w-4" /> {t("Add teacher")}</button>} />
                </div>
            ) : (
                <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {list.map((item, index) => {
                        const p = item.performance || {};
                        const pay = PAY_STATUS[item.payment?.status || "unpaid"];
                        return (
                            <li key={item._id} className="animate-fade-in" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
                                <Link to={`/online/teachers/${item._id}`} className="group flex h-full flex-col rounded-3xl border border-gray-200/80 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-900/5 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-blue-800">
                                    <div className="flex items-start gap-3">
                                        <span className="relative">
                                            <Avatar user={item} size="lg" className="ring-4 ring-blue-50 dark:ring-blue-950/60" />
                                            <span className={`absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-white dark:ring-gray-900 ${item.status === "active" ? "bg-emerald-500" : "bg-red-500"}`} title={item.status} />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-lg font-bold text-gray-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-300">{item.fullName}</span>
                                            <span className="block truncate text-sm text-gray-500 dark:text-gray-400">{item.teacher?.specialization || t("Teacher")}</span>
                                            <span className="mt-1 block font-mono text-[11px] text-gray-400">{item.teacher?.employeeId || item.email}</span>
                                        </span>
                                        {item.status === "suspended" && <Badge tone="bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300">{t("Suspended")}</Badge>}
                                    </div>

                                    <div className="mt-4 flex min-h-[28px] flex-wrap gap-1.5">
                                        {p.courses?.length ? p.courses.slice(0, 3).map((c) => (
                                            <span key={c._id} className="max-w-full truncate rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">{c.title}</span>
                                        )) : <span className="text-xs italic text-gray-400">{t("No online course assigned")}</span>}
                                        {p.courses?.length > 3 && <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300">+{p.courses.length - 3}</span>}
                                    </div>

                                    <div className="mt-4 grid grid-cols-4 gap-2">
                                        <Metric Icon={Users} label={t("Students")} value={p.students ?? 0} />
                                        <Metric Icon={CalendarCheck} label={t("Attend.")} value={p.attendance == null ? "—" : `${p.attendance}%`} tone={rateTone(p.attendance)} />
                                        <Metric Icon={GraduationCap} label={t("Finish")} value={p.completion == null ? "—" : `${p.completion}%`} />
                                        <Metric Icon={Star} label={t("Rating")} value={p.rating ? p.rating.average.toFixed(1) : "—"} />
                                    </div>

                                    <div className="min-h-5 flex-1" />
                                    <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-4 text-sm dark:border-gray-800">
                                        <span className="text-gray-500 dark:text-gray-400">
                                            <span className="font-bold text-gray-900 dark:text-white">{money(item.teacher?.salary)}</span> {t("/ month")}</span>
                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300" title={t("Salary for {{v0}}", { v0: monthLabel(result.month) })}>
                                            <span className={`h-2 w-2 rounded-full ${pay.dot}`} /> {monthLabel(result.month, "short")}: {pay.label}
                                        </span>
                                    </div>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}

            {adding && (
                <Modal title={t("Add a teacher")} onClose={() => setAdding(null)}>
                    <form onSubmit={create} className="space-y-4">
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            <BookOpen className="mr-1 inline h-4 w-4" /> {t("An active teacher account is created and a temporary password is emailed to the teacher.")}</p>
                        <FormField label={t("Full name")}><input required value={adding.fullName} onChange={(e) => setAdding({ ...adding, fullName: e.target.value })} className={inputClass} autoFocus /></FormField>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <FormField label={t("Email")}><input required type="email" value={adding.email} onChange={(e) => setAdding({ ...adding, email: e.target.value })} className={inputClass} /></FormField>
                            <FormField label={t("Phone (optional)")}><input value={adding.phone} onChange={(e) => setAdding({ ...adding, phone: e.target.value })} placeholder="+252 61…" className={inputClass} /></FormField>
                            <FormField label={t("Subject / specialization")}><input value={adding.specialization} onChange={(e) => setAdding({ ...adding, specialization: e.target.value })} placeholder={t("e.g. Web development")} className={inputClass} /></FormField>
                            <FormField label={t("Monthly salary (USD)")}><input type="number" min="0" step="1" value={adding.salary} onChange={(e) => setAdding({ ...adding, salary: e.target.value })} placeholder="0" className={inputClass} /></FormField>
                        </div>
                        {courses.length > 0 && (
                            <fieldset>
                                <legend className="mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">{t("Assign to courses")}</legend>
                                <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-gray-200 p-2 dark:border-gray-700">
                                    {courses.map((c) => (
                                        <label key={c._id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-gray-800 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800">
                                            <input type="checkbox" checked={adding.courses.includes(c._id)} className="h-4 w-4 rounded accent-blue-600"
                                                onChange={(e) => setAdding({ ...adding, courses: e.target.checked ? [...adding.courses, c._id] : adding.courses.filter((id) => id !== c._id) })} />
                                            {c.title}
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        )}
                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setAdding(null)} className={secondaryButton}>{t("Cancel")}</button>
                            <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {t("Create account")}</button>
                        </div>
                    </form>
                </Modal>
            )}
        </Page>
    );
};

export default Teachers;
