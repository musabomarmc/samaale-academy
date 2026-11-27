import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, BadgeCheck, CalendarClock, ChevronLeft, ChevronRight, Download, Loader2, Pencil, Trash2, WalletCards } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, dateLabel } from "./onlineKit.jsx";
import { Notice, PAYOUT_METHODS, PAY_STATUS, PageHeading, money, monthLabel, primaryButton, secondaryButton, shiftMonth } from "./teachingKit.jsx";
import { useT } from "../i18n/online.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";
import TeacherPaymentDialog from "./components/TeacherPaymentDialog.jsx";
import ExportLink from "../components/ExportLink.jsx";

// Six months of salaries: paid (green) and still outstanding (amber)
const Trend = ({ trend, month, onPick }) => {
    const t = useT();
    const max = Math.max(1, ...trend.map((item) => item.paid + item.outstanding));
    return (
        <div className="flex h-44 items-end gap-3 sm:gap-5">
            {trend.map((item) => {
                const selected = item.month === month;
                return (
                    <button key={item.month} type="button" onClick={() => onPick(item.month)} className="group flex h-full flex-1 flex-col items-center justify-end gap-2" title={t("{{v0}}: {{v1}} paid, {{v2}} outstanding", { v0: monthLabel(item.month), v1: money(item.paid), v2: money(item.outstanding) })}>
                        <span className="text-[11px] font-semibold text-gray-500 opacity-0 transition group-hover:opacity-100 dark:text-gray-400">{money(item.paid + item.outstanding)}</span>
                        <span className={`flex w-full max-w-[56px] flex-col justify-end overflow-hidden rounded-xl transition ${selected ? "ring-2 ring-blue-500 ring-offset-2 ring-offset-white dark:ring-offset-gray-900" : ""}`} style={{ height: `${Math.max(4, ((item.paid + item.outstanding) / max) * 100)}%` }}>
                            <span className="w-full bg-gradient-to-t from-amber-400 to-amber-300 transition-all duration-700" style={{ height: `${item.paid + item.outstanding ? (item.outstanding / (item.paid + item.outstanding)) * 100 : 0}%` }} />
                            <span className={`w-full flex-1 ${item.paid + item.outstanding ? "bg-gradient-to-t from-emerald-600 to-emerald-400" : "bg-gray-200 dark:bg-gray-800"}`} />
                        </span>
                        <span className={`text-xs ${selected ? "font-bold text-blue-700 dark:text-blue-300" : "text-gray-500 dark:text-gray-400"}`}>{monthLabel(item.month, "short").split(" ")[0]}</span>
                    </button>
                );
            })}
        </div>
    );
};

