import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    Activity, ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, Banknote, BookOpen, CalendarDays,
    Check, CircleDollarSign, ClipboardList, Download, FileSpreadsheet, Filter, History,
    Loader2, Pencil, Plus, Printer, Receipt, Search, Trash2, UserRound, Wallet, X
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { formatPrice } from "../utils/format.js";
import { useT, formatDate } from "../i18n/online.js";
import { FormField, inputClass } from "../online/onlineKit.jsx";
import { Modal, modalActions, primaryButton, secondaryButton } from "../online/teachingKit.jsx";
import { ReasonModal, StudentStatement, printReceipt, somaliDay } from "./financeParts.jsx";

const CATEGORIES = ["tuition", "registration", "admission", "examination", "subscriptions", "course-sale", "donation", "salary", "rent", "utilities", "internet", "materials", "maintenance", "transport", "other"];
const METHODS = ["cash", "bank", "evc", "merchant", "zaad", "sahal", "edahab", "card", "other"];
const CATEGORY_LABEL = { tuition: "Tuition", registration: "Registration", admission: "Admission", examination: "Examination", subscriptions: "Subscriptions", "course-sale": "Course sales", donation: "Donations", salary: "Salaries", refunds: "Refunds", rent: "Rent", utilities: "Utilities", internet: "Internet & technology", materials: "Books & materials", maintenance: "Maintenance", transport: "Transportation", other: "Other" };
const METHOD_LABEL = { cash: "Cash", bank: "Bank transfer", evc: "EVC Plus", merchant: "EVC Merchant", zaad: "Zaad", sahal: "Sahal", edahab: "eDahab", card: "Card", other: "Other" };
// Finance days are Somalia days (UTC+3)
const isoDay = (d) => somaliDay(d);
const money = (n) => formatPrice(Number(n || 0));
const monthName = (v) => formatDate(`${v}-01T00:00:00Z`, { month: "short", timeZone: "UTC" });
const EMPTY_TRANSACTIONS = [];
const download = (filename, content, type) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
};

const Card = ({ children, className = "" }) => <section className={`rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${className}`}>{children}</section>;
const SectionTitle = ({ title, subtitle, action }) => <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>{subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}</div>{action}</div>;

const Metric = ({ icon: Icon, label, value, sub, tone = "blue", change, inverse = false }) => {
    const tones = { blue: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300", violet: "bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300", green: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300", orange: "bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-300", red: "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-300" };
    return <Card className="relative overflow-hidden p-5"><span className={`inline-flex rounded-xl p-2.5 ${tones[tone]}`}><Icon className="h-5 w-5" /></span><p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p><p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">{value}</p><p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">{change != null && <span className={`font-semibold ${(inverse ? change <= 0 : change >= 0) ? "text-emerald-600" : "text-red-500"}`}>{change >= 0 ? "↑" : "↓"} {Math.abs(change)}%</span>}{sub}</p></Card>;
};

