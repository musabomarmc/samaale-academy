/* eslint-disable react-refresh/only-export-components */
// Finance pieces shared by the Finance page and Course fees: the reason box for changes to the books, a student's
// statement of account, and printable receipts / vouchers / statements.
import { useEffect, useState } from "react";
import { Check, FileText, Loader2, Printer, Search, UserRound } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { formatPrice } from "../utils/format.js";
import { useT, formatDate } from "../i18n/online.js";
import { FormField, inputClass } from "../online/onlineKit.jsx";
import { Modal, modalActions, primaryButton, secondaryButton } from "../online/teachingKit.jsx";

export const money = (n) => formatPrice(Number(n || 0));
// −$10 rather than $-10
const signed = (n) => (Number(n) < 0 ? `−${money(-Number(n))}` : money(n));
// Finance days are Somalia days (UTC+3), whatever the computer's own time zone is
export const somaliDay = (d = new Date()) => new Date(new Date(d).getTime() + 3 * 3600000).toISOString().slice(0, 10);
export const METHOD_LABEL = { cash: "Cash", bank: "Bank transfer", evc: "EVC Plus", merchant: "EVC Merchant", zaad: "Zaad", sahal: "Sahal", edahab: "eDahab", card: "Card", other: "Other" };
const day = (d) => (d ? formatDate(d, { day: true, month: "short", year: true }) : "—");
const escape = (v) => String(v ?? "—").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// A print window with the academy's letterhead (receipts, vouchers, payslips, statements)
const printPage = (title, body) => {
    const w = window.open("", "_blank", "width=780,height=900");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escape(title)}</title><style>
        body{font:14px Arial,sans-serif;max-width:720px;margin:40px auto;color:#172033}
        .head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #2563eb;padding-bottom:16px}
        .head h1{margin:0;font-size:24px}.head p{margin:4px 0 0;color:#475569}.doc{text-align:right}.doc b{display:block;font-size:18px;color:#2563eb}
        .row{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-bottom:1px solid #e2e8f0}.row span{color:#64748b}
        .total{margin-top:22px;padding:16px;border-radius:10px;background:#f0fdf4;font-size:24px;font-weight:bold;color:#047857;display:flex;justify-content:space-between}
        .total.out{background:#fff7ed;color:#c2410c}
        table{width:100%;border-collapse:collapse;margin-top:18px;font-size:12px}th,td{padding:8px 6px;border-bottom:1px solid #e2e8f0;text-align:left}th{color:#64748b;text-transform:uppercase;font-size:10px}td.n,th.n{text-align:right;white-space:nowrap}
        .sign{display:flex;justify-content:space-between;margin-top:60px;color:#64748b;font-size:12px}.sign div{border-top:1px solid #94a3b8;padding-top:6px;width:40%}
        .foot{margin-top:40px;color:#94a3b8;font-size:11px;text-align:center}
        @page{margin:14mm}@media print{body{margin:0 auto}}
    </style></head><body>${body}<p class="foot">Samaale Academy · Finance · printed ${escape(new Date().toLocaleString())}</p><script>window.onload=()=>window.print()</script></body></html>`);
    w.document.close();
};

/** Receipt (income), voucher (expense) or payslip, with its number. */
export const printReceipt = (tx) => {
    const income = tx.type === "income";
    const kind = tx.receiptTitle || (income ? "Payment receipt" : "Payment voucher");
    printPage(`${kind} ${tx.receiptNo || ""}`, `
        <header class="head"><div><h1>Samaale Academy</h1><p>${escape(kind)}</p></div><div class="doc">No.<b>${escape(tx.receiptNo || "—")}</b>${escape(day(tx.date))}</div></header>
        <div class="row"><span>${income ? "Received from" : "Paid to"}</span><b>${escape(tx.counterparty)}</b></div>
        ${tx.student?.studentId ? `<div class="row"><span>Student ID</span><b>${escape(tx.student.studentId)}</b></div>` : ""}
        <div class="row"><span>For</span><b>${escape(tx.title)}</b></div>
        <div class="row"><span>Method</span><b>${escape(METHOD_LABEL[tx.method] || tx.method)}</b></div>
        <div class="row"><span>${tx.source === "refund" ? "Reason" : "Reference"}</span><b>${escape(tx.reference)}</b></div>
        <div class="total ${income ? "" : "out"}"><span>${income ? "Amount received" : "Amount paid"}</span><span>${escape(money(tx.amount))}</span></div>
        <div class="sign"><div>${income ? "Received by" : "Approved by"}</div><div>${income ? "Paid by" : "Received by"}</div></div>`);
};

/** A box asking why an amount is being changed or deleted (kept in the audit trail). */
export const ReasonModal = ({ title, text, confirmLabel, onClose, onSubmit }) => {
    const t = useT();
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await onSubmit(reason.trim());
        setBusy(false);
        if (res && !res.success) setError(res.message);
    };
    return (
        <Modal title={title} Icon={FileText} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                {text && <p className="text-sm text-gray-600 dark:text-gray-300">{text}</p>}
                <FormField label={t("Reason")} required hint={t("Saved in the audit trail with your name and the time.")}>
                    <input autoFocus required minLength={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} placeholder={t("e.g. Entered twice by mistake")} />
                </FormField>
                {error && <p role="alert" className="text-sm text-red-600">{t(error)}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button disabled={busy || reason.trim().length < 3} className={primaryButton}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{confirmLabel || t("Confirm")}</button>
                </div>
            </form>
        </Modal>
    );
};

const KIND_TONE = { charge: "text-gray-900 dark:text-white", payment: "text-emerald-600", refund: "text-orange-600", waiver: "text-violet-600" };

/** A student's statement of account: every charge, payment, refund and waiver, with the running balance. */
export const StudentStatement = ({ studentId, onClose }) => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [id, setId] = useState(studentId || null);
    const [result, setResult] = useState(null);
    const [q, setQ] = useState("");
    const [matches, setMatches] = useState(null);

    useEffect(() => {
        if (!id) return;
        let active = true;
        AdminRequest(`/finance/students/${id}`, { method: "GET" }).then((res) => active && setResult({ id, ...res }));
        return () => { active = false; };
    }, [id, AdminRequest]);

    const find = async (e) => {
        e.preventDefault();
        const res = await AdminRequest(`/finance/students?q=${encodeURIComponent(q.trim())}`, { method: "GET" });
        setMatches(res.success ? res.data : []);
    };
    const current = result?.id === id ? result : null;
    const s = current?.data;

    const print = () => printPage(`Statement · ${s.student.name}`, `
        <header class="head"><div><h1>Samaale Academy</h1><p>Statement of account</p></div><div class="doc">${escape(s.student.studentId || "")}<b>${escape(s.student.name)}</b>${escape(s.student.email)}</div></header>
        <table><thead><tr><th>Date</th><th>Description</th><th>Reference</th><th class="n">Charged</th><th class="n">Paid</th><th class="n">Balance</th></tr></thead><tbody>
        ${s.lines.map((l) => `<tr><td>${escape(day(l.date))}</td><td>${escape(l.description)}</td><td>${escape(l.reference || "")}</td><td class="n">${l.charge ? escape(signed(l.charge)) : ""}</td><td class="n">${l.payment ? escape(signed(l.payment)) : ""}</td><td class="n">${escape(signed(l.balance))}</td></tr>`).join("")}
        </tbody></table>
        <div class="row"><span>Charged</span><b>${escape(money(s.totals.charged))}</b></div>
        <div class="row"><span>Paid</span><b>${escape(money(s.totals.paid))}</b></div>
        ${s.totals.refunded ? `<div class="row"><span>Refunded</span><b>${escape(money(s.totals.refunded))}</b></div>` : ""}
        ${s.totals.waived ? `<div class="row"><span>Waived (scholarships)</span><b>${escape(money(s.totals.waived))}</b></div>` : ""}
        <div class="total ${s.totals.balance > 0 ? "out" : ""}"><span>${s.totals.balance > 0 ? "Balance due" : s.totals.balance < 0 ? "In credit" : "Settled"}</span><span>${escape(money(Math.abs(s.totals.balance)))}</span></div>`);

    return (
        <Modal title={t("Student statement")} subtitle={s ? `${s.student.name}${s.student.studentId ? ` · ${s.student.studentId}` : ""}` : t("Charges, payments, refunds and balance")} Icon={UserRound} onClose={onClose} wide>
            {!id && (
                <div className="space-y-3">
                    <form onSubmit={find} className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Name, email or student ID")} aria-label={t("Find a student")} className={`${inputClass} pl-9`} />
                    </form>
                    {matches && (matches.length ? (
                        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
                            {matches.map((m) => (
                                <li key={m._id}><button type="button" onClick={() => setId(m._id)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800">
                                    <span className="min-w-0"><b className="block truncate text-gray-900 dark:text-white">{m.name}</b><span className="block truncate text-xs text-gray-500">{m.email}</span></span>
                                    <span className="shrink-0 font-mono text-xs text-gray-400">{m.studentId}</span>
                                </button></li>
                            ))}
                        </ul>
                    ) : <p className="text-sm text-gray-500">{t("No student found")}</p>)}
                </div>
            )}
            {id && !current && <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>}
            {current && !current.success && <p className="text-sm text-red-600">{t(current.message)}</p>}
            {s && (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {[["Charged", s.totals.charged, "text-gray-900 dark:text-white"], ["Paid", s.totals.paid, "text-emerald-600"], ["Refunded", s.totals.refunded, "text-orange-600"],
                          [s.totals.balance > 0 ? "Balance due" : s.totals.balance < 0 ? "In credit" : "Settled", Math.abs(s.totals.balance), s.totals.balance > 0 ? "text-red-600" : "text-emerald-600"]].map(([label, value, tone]) => (
                            <div key={label} className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60"><p className="text-xs text-gray-500">{t(label)}</p><b className={`text-lg ${tone}`}>{money(value)}</b></div>
                        ))}
                    </div>
                    {s.waiting.length > 0 && (
                        <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                            {t("Waiting for confirmation (not in the balance yet)")}: {s.waiting.map((w) => `${w.description} · ${money(w.amount)}`).join(" · ")}
                        </p>
                    )}
                    {s.lines.length ? (
                        <div className="max-h-[50dvh] overflow-auto rounded-xl border border-gray-200 dark:border-gray-800">
                            <table className="w-full min-w-[560px] text-left text-xs">
                                <thead className="sticky top-0 bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500 dark:bg-gray-900"><tr><th className="px-3 py-2">{t("Date")}</th><th>{t("Description")}</th><th className="text-right">{t("Charged")}</th><th className="text-right">{t("Paid")}</th><th className="px-3 text-right">{t("Balance")}</th></tr></thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {s.lines.map((l, i) => (
                                        <tr key={i}>
                                            <td className="whitespace-nowrap px-3 py-2 text-gray-500">{day(l.date)}</td>
                                            <td className={`py-2 ${KIND_TONE[l.kind]}`}>{l.description}{l.reference && <span className="block font-mono text-[10px] text-gray-400">{l.reference}</span>}</td>
                                            <td className="text-right tabular-nums">{l.charge ? signed(l.charge) : ""}</td>
                                            <td className="text-right tabular-nums">{l.payment ? signed(l.payment) : ""}</td>
                                            <td className="px-3 text-right font-semibold tabular-nums">{signed(l.balance)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : <p className="py-6 text-center text-sm text-gray-500">{t("No payments or fees for this student yet")}</p>}
                    <div className={modalActions}>
                        {!studentId && <button type="button" onClick={() => { setId(null); setResult(null); }} className={secondaryButton}>{t("Another student")}</button>}
                        <button type="button" onClick={print} className={primaryButton}><Printer className="h-4 w-4" /> {t("Print / PDF")}</button>
                    </div>
                </div>
            )}
        </Modal>
    );
};