// Online → Payments (admins): monthly salaries of online teachers
const TeacherPayments = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [params, setParams] = useSearchParams();
    const [result, setResult] = useState(null);
    const [round, setRound] = useState(0);
    const [message, setMessage] = useState(null);
    const [form, setForm] = useState(null);     // { row, status } while the payment dialog is open
    const [busy, setBusy] = useState(false);
    const month = /^\d{4}-\d{2}$/.test(params.get("month") || "") ? params.get("month") : result?.currentMonth || "";

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/teacher-payments${month ? `?month=${month}` : ""}`, { method: "GET" }).then((res) => !cancelled && setResult(res));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [month, round]);

    const pick = (m) => setParams(m === result?.currentMonth ? {} : { month: m }, { replace: true });
    const act = async (promise, after) => {
        setBusy(true);
        const res = await promise;
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) {
            after?.();
            setRound((n) => n + 1);
        }
    };
    const open = (row, status) => setForm({ row, status });
    const done = (text) => {
        setMessage({ ok: true, text });
        setRound((n) => n + 1);
    };

    if (!result) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    const s = result.summary || {};
    const rows = result.data || [];
    const paidPct = s.total ? Math.round((s.paid / s.total) * 100) : 0;

    return (
        <Page>
            <PageHeading title={t("Teacher salaries")} text={t("Record what each online teacher is paid every month. Teachers get an email when their salary is paid.")}>
                <ExportLink href={`/api/online/teacher-payments/export.csv?month=${result.month}`} className={secondaryButton}><Download className="h-4 w-4" /> {t("Export CSV")}</ExportLink>
                <button type="button" disabled={busy} onClick={() => act(OnlineRequest("/teacher-payments/generate", { body: { month: result.month } }))} className={primaryButton}><CalendarClock className="h-4 w-4" /> {t("Prepare")} {monthLabel(result.month, "short")}</button>
            </PageHeading>

            <Notice message={message} />

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
                <button type="button" onClick={() => pick(shiftMonth(result.month, -1))} aria-label={t("Previous month")} className="rounded-xl p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"><ChevronLeft className="h-5 w-5" /></button>
                <span className="text-center">
                    <span className="block text-lg font-bold text-gray-900 dark:text-white">{monthLabel(result.month)}</span>
                    {result.month === result.currentMonth ? <span className="text-xs text-emerald-600 dark:text-emerald-400">{t("This month")}</span> : <button type="button" onClick={() => pick(result.currentMonth)} className="text-xs text-blue-600 hover:underline dark:text-blue-400">{t("Back to this month")}</button>}
                </span>
                <button type="button" onClick={() => pick(shiftMonth(result.month, 1))} aria-label={t("Next month")} className="rounded-xl p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"><ChevronRight className="h-5 w-5" /></button>
            </div>

            <div className="grid gap-6 lg:grid-cols-5">
                <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 text-white lg:col-span-2">
                    <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-500/20 blur-3xl" />
                    <p className="relative text-xs uppercase tracking-widest text-blue-200/70">{t("Payroll")} · {monthLabel(result.month)}</p>
                    <p className="relative mt-1 text-4xl font-extrabold">{money(s.total)}</p>
                    <p className="relative text-sm text-blue-100/70">{s.teachers === 1 ? t("1 teacher") : t("{{n}} teachers", { n: s.teachers })}</p>
                    <div className="relative mt-6 h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-700" style={{ width: `${paidPct}%` }} /></div>
                    <dl className="relative mt-4 grid grid-cols-3 gap-3 text-sm">
                        <div><dt className="text-blue-200/70">{t("Paid")}</dt><dd className="text-lg font-bold text-emerald-300">{money(s.paid)}</dd></div>
                        <div><dt className="text-blue-200/70">{t("Outstanding")}</dt><dd className="text-lg font-bold text-amber-300">{money(s.outstanding)}</dd></div>
                        <div><dt className="text-blue-200/70">{t("Delayed")}</dt><dd className="text-lg font-bold text-red-300">{s.delayed}</dd></div>
                    </dl>
                </section>
                <section className="rounded-3xl border border-gray-200/80 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 lg:col-span-3">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="font-bold text-gray-900 dark:text-white">{t("Monthly expense")}</h2>
                        <span className="flex gap-3 text-xs text-gray-500"><span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> {t("Paid")}</span><span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> {t("Outstanding")}</span></span>
                    </div>
                    <Trend trend={result.trend} month={result.month} onPick={pick} />
                </section>
            </div>

            {!rows.length ? (
                <div className="rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={WalletCards} title={t("No teachers on the payroll")} text={t("Set a monthly salary on a teacher's profile, or assign them to an online course.")} action={<Link to="/online/teachers" className={secondaryButton}>{t("Open teachers")}</Link>} />
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                        {rows.map((row) => {
                            const st = PAY_STATUS[row.status];
                            return (
                                <li key={row.teacher._id} className="flex flex-col gap-3 p-4 transition hover:bg-gray-50/70 dark:hover:bg-gray-800/40 lg:flex-row lg:items-center">
                                    <Link to={`/online/teachers/${row.teacher._id}`} className="flex min-w-0 flex-1 items-center gap-3">
                                        <Avatar user={row.teacher} />
                                        <span className="min-w-0">
                                            <span className="block truncate font-semibold text-gray-900 hover:underline dark:text-white">{row.teacher.fullName}</span>
                                            <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{t("Earned")} {money(row.expected)}{row.breakdown?.courses.some((l) => l.type !== "salary") && ` (${t("salary")} ${money(row.salary)} + ${t("courses")} ${money(row.expected - row.salary)})`}
                                                {row.teacher.teacher?.payout?.method && ` · ${PAYOUT_METHODS[row.teacher.teacher.payout.method]} ${row.teacher.teacher.payout.number || ""}`}
                                            </span>
                                        </span>
                                    </Link>
                                    <span className="min-w-0 text-sm text-gray-600 dark:text-gray-400 lg:w-64">
                                        {row.status === "paid" ? <>{PAYOUT_METHODS[row.payment.method]}{row.payment.reference && <span className="font-mono"> · {row.payment.reference}</span>}<span className="block text-xs text-gray-400">{row.payment.recordedBy ? t("Paid {{date}} by {{name}}", { date: dateLabel(row.payment.paidAt), name: row.payment.recordedBy.fullName }) : t("Paid {{date}}", { date: dateLabel(row.payment.paidAt) })}</span></>
                                            : row.payment?.note ? <span className="line-clamp-2 text-xs">{row.payment.note}</span> : null}
                                    </span>
                                    <span className="flex items-center gap-3 lg:w-44 lg:justify-end">
                                        <span className="text-lg font-extrabold text-gray-900 dark:text-white">{money(row.amount)}</span>
                                        <Badge tone={st.tone}>{st.label}</Badge>
                                    </span>
                                    <span className="flex flex-wrap gap-2 lg:w-60 lg:justify-end">
                                        {row.status !== "paid" ? (
                                            <>
                                                <button type="button" disabled={!(row.amount > 0)} onClick={() => open(row, "paid")} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-bold text-white shadow-sm shadow-emerald-600/25 hover:bg-emerald-700 disabled:opacity-50"><BadgeCheck className="h-4 w-4" /> {t("Pay {{amount}}", { amount: money(row.amount) })}</button>
                                                {row.status !== "delayed" && <button type="button" onClick={() => open(row, "delayed")} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><AlertTriangle className="h-3.5 w-3.5" /> {t("Delayed")}</button>}
                                            </>
                                        ) : (
                                            <button type="button" onClick={() => open(row, "paid")} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><Pencil className="h-3.5 w-3.5" /> {t("Edit payment")}</button>
                                        )}
                                        {row.payment && <button type="button" aria-label={t("Delete payment")} title={t("Delete payment")} onClick={async () => row.payment.status === "paid" ? open(row, "paid") : await confirmDialog({ title: t("Delete this payment?"), message: t("The {{month}} record for {{name}} is removed. You can record it again later.", { month: monthLabel(result.month), name: row.teacher.fullName }), confirmLabel: t("Delete"), tone: "danger" }) && act(OnlineRequest(`/teacher-payments/${row.payment._id}`, { method: "DELETE" }))} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}

            {form && (
                <TeacherPaymentDialog key={form.row.teacher._id} teacher={form.row.teacher} month={result.month} expected={form.row.expected} breakdown={form.row.breakdown}
                    payment={form.row.payment} status={form.status} onClose={() => setForm(null)} onDone={done} />
            )}
        </Page>
    );
};

export default TeacherPayments;