const LineChart = ({ data }) => {
    const t = useT();
    const W = 720, H = 250, pad = { l: 48, r: 16, t: 18, b: 32 };
    const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expenses]));
    const x = (i) => data.length <= 1 ? W / 2 : pad.l + i * (W - pad.l - pad.r) / (data.length - 1);
    const y = (n) => H - pad.b - n / max * (H - pad.t - pad.b);
    const line = (key) => data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d[key])}`).join(" ");
    return <div><div className="mb-3 flex gap-4 text-xs"><span className="flex items-center gap-1.5 text-slate-500"><i className="h-2 w-2 rounded-full bg-blue-500" />{t("Income")}</span><span className="flex items-center gap-1.5 text-slate-500"><i className="h-2 w-2 rounded-full bg-rose-400" />{t("Expenses")}</span></div><svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={t("Income and expenses by month")}>
        {[0, .25, .5, .75, 1].map((p) => { const yy = H - pad.b - p * (H - pad.t - pad.b); return <g key={p}><line x1={pad.l} x2={W - pad.r} y1={yy} y2={yy} className="stroke-slate-100 dark:stroke-slate-800" /><text x={pad.l - 8} y={yy + 4} textAnchor="end" className="fill-slate-400 text-[10px]">{money(max * p)}</text></g>; })}
        <path d={line("income")} fill="none" stroke="#3b82f6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d={line("expenses")} fill="none" stroke="#fb7185" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => <g key={d.month}><circle cx={x(i)} cy={y(d.income)} r="4" fill="#3b82f6"><title>{`${d.month}: ${t("Income")} ${money(d.income)}`}</title></circle><circle cx={x(i)} cy={y(d.expenses)} r="4" fill="#fb7185"><title>{`${d.month}: ${t("Expenses")} ${money(d.expenses)}`}</title></circle><text x={x(i)} y={H - 8} textAnchor="middle" className="fill-slate-400 text-[10px]">{monthName(d.month)}</text></g>)}
    </svg></div>;
};

const Donut = ({ values, colors, emptyLabel }) => {
    const t = useT();
    const items = Object.entries(values || {}).filter(([, v]) => Number(v) > 0).sort((a, b) => b[1] - a[1]);
    const total = items.reduce((n, [, v]) => n + Number(v), 0);
    const circumference = 2 * Math.PI * 53;
    const segments = items.map(([key, value], i) => {
        const length = Number(value) / total * circumference;
        const offset = items.slice(0, i).reduce((sum, [, previous]) => sum + Number(previous) / total * circumference, 0);
        return { key, value, i, length, offset };
    });
    return !total ? <div className="flex h-48 items-center justify-center text-sm text-slate-400">{t(emptyLabel)}</div> : <div className="flex flex-col items-center gap-6 sm:flex-row"><svg viewBox="0 0 140 140" className="h-40 w-40 shrink-0 -rotate-90" role="img" aria-label={t("Category breakdown")}><circle cx="70" cy="70" r="53" fill="none" strokeWidth="17" className="stroke-slate-100 dark:stroke-slate-800" />{segments.map(({ key, value, i, length, offset }) => <circle key={key} cx="70" cy="70" r="53" fill="none" stroke={colors[i % colors.length]} strokeWidth="17" strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-offset}><title>{`${t(CATEGORY_LABEL[key] || key)} ${money(value)}`}</title></circle>)}<text x="70" y="68" textAnchor="middle" transform="rotate(90 70 70)" className="fill-slate-900 text-[18px] font-bold dark:fill-white">{money(total)}</text><text x="70" y="84" textAnchor="middle" transform="rotate(90 70 70)" className="fill-slate-400 text-[9px]">{t("Total")}</text></svg><ul className="w-full space-y-2">{items.slice(0, 6).map(([key, v], i) => <li key={key} className="flex items-center gap-2 text-xs"><i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[i % colors.length] }} /><span className="flex-1 text-slate-600 dark:text-slate-300">{t(CATEGORY_LABEL[key] || key)}</span><b className="text-slate-900 dark:text-white">{money(v)}</b></li>)}</ul></div>;
};

const Cashflow = ({ data }) => {
    const t = useT();
    const max = Math.max(1, ...data.map((m) => Math.max(m.income, m.expenses)));
    return <div className="flex h-48 items-end gap-2 sm:gap-4">{data.map((m) => <div key={m.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" title={`${t("Income")} ${money(m.income)} · ${t("Expenses")} ${money(m.expenses)}`}><div className="flex h-[82%] w-full items-end justify-center gap-1"><span className="w-1/3 max-w-5 rounded-t-md bg-gradient-to-t from-blue-600 to-blue-400" style={{ height: `${Math.max(3, m.income / max * 100)}%` }} /><span className="w-1/3 max-w-5 rounded-t-md bg-gradient-to-t from-orange-500 to-amber-300" style={{ height: `${Math.max(3, m.expenses / max * 100)}%` }} /></div><span className="truncate text-[10px] text-slate-400">{monthName(m.month)}</span></div>)}</div>;
};

const TransactionModal = ({ item, onClose, onSaved }) => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [form, setForm] = useState(() => ({ type: item?.type || "expense", category: item?.category || "other", title: item?.title || "", amount: item?.amount ?? "", occurredAt: item?.date ? isoDay(item.date) : isoDay(new Date()), method: item?.method || "cash", description: item?.description || "", reference: item?.reference || "", counterparty: item?.counterparty || "", course: item?.course || "" }));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [duplicate, setDuplicate] = useState("");
    const [reason, setReason] = useState("");
    const change = (key, value) => { setDuplicate(""); setForm((f) => ({ ...f, [key]: value })); };
    // The server warns about an entry that looks already recorded; "Save anyway" sends it again with allowDuplicate
    const save = async (e, allowDuplicate = false) => {
        e?.preventDefault();
        setBusy(true); setError("");
        const res = await AdminRequest(item?._id ? `/finance/transactions/${item._id}` : "/finance/transactions", { method: item?._id ? "PUT" : "POST", body: { ...form, amount: Number(form.amount), occurredAt: form.occurredAt, ...(item?._id && { reason }), ...(allowDuplicate && { allowDuplicate: true }) } });
        setBusy(false);
        if (res.duplicate) return setDuplicate(res.message);
        if (!res.success) return setError(res.message);
        onSaved(); onClose();
    };
    const categories = CATEGORIES.filter((x) => form.type === "income" ? !["salary", "rent", "utilities", "internet", "materials", "maintenance", "transport"].includes(x) : ["salary", "rent", "utilities", "internet", "materials", "maintenance", "transport", "other"].includes(x));
    return (
        <Modal title={t(item?._id ? "Update transaction" : "Record transaction")} subtitle={t(item?._id ? "Edit entry" : "New ledger entry")} Icon={Receipt} onClose={onClose} wide>
            <form onSubmit={save}>
                {/* Income / expense switch */}
                <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-gray-100 p-1 dark:bg-gray-800">
                    {[["income", ArrowDownLeft, "Income", "bg-white text-emerald-700 shadow-sm dark:bg-gray-900 dark:text-emerald-300"], ["expense", ArrowUpRight, "Expense", "bg-white text-rose-700 shadow-sm dark:bg-gray-900 dark:text-rose-300"]].map(([type, TypeIcon, label, on]) => (
                        <button key={type} type="button" aria-pressed={form.type === type}
                            onClick={() => setForm((f) => ({ ...f, type, category: "other" }))}
                            className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${form.type === type ? on : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"}`}>
                            <TypeIcon className="h-4 w-4" /> {t(label)}
                        </button>
                    ))}
                </div>
                {form.type === "income" && <p className="mb-4 rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">{t("Online plan payments, course fees and course purchases are added automatically. Use manual income for receipts outside those systems.")}</p>}
                {form.type === "expense" && form.category === "salary" && <p className="mb-4 rounded-xl border border-amber-100 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">{t("Paid online teacher payroll is already included automatically. Use the payroll page for those salary records.")}</p>}
                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label={t("Category")}><select className={inputClass} value={form.category} onChange={(e) => change("category", e.target.value)}>{categories.map((x) => <option key={x} value={x}>{t(CATEGORY_LABEL[x])}</option>)}</select></FormField>
                    <FormField label={t("Amount (USD)")} required>
                        <span className="relative block">
                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">$</span>
                            <input required type="number" min="0.01" step="0.01" inputMode="decimal" className={`${inputClass} pl-8`} value={form.amount} onChange={(e) => change("amount", e.target.value)} placeholder="0.00" />
                        </span>
                    </FormField>
                    <FormField label={t("Description")} required className="sm:col-span-2"><input required minLength={2} maxLength={120} className={inputClass} value={form.title} onChange={(e) => change("title", e.target.value)} placeholder={t("e.g. Classroom rent")} /></FormField>
                    <FormField label={t("Date")} required><input required type="date" className={inputClass} value={form.occurredAt} onChange={(e) => change("occurredAt", e.target.value)} /></FormField>
                    <FormField label={t("Payment method")}><select className={inputClass} value={form.method} onChange={(e) => change("method", e.target.value)}>{METHODS.map((x) => <option key={x} value={x}>{t(METHOD_LABEL[x])}</option>)}</select></FormField>
                    <FormField label={t("Paid by / received from")}><input className={inputClass} value={form.counterparty} onChange={(e) => change("counterparty", e.target.value)} /></FormField>
                    <FormField label={t("Reference number")}><input className={inputClass} value={form.reference} onChange={(e) => change("reference", e.target.value)} /></FormField>
                    <FormField label={t("Class or course")} className="sm:col-span-2"><input className={inputClass} value={form.course} onChange={(e) => change("course", e.target.value)} /></FormField>
                    <FormField label={t("Notes")} className="sm:col-span-2"><textarea rows={2} className={`${inputClass} resize-y`} value={form.description} onChange={(e) => change("description", e.target.value)} /></FormField>
                    {item?._id && <FormField label={t("Reason for the change")} hint={t("Needed when the amount, date or type changes. Saved in the audit trail.")} className="sm:col-span-2"><input maxLength={300} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} /></FormField>}
                </div>
                {duplicate && <div role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"><p>{t(duplicate)}</p><button type="button" disabled={busy} onClick={(e) => save(e, true)} className="mt-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700">{t("It is a different payment: save anyway")}</button></div>}
                {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">{t(error)}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button disabled={busy} className={primaryButton}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{t("Save transaction")}</button>
                </div>
            </form>
        </Modal>
    );
};

