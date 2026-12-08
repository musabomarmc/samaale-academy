import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    AlertTriangle, ArrowLeft, Check, CheckCircle2, Clock, Copy, CreditCard, Loader2, Lock, MessageSquareText, MonitorPlay, Smartphone, Undo2
} from "lucide-react";
import { BsWhatsapp } from "react-icons/bs";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import { Page } from "../components/DashboardKit.jsx";
import { FEE_METHODS, FormField, ScheduleLine, inputClass, monthLabel } from "./onlineKit.jsx";
import PriceTag from "../components/PriceTag.jsx";
import { money, primaryButton, secondaryButton } from "./teachingKit.jsx";
import { parsePaymentSms, somaliMoment, localNumber, normalizeNumber, formatSomaliTime } from "../utils/paymentSms.js";
import { whatsappLink } from "../config/site.js";
import { useT, quiet } from "../i18n/online.js";

const somaliToday = () => new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
// The time now in Somalia, "HH:MM:SS" (for the payment time field)
const somaliNow = () => new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(11, 19);

const CopyButton = ({ text }) => {
    const t = useT();
    const [copied, setCopied] = useState(false);
    return (
        <button type="button" aria-label={t("Copy {{text}}", { text })}
            onClick={() => navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200">
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
        </button>
    );
};

// "$50 from +252 61 234 5678 on 4 Oct 2026, 17:02"
const claimLine = (p) => [p?.amountPaid != null && money(p.amountPaid), p?.phone && `+252 ${p.phone}`, p?.paidAt && formatSomaliTime(p.paidAt)].filter(Boolean).join(" · ");

// Online → My applications → Pay the course fee (students). Mobile money is confirmed by an admin; cards by WaafiPay.
const PayCourseFee = () => {
    const t = useT();
    const { applicationId } = useParams();
    const { user, OnlineRequest } = useApi();
    const [data, setData] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [method, setMethod] = useState("");
    const [form, setForm] = useState({ phone: "", sms: "", amount: "", date: "", time: "", reference: "" });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const live = useLiveRound();

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/fees/${applicationId}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) {
                // the admin decided: "Payment submitted" no longer applies
                if (data && res.data.fee?.status !== data.fee?.status) setNotice("");
                setData(res.data);
                setLoadError("");
                // Most students pay the full amount just before filling this in: start from that (a pasted SMS overwrites it)
                const due = res.data.fee?.remaining ?? res.data.fee?.amount;
                setForm((f) => ({ ...f, phone: f.phone || res.data.phone || user?.phone || "", amount: f.amount || (due > 0 ? String(due) : ""), date: f.date || somaliToday(), time: f.time || somaliNow() }));
            }
            else if (!data) setLoadError(res.message);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [applicationId, live]);

    if (loadError) return <Page><p className="text-gray-600 dark:text-gray-400">{loadError} <Link to="/online/my-applications" className="text-blue-600 underline">{t("My applications")}</Link></p></Page>;
    if (!data) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    const { fee, course } = data;
    const payAmount = fee?.remaining ?? fee?.amount ?? 0;
    const set = (patch) => setForm((f) => ({ ...f, ...patch }));
    const methods = data.paymentMethods.length ? data.paymentMethods : Object.entries(FEE_METHODS).filter(([id]) => !["card", "cash", "bank"].includes(id)).map(([id, name]) => ({ id, name, number: "" }));
    const chosen = methods.find((m) => m.id === method);
    const read = form.sms.trim() ? parsePaymentSms(form.sms) : null;
    const byRecipient = (found) => found?.recipient && methods.find((m) => m.number && normalizeNumber(m.number) === found.recipient);
    const smsMethod = byRecipient(read) || (read?.method && methods.find((m) => m.id === read.method));
    const ourNumber = normalizeNumber((smsMethod || chosen)?.number || "");
    const warnings = read ? [
        read.recipient && ourNumber && read.recipient !== ourNumber &&
            t("This SMS shows money sent to {{to}}, but our {{name}} number is {{ours}}. Please check you sent it to the right number.", { to: read.recipient, name: (smsMethod || chosen).name, ours: ourNumber }),
        read.amount != null && fee && read.amount < payAmount && t("This SMS shows {{sent}}, but the remaining fee is {{fee}}.", { sent: money(read.amount), fee: money(payAmount) })
    ].filter(Boolean) : [];

    const pasteSms = (text) => {
        const found = parsePaymentSms(text);
        const matched = byRecipient(found);
        if (matched) setMethod(matched.id);
        else if (found.method) setMethod(found.method);
        set({ sms: text, ...(found.amount != null && { amount: String(found.amount) }), ...(found.date && { date: found.date }), ...(found.time && { time: found.time }) });
    };

    const payByCard = async () => {
        setBusy(true);
        const res = await OnlineRequest(`/fees/${applicationId}/card`, { body: {} });
        if (res.success) return window.location.assign(res.data.hppUrl);
        setBusy(false);
        setError(res.message);
    };

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        if (method === "card") return payByCard();
        if (!method) return setError(t("Choose how you paid."));
        if (!localNumber(form.phone)) return setError(t("Enter the 9-digit number you paid from, for example 61 234 5678."));
        if (!(Number(form.amount) > 0)) return setError(t("Enter the amount you sent."));
        const paidAt = somaliMoment(form.date, form.time);
        if (!paidAt) return setError(t("Enter the date and time of your payment, as shown in the SMS."));
        setBusy(true);
        const res = await OnlineRequest(`/fees/${applicationId}/pay`, { body: { method, phone: form.phone, amountPaid: Number(form.amount), paidAt: paidAt.toISOString(), smsText: form.sms, transactionId: form.reference } });
        setBusy(false);
        if (!res.success) return setError(res.message);
        setData({ ...data, fee: res.data });
        setNotice(res.message);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const withdraw = async () => {
        const res = await OnlineRequest(`/fees/${applicationId}/pay`, { method: "DELETE" });
        if (res.success) setData({ ...data, fee: res.data });
        setNotice(res.message);
    };

    const settled = !fee || ["paid", "waived", "none"].includes(fee.status);

    return (
        <Page>
            <Link to="/online/my-applications" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {t("My applications")}</Link>

            <div className="grid items-start gap-6 lg:grid-cols-5">
                <aside className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 text-white lg:col-span-2">
                    <div aria-hidden className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-500/20 blur-3xl" />
                    <p className="relative text-sm text-blue-200/80">{t("Monthly course fee")}</p>
                    <h1 className="relative mt-1 text-2xl font-extrabold">{quiet(course.title)}</h1>
                    {fee ? <PriceTag amount={fee.amount} size="xl" tone="white" caption={monthLabel(fee.period) || t("per month")} className="relative mt-4" /> : <p className="relative mt-4 text-4xl font-extrabold">—</p>}
                    {fee?.paidAmount > 0 && payAmount > 0 && <p className="relative mt-2 text-sm text-blue-100">{t("{{paid}} paid · {{remaining}} remaining", { paid: money(fee.paidAmount), remaining: money(payAmount) })}</p>}
                    <p className="relative text-sm text-blue-100/70">{t("Application {{code}}", { code: data.code })}</p>
                    <div className="relative mt-5 text-blue-50 [&_span]:text-blue-100/90"><ScheduleLine schedule={course.schedule} /></div>
                    <p className="relative mt-6 flex gap-2 rounded-2xl bg-white/10 p-3 text-xs text-blue-50/90">
                        <Lock className="h-4 w-4 flex-shrink-0" /> {t("Your place is reserved. The classroom (lessons, quizzes and assignments) opens as soon as this month's fee is paid. The fee is paid every month of the course.")}
                    </p>
                    {data.history?.length > 0 && (
                        <div className="relative mt-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-blue-200/80">{t("Months paid")}</p>
                            <ul className="mt-2 space-y-1.5 text-sm">
                                {data.history.map((h) => (
                                    <li key={h.period?.number} className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-3 py-2">
                                        <span>{monthLabel(h.period)}</span>
                                        <span className="font-semibold">{h.status === "waived" ? t("Waived") : money(h.amount)}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </aside>

                <section className="rounded-3xl border border-gray-200/80 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 sm:p-8 lg:col-span-3">
                    {notice && <p role="status" className="mb-5 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:bg-blue-950/30 dark:text-blue-300">{notice}</p>}

                    {settled ? (
                        <div className="py-6 text-center">
                            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
                            <h2 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{fee?.status === "waived" ? t("No fee to pay") : fee?.status === "paid" ? t("Fee paid") : t("This course is free")}</h2>
                            {fee?.note && <p className="mt-2 text-gray-600 dark:text-gray-400">{fee.note}</p>}
                            <Link to={`/online/classroom/${course._id}`} className={`${primaryButton} mt-6`}><MonitorPlay className="h-4 w-4" /> {t("Open classroom")}</Link>
                        </div>
                    ) : fee.status === "pending" ? (
                        <div className="py-6 text-center">
                            <Clock className="mx-auto h-12 w-12 text-amber-500" />
                            <h2 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{t("Your payment is being checked")}</h2>
                            <p className="mt-2 text-gray-600 dark:text-gray-400">{t("We are matching your payment with our mobile-money records. You will get a notification and an email when your classroom opens.")}</p>
                            {fee.payment && <p className="mt-3 inline-block rounded-xl bg-gray-50 px-4 py-2 text-sm font-semibold text-gray-800 dark:bg-gray-800 dark:text-gray-200">{FEE_METHODS[fee.payment.method]} · {claimLine(fee.payment)}</p>}
                            <div className="mt-6"><button type="button" onClick={withdraw} className={secondaryButton}><Undo2 className="h-4 w-4" /> {t("I made a mistake: send the details again")}</button></div>
                        </div>
                    ) : (
                        <form onSubmit={submit} noValidate className="space-y-6">
                            {fee.note && (
                                <p className="flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-300">
                                    <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" /> {t("Your last payment could not be confirmed: {{note}}", { note: fee.note })}
                                </p>
                            )}
                            <div>
                                <h2 className="flex items-center gap-2 font-bold text-gray-900 dark:text-white"><Smartphone className="h-5 w-5 text-blue-600" /> {t("1. Send {{amount}}", { amount: money(payAmount) })}</h2>
                                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t("Choose the service you'll pay with.")}</p>
                                <div role="radiogroup" aria-label={t("Payment method")} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    {methods.map((m) => (
                                        <button key={m.id} type="button" role="radio" aria-checked={method === m.id} onClick={() => setMethod(m.id)}
                                            className={`rounded-xl border-2 p-4 text-left transition ${method === m.id ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40" : "border-gray-200 hover:border-gray-300 dark:border-gray-800 dark:hover:border-gray-700"}`}>
                                            <span className="block font-semibold text-gray-900 dark:text-white">{m.name}</span>
                                            {m.provider && <span className="block text-xs text-gray-500 dark:text-gray-400">{m.provider}</span>}
                                            {m.number && <span className="mt-1 block font-mono text-sm font-semibold text-gray-800 dark:text-gray-200">{m.number}</span>}
                                        </button>
                                    ))}
                                    <button type="button" role="radio" aria-checked={method === "card"} disabled={!data.cardPayments} onClick={() => setMethod("card")}
                                        className={`rounded-xl border-2 p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${method === "card" ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40" : "border-gray-200 hover:border-gray-300 dark:border-gray-800 dark:hover:border-gray-700"}`}>
                                        <span className="flex items-center gap-1.5 font-semibold text-gray-900 dark:text-white"><CreditCard className="h-4 w-4" /> {t("Mastercard / Visa")}</span>
                                        <span className="block text-xs text-gray-500 dark:text-gray-400">{data.cardPayments ? t("Pay online with WaafiPay") : t("Coming soon")}</span>
                                    </button>
                                </div>

                                {method === "card" && (
                                    <p className="mt-4 rounded-xl bg-blue-50 p-4 text-sm text-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
                                        <span className="flex items-center gap-2 font-semibold"><Lock className="h-4 w-4" /> {t("Secure card payment")}</span>
                                        {t("You'll enter your card details on WaafiPay's secure page. Your classroom opens as soon as the payment is approved.")}
                                    </p>
                                )}
                                {chosen && (chosen.number ? (
                                    <dl className="mt-4 space-y-2 rounded-xl bg-gray-50 p-4 text-sm dark:bg-gray-800/60">
                                        <div className="flex items-center justify-between gap-3"><dt className="text-gray-500 dark:text-gray-400">{t("Send to ({{name}})", { name: chosen.name })}</dt><dd className="flex items-center gap-1 font-mono font-semibold text-gray-900 dark:text-white">{chosen.number} <CopyButton text={chosen.number} /></dd></div>
                                        <div className="flex items-center justify-between gap-3"><dt className="text-gray-500 dark:text-gray-400">{t("Account name")}</dt><dd className="font-semibold text-gray-900 dark:text-white">{chosen.accountName || data.accountName}</dd></div>
                                        <div className="flex items-center justify-between gap-3"><dt className="text-gray-500 dark:text-gray-400">{t("Amount")}</dt><dd className="font-semibold text-gray-900 dark:text-white">{money(payAmount)}</dd></div>
                                    </dl>
                                ) : (
                                    <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                                        {t("Message us on WhatsApp for the {{name}} number, then come back and tell us about your payment.", { name: chosen.name })}
                                        <a href={whatsappLink(`Hello! I want to pay ${money(payAmount)} for ${course.title} with ${chosen.name}. Which number should I send to?`)} target="_blank" rel="noreferrer"
                                            className="mt-3 flex w-fit items-center gap-2 rounded-lg bg-green-500 px-4 py-2 font-semibold text-white hover:bg-green-600"><BsWhatsapp className="h-4 w-4" /> {t("Ask on WhatsApp")}</a>
                                    </div>
                                ))}
                            </div>

                            {method !== "card" && (
                                <div className="space-y-4">
                                    <div>
                                        <h2 className="font-bold text-gray-900 dark:text-white">{t("2. Tell us about your payment")}</h2>
                                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t("EVC Plus messages don't include a transaction ID, so we match your number, the amount and the time with our records.")}</p>
                                    </div>
                                    <FormField label={t("Paste your confirmation SMS")} hint={t("Recommended: we fill in the details below from the message. You can also type them yourself.")}>
                                        <textarea rows={3} value={form.sms} onChange={(e) => pasteSms(e.target.value)} placeholder="[-EVCPLUS-] $50 ayaad uwareejisay … Tar: 04/10/26 17:02:37" className={inputClass} />
                                    </FormField>
                                    {read && (read.amount != null || read.date) && (
                                        <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                                            <span className="flex items-center gap-2 font-semibold"><MessageSquareText className="h-4 w-4" /> {t("From your SMS")}</span>
                                            {[read.amount != null && money(read.amount), read.recipient && `→ ${read.recipient}`, read.date && read.time && formatSomaliTime(somaliMoment(read.date, read.time))].filter(Boolean).join(" · ")}
                                        </p>
                                    )}
                                    {warnings.map((warning) => (
                                        <p key={warning} className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"><AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" /> {warning}</p>
                                    ))}
                                    <FormField label={t("Phone number you paid from")}><input type="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="61 234 5678" autoComplete="tel" className={inputClass} /></FormField>
                                    <div className="grid gap-4 sm:grid-cols-3">
                                        <FormField label={t("Amount sent ($)")}><input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => set({ amount: e.target.value })} placeholder={String(payAmount)} className={inputClass} /></FormField>
                                        <FormField label={t("Date")}><input type="date" max={somaliToday()} value={form.date} onChange={(e) => set({ date: e.target.value })} className={inputClass} /></FormField>
                                        <FormField label={t("Time")}><input type="time" step="1" value={form.time} onChange={(e) => set({ time: e.target.value })} className={inputClass} /></FormField>
                                    </div>
                                    <p className="-mt-2 text-xs text-gray-500 dark:text-gray-400">{t("Filled in with the amount due and the time now. If you paid earlier, use the date and time shown after \"Tar:\" in your SMS (Somalia time).")}</p>
                                    <FormField label={t("Reference or transaction ID")}><input value={form.reference} onChange={(e) => set({ reference: e.target.value.toUpperCase() })} placeholder={t("Only if your message has one")} autoComplete="off" className={inputClass} /></FormField>
                                </div>
                            )}

                            {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
                            <button type="submit" disabled={busy} className={`${primaryButton} w-full py-3`}>
                                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : method === "card" ? <CreditCard className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                                {method === "card" ? t("Pay {{amount}} by card", { amount: money(payAmount) }) : t("I've paid — submit for confirmation")}
                            </button>
                            {data.supportWhatsapp && <p className="text-center text-xs text-gray-500">{t("Questions? WhatsApp {{n}}", { n: data.supportWhatsapp })}</p>}
                        </form>
                    )}
                </section>
            </div>
        </Page>
    );
};

export default PayCourseFee;
