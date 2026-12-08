import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BadgeDollarSign, Check, Download, Gift, HandCoins, Hourglass, Loader2, Receipt, Search, Wallet, X, BadgePercent, Undo2, UserRound } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, EmptyState, StatCard } from "../components/DashboardKit.jsx";
import { Badge, FEE_METHODS, FEE_STATUS, FormField, dateLabel, inputClass } from "./onlineKit.jsx";
import { Modal, Notice, PageHeading, money, primaryButton, secondaryButton, modalActions } from "./teachingKit.jsx";
import { formatSomaliTime } from "../utils/paymentSms.js";
import { useT } from "../i18n/online.js";
import { adminCan } from "../utils/roles.js";
import { StudentStatement } from "../admin/financeParts.jsx";
import ExportLink from "../components/ExportLink.jsx";

const TABS = [["pending", "Waiting"], ["unpaid", "Not paid"], ["paid", "Paid"], ["waived", "Waived"]];
const RECORD_METHODS = ["cash", "bank", "evc", "merchant", "zaad", "sahal", "edahab"];

// Record a payment made at the office or by bank, or waive the fee
const SettleDialog = ({ row, mode, onClose, onDone }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const due = Math.max(0, Number(row.fee.amount || 0) - Number(row.fee.paidAmount || 0));
    const [form, setForm] = useState({ method: "cash", amount: String(due), reference: "", note: "" });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = mode === "waive"
            ? await OnlineRequest(`/fees/${row._id}/waive`, { body: { note: form.note } })
            : await OnlineRequest(`/fees/${row._id}/record`, { body: { ...form, amount: Number(form.amount) } });
        setBusy(false);
        if (!res.success) return setError(res.message);
        onDone(res.message);
    };
    return (
        <Modal title={mode === "waive" ? t("Waive the fee") : t("Record a payment")} Icon={mode === "waive" ? BadgePercent : Wallet} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-800/60 dark:text-gray-300"><strong>{row.student?.fullName}</strong> · {row.course?.title} · {money(due)} {t("remaining")}</p>
                {mode === "record" && (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <FormField label={t("Paid with")}>
                                <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className={inputClass}>
                                    {RECORD_METHODS.map((m) => <option key={m} value={m}>{FEE_METHODS[m]}</option>)}
                                </select>
                            </FormField>
                            <FormField label={t("Amount received ($)")}><input type="number" min="0.01" max={due} step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={inputClass} /></FormField>
                        </div>
                        <FormField label={t("Receipt or reference (optional)")}><input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} className={inputClass} /></FormField>
                    </>
                )}
                <FormField label={mode === "waive" ? t("Reason") : t("Note (optional)")} hint={mode === "waive" ? t("The student sees this, e.g. Scholarship") : undefined}>
                    <input value={form.note} required={mode === "waive"} onChange={(e) => setForm({ ...form, note: e.target.value })} className={inputClass} />
                </FormField>
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {mode === "waive" ? t("Waive fee") : t("Save payment")}</button>
                </div>
            </form>
        </Modal>
    );
};

// Money given back for this month's fee (super admins). The month is owed again if less than the fee remains paid.
const REFUND_METHODS = ["evc", "merchant", "zaad", "sahal", "edahab", "card", "cash", "bank"];
const RefundDialog = ({ row, onClose, onDone }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const paid = Number(row.fee.paidAmount || 0);
    const [form, setForm] = useState({ amount: String(paid), method: row.fee.payment?.method && REFUND_METHODS.includes(row.fee.payment.method) ? row.fee.payment.method : "cash", reason: "" });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await OnlineRequest(`/fees/${row._id}/refund`, { body: { ...form, amount: Number(form.amount) } });
        setBusy(false);
        if (!res.success) return setError(res.message);
        onDone(res.message);
    };
    return (
        <Modal title={t("Refund the course fee")} Icon={Undo2} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-800/60 dark:text-gray-300"><strong>{row.student?.fullName}</strong> · {row.course?.title} · {money(paid)} {t("paid this month")}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{t("Give the money back first (mobile money, cash, or the WaafiPay dashboard for cards), then record it here. If less than the fee stays paid, the month is due again and the classroom locks.")}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label={t("Amount refunded ($)")}><input type="number" min="0.01" max={paid} step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={inputClass} /></FormField>
                    <FormField label={t("Given back by")}>
                        <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className={inputClass}>
                            {REFUND_METHODS.map((m) => <option key={m} value={m}>{FEE_METHODS[m] || m}</option>)}
                        </select>
                    </FormField>
                </div>
                <FormField label={t("Reason")} hint={t("The student sees this")}><input required minLength={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className={inputClass} /></FormField>
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Undo2 className="h-4 w-4" />} {t("Record refund")}</button>
                </div>
            </form>
        </Modal>
    );
};