const BalanceModal = ({ balances, onClose, onSaved }) => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [cash, setCash] = useState(balances?.openingCash ?? "");
    const [bank, setBank] = useState(balances?.openingBank ?? "");
    const [asOf, setAsOf] = useState(balances?.asOf ? isoDay(balances.asOf) : isoDay(new Date()));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const submit = async (e) => { e.preventDefault(); setBusy(true); const res = await AdminRequest("/finance/balance", { method: "PUT", body: { cash: Number(cash), bank: Number(bank), asOf } }); setBusy(false); if (!res.success) return setError(res.message); onSaved(); onClose(); };
    const money$ = (value, set) => (
        <span className="relative block">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">$</span>
            <input required min="0" step="0.01" type="number" inputMode="decimal" value={value} onChange={(e) => set(e.target.value)} className={`${inputClass} pl-8`} placeholder="0.00" />
        </span>
    );
    return (
        <Modal title={t("Set opening balances")} subtitle={t("Enter the verified cash and bank balances on a date. Recorded transactions after that date will adjust the live balances.")} Icon={Banknote} onClose={onClose}>
            <form onSubmit={submit}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label={t("Cash balance (USD)")} required>{money$(cash, setCash)}</FormField>
                    <FormField label={t("Bank balance (USD)")} required>{money$(bank, setBank)}</FormField>
                    <FormField label={t("Balance as of")} required className="sm:col-span-2"><input required type="date" max={isoDay(new Date())} value={asOf} onChange={(e) => setAsOf(e.target.value)} className={inputClass} /></FormField>
                </div>
                {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">{t(error)}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button disabled={busy} className={primaryButton}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{busy ? t("Saving…") : t("Save balances")}</button>
                </div>
            </form>
        </Modal>
    );
};