const FeeRow = ({ row, onChanged, onSettle, onRefund, onStatement }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState("");
    const p = row.fee.payment;
    const remaining = Math.max(0, Number(row.fee.amount || 0) - Number(row.fee.paidAmount || 0));
    // what really arrived in the mobile-money history (the student's figure by default); less than the fee = a partial payment
    const [received, setReceived] = useState(String(p?.amountPaid ?? remaining));
    const refundable = onRefund && Number(row.fee.paidAmount || 0) > 0;

    const review = async (decision) => {
        setError("");
        if (decision === "reject" && !note.trim()) return setError(t("Write why the payment could not be confirmed; the student will see it."));
        setBusy(decision);
        const res = await OnlineRequest(`/fees/${row._id}`, { method: "PATCH", body: { decision, note, ...(decision === "approve" && { amountReceived: Number(received) }) } });
        setBusy(null);
        if (res.success) onChanged(res.message);
        else setError(res.message);
    };

    return (
        <li className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
            <div className="flex min-w-0 items-center gap-3 lg:w-64">
                <Avatar user={row.student} size="sm" />
                <div className="min-w-0">
                    <Link to={`/online/students/${row.student?._id}`} className="block truncate text-sm font-semibold text-gray-900 hover:underline dark:text-white">{row.student?.fullName || t("Deleted student")}</Link>
                    <p className="truncate text-xs text-gray-500 dark:text-gray-400">{row.course?.title}</p>
                    <p className="font-mono text-[11px] text-gray-400">{row.code}</p>
                </div>
            </div>
            <div className="min-w-0 flex-1">
                <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div><dt className="text-xs text-gray-500 dark:text-gray-400">{t("Remaining fee")}</dt><dd className="font-semibold text-gray-900 dark:text-white">{money(remaining)}{row.fee.paidAmount > 0 && <span className="block text-[10px] font-normal text-emerald-600">{t("{{amount}} already paid", { amount: money(row.fee.paidAmount) })}</span>}</dd></div>
                    {p ? (
                        <>
                            <div><dt className="text-xs text-gray-500 dark:text-gray-400">{t("Amount sent")}</dt><dd className={`font-semibold ${p.amountPaid < remaining ? "text-red-600" : "text-gray-900 dark:text-white"}`}>{p.amountPaid != null ? money(p.amountPaid) : "—"}</dd></div>
                            <div><dt className="text-xs text-gray-500 dark:text-gray-400">{FEE_METHODS[p.method] || t("Method")}{p.phone ? ` · ${t("from")}` : ""}</dt><dd className="font-mono text-gray-900 dark:text-white">{p.phone ? `+252 ${p.phone}` : "—"}</dd></div>
                            <div><dt className="text-xs text-gray-500 dark:text-gray-400">{t("Paid at (Somalia time)")}</dt><dd className="text-gray-900 dark:text-white">{p.paidAt ? formatSomaliTime(p.paidAt) : "—"}</dd></div>
                        </>
                    ) : (
                        <div className="col-span-3"><dt className="text-xs text-gray-500 dark:text-gray-400">{t("Approved")}</dt><dd className="text-gray-900 dark:text-white">{dateLabel(row.review?.reviewedAt)}</dd></div>
                    )}
                </dl>
                {p?.transactionId && <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{t("Reference")}: <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">{p.transactionId}</span></p>}
                {p?.smsText && (
                    <details className="mt-2 text-xs">
                        <summary className="cursor-pointer font-medium text-blue-600 dark:text-sky-400">{t("Their confirmation SMS")}</summary>
                        <p className="mt-1 whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-gray-700 dark:bg-gray-800 dark:text-gray-300">{p.smsText}</p>
                    </details>
                )}
                {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
            </div>
            {row.fee.status === "pending" ? (
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap lg:w-[28rem]">
                    <label className="flex items-center gap-1.5 rounded-xl border border-gray-200 px-2.5 text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400" title={t("The amount you found in the mobile-money history. Less than the fee is saved as a partial payment.")}>
                        {t("Received")} $<input type="number" min="0.01" step="0.01" value={received} onChange={(e) => setReceived(e.target.value)} aria-label={t("Amount received")} className="w-20 bg-transparent py-2 text-sm font-semibold text-gray-900 outline-none dark:text-white" />
                    </label>
                    <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("Note (needed to reject)")} aria-label={t("Note to the student")} className={`${inputClass} flex-1 py-2`} />
                    <div className="flex gap-2">
                        <button type="button" onClick={() => review("reject")} disabled={!!busy} className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40">
                            {busy === "reject" ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} {t("Reject")}
                        </button>
                        <button type="button" onClick={() => review("approve")} disabled={!!busy} className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
                            {busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {t("Confirm")}
                        </button>
                    </div>
                </div>
            ) : row.fee.status === "unpaid" ? (
                <div className="flex gap-2 lg:w-72 lg:justify-end">
                    <button type="button" onClick={() => onSettle(row, "waive")} className={secondaryButton}><Gift className="h-4 w-4" /> {t("Waive")}</button>
                    <button type="button" onClick={() => onSettle(row, "record")} className={primaryButton}><HandCoins className="h-4 w-4" /> {t("Record payment")}</button>
                    {refundable && <button type="button" onClick={() => onRefund(row)} title={t("Refund")} className="inline-flex items-center rounded-xl border border-orange-200 px-2.5 text-orange-600 hover:bg-orange-50 dark:border-orange-900 dark:hover:bg-orange-950/40"><Undo2 className="h-4 w-4" /></button>}
                </div>
            ) : (
                <div className="text-xs text-gray-500 dark:text-gray-400 lg:w-56">
                    <Badge tone={row.fee.paidAmount > 0 ? "bg-violet-100 text-violet-800 dark:bg-violet-950/50 dark:text-violet-300" : FEE_STATUS[row.fee.status].tone}>{row.fee.paidAmount > 0 ? `${t("Partially paid")} · ${money(row.fee.paidAmount)}` : FEE_STATUS[row.fee.status].label}</Badge>
                    <span className="mt-1 block">{dateLabel(row.fee.paidAt || row.fee.review?.at)}{row.fee.review?.by?.fullName ? ` · ${row.fee.review.by.fullName}` : ""}</span>
                    {row.fee.review?.note && <span className="block">{row.fee.review.note}</span>}
                    {(row.fee.refunds || []).map((r, i) => <span key={i} className="block text-orange-600">{t("Refunded {{amount}}", { amount: money(r.amount) })} · {dateLabel(r.at)}</span>)}
                    <span className="mt-1.5 flex gap-1.5">
                        {refundable && <button type="button" onClick={() => onRefund(row)} className="inline-flex items-center gap-1 rounded-lg border border-orange-200 px-2 py-1 font-semibold text-orange-600 hover:bg-orange-50 dark:border-orange-900 dark:hover:bg-orange-950/40"><Undo2 className="h-3.5 w-3.5" /> {t("Refund")}</button>}
                        {onStatement && row.student?._id && <button type="button" onClick={() => onStatement(row.student._id)} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2 py-1 font-semibold hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"><UserRound className="h-3.5 w-3.5" /> {t("Statement")}</button>}
                    </span>
                </div>
            )}
        </li>
    );
};

// Online → Course fees (admins): confirm mobile-money payments, record cash, waive, export
const CourseFees = () => {
    const t = useT();
    const { OnlineRequest, user } = useApi();
    const [params, setParams] = useSearchParams();
    const [refund, setRefund] = useState(null);
    const [statement, setStatement] = useState(null);
    const tab = TABS.some(([k]) => k === params.get("status")) ? params.get("status") : "pending";
    const [q, setQ] = useState("");
    const [search, setSearch] = useState("");
    const [result, setResult] = useState(null);
    const [message, setMessage] = useState(null);
    const [settle, setSettle] = useState(null);
    const [round, setRound] = useState(0);
    const live = useLiveRound();
    const query = new URLSearchParams({ status: tab, ...(search && { q: search }) }).toString();

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/fees?${query}`, { method: "GET" }).then((res) => !cancelled && setResult((old) => (res.success || old?.query !== query ? { query, ...res } : old)));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, round, live]);

    const changed = (text) => {
        setMessage({ ok: true, text });
        setSettle(null);
        setRefund(null);
        setRound((n) => n + 1);
    };
    const current = result?.query === query ? result : null;
    const totals = result?.totals;

    return (
        <Page>
            <PageHeading title={t("Course fees")} text={t("Students of paid courses pay after their application is approved. Their classroom opens once the fee is confirmed.")}>
                <ExportLink href={`/api/online/fees/export.csv?${query}`} className={secondaryButton}><Download className="h-4 w-4" /> {t("Export (Excel)")}</ExportLink>
            </PageHeading>

            {totals && (
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard Icon={Hourglass} label={t("Waiting for confirmation")} value={result.counts?.pending || 0} tone={result.counts?.pending ? "amber" : "green"} />
                    <StatCard Icon={Wallet} label={t("Not paid yet")} value={money(totals.outstanding)} hint={t("{{n}} student(s)", { n: totals.outstandingCount })} tone="rose" />
                    <StatCard Icon={BadgeDollarSign} label={t("Collected this month")} value={money(totals.thisMonth)} hint={t("{{n}} payment(s)", { n: totals.thisMonthCount })} tone="green" />
                    <StatCard Icon={Receipt} label={t("Collected in total")} value={money(totals.collected)} tone="blue" />
                </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div role="tablist" className="inline-flex w-fit overflow-x-auto rounded-xl border border-gray-200 bg-gray-100 p-1 dark:border-gray-800 dark:bg-gray-900">
                    {TABS.map(([id, label]) => (
                        <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setParams(id === "pending" ? {} : { status: id }, { replace: true })}
                            className={`flex-shrink-0 rounded-lg px-4 py-1.5 text-sm font-medium transition ${tab === id ? "bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white" : "text-gray-500 dark:text-gray-400"}`}>
                            {t(label)}{result?.counts?.[id] ? ` (${result.counts[id]})` : ""}
                        </button>
                    ))}
                </div>
                <form onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); }} className="relative sm:w-80">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Name, email, APP-… or reference")} aria-label={t("Search")} className={`${inputClass} pl-9`} />
                </form>
            </div>

            <Notice message={message} />

            <div className="rounded-3xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                {!current ? (
                    <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-7 w-7 animate-spin text-gray-400" /></div>
                ) : !current.success ? (
                    <p className="p-6 text-sm text-red-600">{current.message}</p>
                ) : !current.data.length ? (
                    <EmptyState Icon={Receipt} title={tab === "pending" ? t("No payments waiting") : t("Nothing here yet")} />
                ) : (
                    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                        {current.data.map((row) => <FeeRow key={row._id} row={row} onChanged={changed} onSettle={(r, mode) => setSettle({ row: r, mode })} onRefund={adminCan(user, "refunds") ? setRefund : null} onStatement={adminCan(user, "finance") ? setStatement : null} />)}
                    </ul>
                )}
            </div>
            {settle && <SettleDialog row={settle.row} mode={settle.mode} onClose={() => setSettle(null)} onDone={changed} />}
            {refund && <RefundDialog row={refund} onClose={() => setRefund(null)} onDone={changed} />}
            {statement && <StudentStatement studentId={statement} onClose={() => setStatement(null)} />}
        </Page>
    );
};

export default CourseFees;