const FeeRecordModal = ({ fee, onClose, onSaved }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [method, setMethod] = useState("cash");
    const [amount, setAmount] = useState(fee.amount);
    const [reference, setReference] = useState("");
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const submit = async (e) => { e.preventDefault(); setBusy(true); const res = await OnlineRequest(`/fees/${fee.applicationId}/record`, { method: "POST", body: { method, amount: Number(amount), reference, note } }); setBusy(false); if (!res.success) return setError(res.message); onSaved(res.message); onClose(); };
    return (
        <Modal title={t("Record student fee")} subtitle={`${fee.studentName} · ${fee.course} · ${money(fee.amount)} ${t("remaining")}`} Icon={Wallet} onClose={onClose}>
            <form onSubmit={submit}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label={t("Amount received (USD)")} required>
                        <span className="relative block">
                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">$</span>
                            <input required type="number" min="0.01" max={fee.amount} step="0.01" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${inputClass} pl-8`} />
                        </span>
                    </FormField>
                    <FormField label={t("Method")}><select value={method} onChange={(e) => setMethod(e.target.value)} className={inputClass}>{["cash", "bank", "evc", "merchant", "zaad", "sahal", "edahab"].map((m) => <option key={m} value={m}>{t(METHOD_LABEL[m])}</option>)}</select></FormField>
                    <FormField label={t("Reference")} className="sm:col-span-2"><input value={reference} onChange={(e) => setReference(e.target.value)} className={inputClass} /></FormField>
                    <FormField label={t("Note")} className="sm:col-span-2"><input value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} /></FormField>
                </div>
                {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">{t(error)}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button disabled={busy} className={primaryButton}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{busy ? t("Saving…") : t("Record payment")}</button>
                </div>
            </form>
        </Modal>
    );
};

const AdminFinanceReport = () => {
    const t = useT();
    const { AdminRequest, OnlineRequest } = useApi();
    const [data, setData] = useState(null);
    const [loadedQuery, setLoadedQuery] = useState(null);
    const [payroll, setPayroll] = useState(null);
    const [audit, setAudit] = useState(null);
    const [tab, setTab] = useState("overview");
    const [search, setSearch] = useState("");
    const [typeFilter, setTypeFilter] = useState("all");
    const [feeFilter, setFeeFilter] = useState("all");
    const [modal, setModal] = useState(null);
    const [balanceModal, setBalanceModal] = useState(false);
    const [feeModal, setFeeModal] = useState(null);
    const [message, setMessage] = useState("");
    const [deleting, setDeleting] = useState(null);
    const [statement, setStatement] = useState(null);     // { id } of a student, or {} to search for one
    const [auditPage, setAuditPage] = useState({ page: 1, pages: 1 });
    const now = new Date();
    // default period: the first day of the Somalia month five months ago → today
    const [from, setFrom] = useState(() => { const [y, m] = isoDay(now).split("-").map(Number); return new Date(Date.UTC(y, m - 6, 1)).toISOString().slice(0, 10); });
    const [to, setTo] = useState(isoDay(now));
    const query = `?from=${from}&to=${to}`;
    const fetchReport = useCallback(() => Promise.all([AdminRequest(`/finance${query}`, { method: "GET" }), OnlineRequest(`/teacher-payments?month=${to.slice(0, 7)}`, { method: "GET" })]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query, to]);
    const load = useCallback(async () => {
        const [report, pay] = await fetchReport();
        setData(report.success ? report.data : { error: report.message });
        setLoadedQuery(query);
        setPayroll(pay.success ? pay : { error: pay.message });
    }, [fetchReport, query]);
    useEffect(() => {
        let active = true;
        fetchReport().then(([report, pay]) => {
            if (!active) return;
            setData(report.success ? report.data : { error: report.message });
            setLoadedQuery(query);
            setPayroll(pay.success ? pay : { error: pay.message });
        });
        return () => { active = false; };
    }, [fetchReport, query]);
    const loadAudit = useCallback((page = 1) => AdminRequest(`/finance/audit?page=${page}`, { method: "GET" }).then((r) => {
        setAudit((list) => (page === 1 ? (r.success ? r.data : []) : [...(list || []), ...(r.success ? r.data : [])]));
        if (r.success) setAuditPage({ page: r.page, pages: r.pages });
    }), [AdminRequest]);
    useEffect(() => { if (tab === "audit" && !audit) loadAudit(1); }, [tab, audit, loadAudit]);

    const transactions = data?.transactions || EMPTY_TRANSACTIONS;
    const visibleTx = useMemo(() => transactions.filter((x) => (typeFilter === "all" || x.type === typeFilter) && (!search || `${x.title} ${x.counterparty || ""} ${x.reference || ""} ${x.receiptNo || ""} ${x.category}`.toLowerCase().includes(search.toLowerCase()))), [transactions, typeFilter, search]);
    const feeRows = useMemo(() => (data?.outstandingFees || []).filter((x) => {
        const late = x.dueAt && new Date(x.dueAt) < new Date() && x.status !== "pending";
        const partial = x.paid > 0 && x.amount > 0;
        const statusMatch = feeFilter === "all" || (feeFilter === "overdue" ? late : feeFilter === "pending" ? x.status === "pending" : feeFilter === "partial" ? partial : !late && !partial && x.status !== "pending");
        return statusMatch && (!search || `${x.studentName} ${x.studentId} ${x.course}`.toLowerCase().includes(search.toLowerCase()));
    }), [data, search, feeFilter]);
    const monthChanges = data?.monthly || [];
    const changePct = (key) => { if (monthChanges.length < 2) return null; const previous = monthChanges.at(-2)[key]; const current = monthChanges.at(-1)[key]; return previous ? Math.round((current - previous) / previous * 100) : null; };
    const outstandingByCourse = Object.entries(feeRows.reduce((acc, x) => { acc[x.course] = (acc[x.course] || 0) + x.amount; return acc; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const exportRows = visibleTx.map((x) => ({ receipt: x.receiptNo || "", date: x.date ? isoDay(x.date) : "", type: x.type, category: CATEGORY_LABEL[x.category] || x.category, description: x.title, amount: x.amount, method: METHOD_LABEL[x.method] || x.method, counterparty: x.counterparty || "", reference: x.reference || "" }));
    const spreadsheetSafe = (v) => /^[=+\-@]/.test(String(v ?? "")) ? `'${v}` : v;
    const exportCSV = () => { const keys = Object.keys(exportRows[0] || { receipt: "", date: "", type: "", category: "", description: "", amount: "", method: "", counterparty: "", reference: "" }); const esc = (v) => `"${String(spreadsheetSafe(v) ?? "").replaceAll('"', '""')}"`; download(`samaale-finance-${from}-${to}.csv`, [keys.join(","), ...exportRows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\r\n"), "text/csv;charset=utf-8"); };
    const exportExcel = () => { const keys = Object.keys(exportRows[0] || { receipt: "", date: "", type: "", category: "", description: "", amount: "", method: "", counterparty: "", reference: "" }); const esc = (v) => String(spreadsheetSafe(v) ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;"); const html = `<html><meta charset="utf-8"><table><thead><tr>${keys.map((k) => `<th>${esc(k)}</th>`).join("")}</tr></thead><tbody>${exportRows.map((r) => `<tr>${keys.map((k) => `<td>${esc(r[k])}</td>`).join("")}</tr>`).join("")}</tbody></table></html>`; download(`samaale-finance-${from}-${to}.xls`, html, "application/vnd.ms-excel;charset=utf-8"); };
    const removeTx = (tx) => setDeleting(tx);
    const confirmRemove = async (reason) => {
        const res = await AdminRequest(`/finance/transactions/${deleting._id}`, { method: "DELETE", body: { reason } });
        if (!res.success) return res;
        setDeleting(null); setMessage(res.message); setAudit(null); load();
        return res;
    };
    const printSalary = (r) => printReceipt({ type: "expense", receiptTitle: "Salary payslip", receiptNo: r.payment?._id ? `SAL-${String(r.payment._id).slice(-8).toUpperCase()}` : "", title: `Salary · ${r.month}`, amount: r.amount, date: r.payment?.paidAt, method: r.payment?.method, reference: r.payment?.reference, counterparty: r.teacher.fullName });

    if (!data || loadedQuery !== query) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-blue-500" /></div>;
    const totals = data.totals || {};
    const collectionTotal = (data.feeCollection?.collected || 0) + (data.feeCollection?.outstanding || 0);
    const collectionPercent = collectionTotal ? Math.round(data.feeCollection.collected / collectionTotal * 100) : 0;
    const nav = [["overview", Activity], ["transactions", Receipt], ["fees", BookOpen], ["payroll", Wallet], ["audit", History]];

    return <Page>
        <div className="overflow-hidden rounded-[28px] bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 text-white shadow-xl"><div className="relative px-5 py-7 sm:px-8 sm:py-9"><div aria-hidden className="absolute -right-12 -top-24 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" /><div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><div><Link to="/admin/dashboard" className="inline-flex items-center gap-1 text-sm text-blue-200 hover:text-white"><ArrowLeft className="h-4 w-4" /> {t("Admin dashboard")}</Link><p className="mt-5 text-xs font-bold uppercase tracking-[.24em] text-cyan-300">Samaale Academy · Finance</p><h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{t("Finance management")}</h1><p className="mt-2 max-w-xl text-sm text-blue-100/70">{t("A clear view of recorded academy income, expenses, fees and payroll.")}</p></div><div className="flex flex-wrap gap-2"><button onClick={exportCSV} className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm font-bold hover:bg-white/15"><Download className="h-4 w-4" /> CSV</button><button onClick={exportExcel} className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm font-bold hover:bg-white/15"><FileSpreadsheet className="h-4 w-4" /> Excel</button><button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 hover:bg-blue-50"><Printer className="h-4 w-4" /> {t("Print / PDF")}</button></div></div>
        <div className="relative mt-7 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[.07] p-3 sm:flex-row sm:items-center"><span className="inline-flex items-center gap-2 px-2 text-sm font-semibold text-blue-100"><CalendarDays className="h-4 w-4" />{t("Report period")}</span><label className="flex items-center gap-2 rounded-xl bg-black/15 px-3 py-2 text-xs text-blue-100">{t("From")}<input aria-label={t("From")} type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="bg-transparent text-white outline-none [color-scheme:dark]" /></label><label className="flex items-center gap-2 rounded-xl bg-black/15 px-3 py-2 text-xs text-blue-100">{t("To")}<input aria-label={t("To")} type="date" value={to} min={from} max={isoDay(now)} onChange={(e) => setTo(e.target.value)} className="bg-transparent text-white outline-none [color-scheme:dark]" /></label><div className="sm:ml-auto flex gap-2"><button onClick={() => setModal({ type: "income" })} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-2 text-xs font-extrabold text-emerald-950 hover:bg-emerald-300"><Plus className="h-4 w-4" /> {t("Record income")}</button><button onClick={() => setModal({ type: "expense" })} className="inline-flex items-center gap-1.5 rounded-xl bg-orange-300 px-3 py-2 text-xs font-extrabold text-orange-950 hover:bg-orange-200"><Plus className="h-4 w-4" /> {t("Add expense")}</button></div></div>
        </div></div>

        <nav className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">{nav.map(([id, Icon]) => <button key={id} onClick={() => setTab(id)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${tab === id ? "bg-slate-900 text-white shadow dark:bg-white dark:text-slate-900" : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"}`}><Icon className="h-4 w-4" />{t(id[0].toUpperCase() + id.slice(1))}</button>)}</nav>
        {message && <div role="status" className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"><span className="flex items-center gap-2"><Check className="h-4 w-4" />{t(message)}</span><button onClick={() => setMessage("")} aria-label={t("Close")}><X className="h-4 w-4" /></button></div>}
        {data.error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{t(data.error)}</div>}

        {tab === "overview" && <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6"><Metric icon={ArrowDownLeft} label={t("Total income")} value={money(totals.income)} sub={t("for selected period")} change={changePct("income")} tone="green" /><Metric icon={ArrowUpRight} label={t("Total expenses")} value={money(totals.expenses)} sub={t("recorded outflow")} change={changePct("expenses")} tone="orange" inverse /><Metric icon={CircleDollarSign} label={t("Net surplus / deficit")} value={money(totals.net)} sub={totals.net < 0 ? t("Deficit") : t("Surplus")} tone={totals.net < 0 ? "red" : "violet"} /><Metric icon={Banknote} label={t("Cash balance")} value={totals.cashBalance == null ? t("Not set") : money(totals.cashBalance)} sub={totals.balanceAsOf ? `${t("As of")} ${formatDate(totals.balanceAsOf, { day: true, month: "short", year: true })}` : t("Set verified opening balances")} tone="blue" /><Metric icon={Wallet} label={t("Bank balance")} value={totals.bankBalance == null ? t("Not set") : money(totals.bankBalance)} sub={t("Recorded bank movements")} tone="violet" /><Metric icon={ClipboardList} label={t("Outstanding student fees")} value={money(totals.outstandingFees)} sub={t("Current online course fees due")} tone="red" /></div>
            <div className="-mt-4 flex justify-end"><button onClick={() => setBalanceModal(true)} className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline"><Pencil className="h-3.5 w-3.5" />{t(data.balances ? "Update opening balances" : "Set opening balances")}</button></div>

            <div className="grid gap-5 xl:grid-cols-5"><Card className="p-5 sm:p-6 xl:col-span-3"><SectionTitle title={t("Income vs expenses")} subtitle={t("Monthly amounts from recorded transactions")} /><LineChart data={monthChanges} /></Card><Card className="p-5 sm:p-6 xl:col-span-2"><SectionTitle title={t("Income breakdown")} subtitle={t("By transaction category")} /><Donut values={data.incomeBreakdown} colors={["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#06b6d4", "#ec4899", "#6366f1"]} emptyLabel="No income for this period" /></Card></div>
            <div className="grid gap-5 xl:grid-cols-3"><Card className="p-5 sm:p-6"><SectionTitle title={t("Expense breakdown")} subtitle={t("Recorded expenses by category")} /><Donut values={data.expenseBreakdown} colors={["#f97316", "#ef4444", "#8b5cf6", "#eab308", "#06b6d4", "#64748b"]} emptyLabel="No expenses recorded" /></Card><Card className="p-5 sm:p-6"><SectionTitle title={t("Monthly cash flow")} subtitle={t("Recorded income and outflow")} /><Cashflow data={monthChanges} /><div className="mt-3 flex gap-4 text-[11px] text-slate-500"><span className="flex items-center gap-1"><i className="h-2 w-2 rounded bg-blue-500" />{t("Income")}</span><span className="flex items-center gap-1"><i className="h-2 w-2 rounded bg-orange-400" />{t("Expenses")}</span></div></Card><Card className="p-5 sm:p-6"><SectionTitle title={t("Student fee collection")} subtitle={t("Collected compared with currently due fees")} /><div className="flex items-center gap-4"><div className="relative grid h-28 w-28 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#10b981 ${collectionPercent}%, #e2e8f0 ${collectionPercent}% 100%)` }}><div className="grid h-[82px] w-[82px] place-items-center rounded-full bg-white text-center dark:bg-slate-900"><b className="text-xl text-slate-900 dark:text-white">{collectionPercent}%</b></div></div><div className="min-w-0 space-y-2 text-xs"><p className="text-slate-500">{t("Collected")}<b className="block text-sm text-emerald-600">{money(data.feeCollection?.collected)}</b></p><p className="text-slate-500">{t("Outstanding")}<b className="block text-sm text-orange-600">{money(data.feeCollection?.outstanding)}</b></p></div></div></Card></div>
            <div className="grid gap-5 lg:grid-cols-2"><Card className="p-5 sm:p-6"><SectionTitle title={t("Outstanding fees by course")} subtitle={t("Students with an unpaid or pending current course fee")} action={<button onClick={() => setTab("fees")} className="text-xs font-bold text-blue-600">{t("View students")} →</button>} />{outstandingByCourse.length ? <ul className="space-y-3">{outstandingByCourse.map(([label, value]) => { const max = Math.max(...outstandingByCourse.map((x) => x[1]), 1); return <li key={label}><div className="mb-1 flex justify-between gap-2 text-xs"><span className="truncate text-slate-600 dark:text-slate-300">{label}</span><b className="text-slate-900 dark:text-white">{money(value)}</b></div><div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500" style={{ width: `${value / max * 100}%` }} /></div></li>; })}</ul> : <p className="py-5 sm:py-8 text-center text-sm text-slate-400">{t("No outstanding fees")}</p>}</Card><Card className="p-5 sm:p-6"><SectionTitle title={t("Payroll this month")} subtitle={payroll?.month || ""} action={<Link to="/online/payments" className="text-xs font-bold text-blue-600">{t("Manage payroll")} →</Link>} />{payroll?.summary ? <div className="grid grid-cols-3 gap-3"><div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60"><p className="text-xs text-slate-500">{t("Total")}</p><b className="mt-1 block text-lg text-slate-900 dark:text-white">{money(payroll.summary.total)}</b></div><div className="rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-950/30"><p className="text-xs text-emerald-700">{t("Paid")}</p><b className="mt-1 block text-lg text-emerald-800 dark:text-emerald-300">{money(payroll.summary.paid)}</b></div><div className="rounded-2xl bg-orange-50 p-4 dark:bg-orange-950/30"><p className="text-xs text-orange-700">{t("Unpaid")}</p><b className="mt-1 block text-lg text-orange-800 dark:text-orange-300">{money(payroll.summary.outstanding)}</b></div></div> : <p className="text-sm text-slate-400">{t(payroll?.error || "Payroll data is unavailable")}</p>}</Card></div>
            <div className="grid gap-5 xl:grid-cols-3"><Card className="p-5 sm:p-6 xl:col-span-2"><SectionTitle title={t("Profit & loss statement")} subtitle={`${from} – ${to}`} /><div className="overflow-x-auto"><table className="w-full min-w-[500px] text-left text-sm"><thead className="text-xs uppercase tracking-wide text-slate-400"><tr><th className="py-3">{t("Month")}</th><th>{t("Income")}</th><th>{t("Expenses")}</th><th>{t("Net result")}</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{monthChanges.map((m) => <tr key={m.month}><td className="py-3 font-semibold text-slate-700 dark:text-slate-200">{formatDate(`${m.month}-01T00:00:00Z`, { month: "long", year: "numeric", timeZone: "UTC" })}</td><td className="font-semibold text-emerald-600">{money(m.income)}</td><td className="font-semibold text-orange-600">{money(m.expenses)}</td><td className="font-extrabold text-slate-900 dark:text-white">{money(m.income - m.expenses)}</td></tr>)}</tbody></table></div></Card><Card className="p-5 sm:p-6"><SectionTitle title={t("Tracked assets & liabilities")} subtitle={t("Known system balances only")} /><dl className="space-y-3 text-sm"><div className="flex justify-between gap-3"><dt className="text-slate-500">{t("Cash")}</dt><dd className="font-bold">{totals.cashBalance == null ? t("Not configured") : money(totals.cashBalance)}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">{t("Bank")}</dt><dd className="font-bold">{totals.bankBalance == null ? t("Not configured") : money(totals.bankBalance)}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">{t("Student fees receivable")}</dt><dd className="font-bold">{money(totals.outstandingFees)}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">{t("Unpaid online payroll")}</dt><dd className="font-bold">{money(payroll?.summary?.outstanding)}</dd></div></dl><dl className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800"><div className="flex justify-between gap-3"><dt className="text-slate-500">{t("Refunds given in this period")}</dt><dd className="font-bold text-orange-600">{money(totals.refunds)}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">{t("Fees waived (scholarships)")}</dt><dd className="font-bold text-violet-600">{money(totals.waived)}{totals.waivedCount ? ` · ${totals.waivedCount}` : ""}</dd></div></dl><p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">{t("This is not a complete balance sheet. Other assets, loans and obligations are not recorded in the academy system.")}</p></Card></div>
            <TransactionsTable rows={transactions.slice(0, 8)} onEdit={setModal} onDelete={removeTx} onPrint={printReceipt} title={t("Recent transactions")} subtitle={t("Most recent recorded income and outflow")} footer={<button onClick={() => setTab("transactions")} className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-blue-600">{t("All transactions")} <ArrowRight className="h-4 w-4" /></button>} />
        </>}

        {tab === "transactions" && <Card className="p-5 sm:p-6"><SectionTitle title={t("Transaction history")} subtitle={t("Recorded income, payments and expenses · Select a row receipt to print")} action={<div className="flex gap-2"><button onClick={exportCSV} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-700">CSV</button><button onClick={exportExcel} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-700">Excel</button></div>} /><div className="mb-4 flex flex-col gap-2 sm:flex-row"><label className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Search name, description or reference")} className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950" /></label><label className="relative"><Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm dark:border-slate-700 dark:bg-slate-950"><option value="all">{t("All types")}</option><option value="income">{t("Income")}</option><option value="expense">{t("Expenses")}</option></select></label></div><TransactionsTable rows={visibleTx} onEdit={setModal} onDelete={removeTx} onPrint={printReceipt} /></Card>}

        {tab === "fees" && <Card className="p-5 sm:p-6"><SectionTitle title={t("Student fees & payments")} subtitle={t("Current fee balances for enrolled online students. Confirmed payment history appears in transactions.")} action={<div className="flex flex-wrap gap-2"><button onClick={() => setStatement({})} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold dark:border-slate-700"><UserRound className="h-4 w-4" />{t("Student statement")}</button><Link to="/online/fees" className="rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white">{t("Review submitted payments")}</Link></div>} />{data.aging && <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">{[["current", "Not yet due", "bg-blue-50 text-blue-800 dark:bg-blue-950/30 dark:text-blue-200"], ["1-30", "1–30 days late", "bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200"], ["31-60", "31–60 days late", "bg-orange-50 text-orange-800 dark:bg-orange-950/30 dark:text-orange-200"], ["61-90", "61–90 days late", "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"], ["90+", "Over 90 days late", "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-200"]].map(([key, label, tone]) => <div key={key} className={`rounded-xl p-3 ${tone}`}><p className="text-[11px] font-semibold">{t(label)}</p><b className="text-base">{money(data.aging[key])}</b></div>)}</div>}<div className="mb-4 flex flex-col gap-2 sm:flex-row"><label className="relative block max-w-lg flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Search student, ID or course")} className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950" /></label><select aria-label={t("Filter fee status")} value={feeFilter} onChange={(e) => setFeeFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"><option value="all">{t("All fee statuses")}</option><option value="unpaid">{t("Unpaid")}</option><option value="partial">{t("Partial")}</option><option value="pending">{t("Payment submitted")}</option><option value="overdue">{t("Overdue")}</option></select></div><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead className="text-xs uppercase tracking-wide text-slate-400"><tr><th className="py-3">{t("Student")}</th><th>{t("Student ID")}</th><th>{t("Course")}</th><th>{t("Due date")}</th><th>{t("Balance")}</th><th>{t("Status")}</th><th>{t("Action")}</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{feeRows.map((f) => <tr key={f.applicationId}><td className="py-3 font-semibold text-slate-900 dark:text-white">{f.studentName}</td><td className="font-mono text-xs text-slate-500">{f.studentId}</td><td className="text-slate-600 dark:text-slate-300">{f.course}</td><td className="text-slate-500">{f.dueAt ? formatDate(f.dueAt, { day: true, month: "short", year: true }) : "—"}</td><td className="font-bold text-slate-900 dark:text-white">{money(f.amount)}{f.daysOverdue > 0 && <span className="block text-[10px] font-semibold text-red-500">{t("{{n}} days late", { n: f.daysOverdue })}</span>}</td><td><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${f.status === "pending" ? "bg-amber-100 text-amber-800" : f.paid > 0 ? "bg-violet-100 text-violet-800" : f.dueAt && new Date(f.dueAt) < new Date() ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>{t(f.status === "pending" ? "Payment submitted" : f.paid > 0 ? "Partial" : f.dueAt && new Date(f.dueAt) < new Date() ? "Overdue" : "Unpaid")}</span></td><td><div className="flex gap-1.5"><button onClick={() => setFeeModal(f)} className="whitespace-nowrap rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50">{t("Record payment")}</button>{f.studentUserId && <button onClick={() => setStatement({ id: f.studentUserId })} title={t("Student statement")} className="rounded-lg border border-slate-200 px-2 py-1.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><UserRound className="h-3.5 w-3.5" /></button>}</div></td></tr>)}</tbody></table>{!feeRows.length && <EmptyState Icon={Receipt} title={t("No outstanding student fees")} />}</div></Card>}

        {tab === "payroll" && <Card className="p-5 sm:p-6"><SectionTitle title={t("Salaries & payroll")} subtitle={t("Online teacher salary records and payment dates") } action={<Link to="/online/payments" className="rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white">{t("Open payroll")}</Link>} />{payroll?.data?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="text-xs uppercase tracking-wide text-slate-400"><tr><th className="py-3">{t("Employee")}</th><th>{t("Employee ID")}</th><th>{t("Basic salary")}</th><th>{t("Net amount")}</th><th>{t("Payment date")}</th><th>{t("Status")}</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{payroll.data.map((r) => <tr key={r.teacher._id}><td className="py-3 font-semibold text-slate-900 dark:text-white">{r.teacher.fullName}{r.status === "paid" && <button onClick={() => printSalary(r)} className="ml-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-blue-600 hover:bg-blue-50"><Printer className="h-3 w-3" />{t("Payslip")}</button>}</td><td className="font-mono text-xs">{r.teacher.teacher?.employeeId || "—"}</td><td>{money(r.salary)}</td><td className="font-bold">{money(r.amount)}</td><td>{r.payment?.paidAt ? formatDate(r.payment.paidAt, { day: true, month: "short", year: true }) : "—"}</td><td className="capitalize">{t(r.status)}</td></tr>)}</tbody></table></div> : <EmptyState Icon={Wallet} title={t("No payroll records")} text={t(payroll?.error || "Payroll has not been prepared yet.")} />}</Card>}

        {tab === "audit" && <Card className="p-5 sm:p-6"><SectionTitle title={t("Finance audit trail")} subtitle={t("Income, expense, fee and payroll changes show the admin account, time and before / after values.")} action={<button onClick={() => { setAudit(null); }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-700">{t("Refresh")}</button>} />{!audit ? <div className="flex justify-center py-8 sm:py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div> : audit.length ? <div className="space-y-3">{audit.map((a) => <div key={a._id} className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60"><div className="flex flex-col gap-2 sm:flex-row sm:items-center"><span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase ${a.action === "deleted" ? "bg-red-100 text-red-700" : a.action === "created" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}>{t(a.action)}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-900 dark:text-white">{a.after?.title || a.before?.title || a.after?.course || t("Transaction")}</p><p className="text-xs text-slate-500">{a.actor?.fullName || a.actor?.firstName || t("Admin")} · {formatDate(a.createdAt, { day: true, month: "short", year: true, time: true })}</p></div>{a.after?.amount != null && <b>{money(a.after.amount)}</b>}</div>{a.reason && <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300"><b>{t("Reason")}:</b> {a.reason}</p>}<details className="mt-2 text-xs"><summary className="w-fit cursor-pointer font-semibold text-blue-600">{t("View before / after values")}</summary><pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-white p-3 text-[10px] text-slate-600 dark:bg-slate-950 dark:text-slate-300">{JSON.stringify({ before: a.before || null, after: a.after || null }, null, 2)}</pre></details></div>)}{auditPage.page < auditPage.pages && <button onClick={() => loadAudit(auditPage.page + 1)} className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-blue-600 dark:border-slate-700">{t("Show older changes")}</button>}</div> : <EmptyState Icon={History} title={t("No finance changes recorded yet")} />}</Card>}

        {modal && <TransactionModal item={modal} onClose={() => setModal(null)} onSaved={() => { setMessage(t("Transaction saved. Reports updated.")); setAudit(null); load(); }} />}
        {balanceModal && <BalanceModal balances={data.balances} onClose={() => setBalanceModal(false)} onSaved={() => { setMessage(t("Opening balances updated")); setAudit(null); load(); }} />}
        {deleting && <ReasonModal title={t("Delete this transaction")} text={`${deleting.title} · ${money(deleting.amount)}. ${t("The entry is removed from the reports; the audit trail keeps it.")}`} confirmLabel={t("Delete")} onClose={() => setDeleting(null)} onSubmit={confirmRemove} />}
        {statement && <StudentStatement studentId={statement.id} onClose={() => setStatement(null)} />}
        {feeModal && <FeeRecordModal fee={feeModal} onClose={() => setFeeModal(null)} onSaved={(text) => { setMessage(t(text)); setAudit(null); load(); }} />}
    </Page>;
};

const TransactionsTable = ({ rows, onEdit, onDelete, onPrint, title, subtitle, footer }) => {
    const t = useT();
    return <Card className="p-5 sm:p-6">{title && <SectionTitle title={title} subtitle={subtitle} />} {!rows.length ? <EmptyState Icon={Receipt} title={t("No transactions in this period")} text={t("Recorded payments and expenses will appear here.")} /> : <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm"><thead className="text-xs uppercase tracking-wide text-slate-400"><tr><th className="py-3">{t("Description")}</th><th>{t("Category")}</th><th>{t("Date")}</th><th>{t("Method")}</th><th>{t("Amount")}</th><th className="text-right">{t("Actions")}</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{rows.map((x) => <tr key={`${x.source}-${x._id}`}><td className="py-3"><span className="block font-semibold text-slate-900 dark:text-white">{x.title}</span>{x.counterparty && <span className="text-xs text-slate-500">{x.counterparty}</span>}{x.receiptNo && <span className="block font-mono text-[10px] text-slate-400">{x.receiptNo}</span>}</td><td><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{t(CATEGORY_LABEL[x.category] || x.category)}</span></td><td className="text-slate-500">{x.date ? formatDate(x.date, { day: true, month: "short", year: true }) : "—"}</td><td className="text-slate-500">{t(METHOD_LABEL[x.method] || x.method || "—")}</td><td className={`font-extrabold ${x.type === "income" ? "text-emerald-600" : "text-orange-600"}`}>{x.type === "income" ? "+" : "−"}{money(x.amount)}</td><td><div className="flex justify-end gap-1"><button title={t("Print receipt / voucher")} onClick={() => onPrint(x)} className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600"><Printer className="h-4 w-4" /></button>{x.source === "manual" && <><button title={t("Edit")} onClick={() => onEdit(x)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"><Pencil className="h-4 w-4" /></button><button title={t("Delete")} onClick={() => onDelete(x)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button></>}</div></td></tr>)}</tbody></table></div>}{footer}</Card>;
};

export default AdminFinanceReport;
