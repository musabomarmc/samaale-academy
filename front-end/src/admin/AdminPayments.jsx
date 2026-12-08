import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, X, Loader2, Receipt, Wallet } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { displayName } from "../utils/roles.js";
import { formatDate, formatPrice } from "../utils/format.js";
import { Page, EmptyState, StatCard } from "../components/DashboardKit.jsx";
import { formatSomaliTime } from "../utils/paymentSms.js";
import { METHOD_NAMES } from "../utils/paymentMethods.js";
import { useT } from "../i18n/online.js";

const TABS = [["pending", "Waiting"], ["active", "Confirmed"], ["rejected", "Rejected"]];

const PaymentRow = ({ payment, onReview }) => {
    const t = useT();
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(null);
    // Plan payments and single courses bought share this list
    const isCourse = payment.kind === "course";
    const amount = isCourse ? payment.price : payment.amount;
    // what really arrived in the mobile-money history (the learner's figure by default)
    const [received, setReceived] = useState(String(payment.payment?.amountPaid ?? amount ?? ""));
    const review = async (decision) => {
        setBusy(decision);
        await onReview(payment._id, decision, note, decision === "approve" ? Number(received) : undefined);
        setBusy(null);
    };

    return (
        <li className="p-5 flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="flex items-center gap-3 lg:w-64 min-w-0">
                <Avatar user={payment.user} size="sm" />
                <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{payment.user ? displayName(payment.user) : t("Deleted user")}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{payment.user?.email}</p>
                </div>
            </div>
            {/* What to look for in the mobile-money history: EVC Plus SMS have no transaction ID */}
            <div className="flex-1 min-w-0">
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                    <div>
                        <dt className="text-xs text-gray-500 dark:text-gray-400">{isCourse ? t("Single course") : t("Plan")}</dt>
                        <dd className="font-semibold text-gray-900 dark:text-white">{isCourse ? payment.courseName : t(payment.planName)} · {formatPrice(amount)}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-gray-500 dark:text-gray-400">{t("Amount sent")}</dt>
                        <dd className={`font-semibold ${payment.payment?.amountPaid < amount ? "text-red-600" : "text-gray-900 dark:text-white"}`}>{payment.payment?.amountPaid != null ? formatPrice(payment.payment.amountPaid) : "—"}</dd>
                    </div>
                    <div><dt className="text-xs text-gray-500 dark:text-gray-400">{t("{{method}} from", { method: payment.methodName || METHOD_NAMES[payment.payment?.method] || t("Method") })}</dt><dd className="font-mono text-gray-900 dark:text-white">{payment.payment?.phone ? `+252 ${payment.payment.phone}` : "—"}</dd></div>
                    <div><dt className="text-xs text-gray-500 dark:text-gray-400">{t("Paid at (Somalia time)")}</dt><dd className="text-gray-900 dark:text-white">{payment.payment?.paidAt ? formatSomaliTime(payment.payment.paidAt) : "—"}</dd></div>
                </dl>
                {payment.payment?.transactionId && <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{t("Reference:")} <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">{payment.payment.transactionId}</span></p>}
                {payment.payment?.smsText && (
                    <details className="mt-2 text-xs">
                        <summary className="cursor-pointer font-medium text-blue-600 dark:text-sky-400">{t("Their confirmation SMS")}</summary>
                        <p className="mt-1 whitespace-pre-wrap rounded-lg bg-gray-50 dark:bg-gray-800 p-3 text-gray-700 dark:text-gray-300">{payment.payment.smsText}</p>
                    </details>
                )}
            </div>
            {payment.status === "pending" ? (
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 lg:w-[28rem]">
                    <label className="flex items-center gap-1.5 rounded-xl border border-gray-300 px-2.5 text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400" title={t("The amount you found in the mobile-money history")}>
                        {t("Received")} $<input type="number" min="0.01" step="0.01" value={received} onChange={(e) => setReceived(e.target.value)} aria-label={t("Amount received")} className="w-20 bg-transparent py-2 text-sm font-semibold text-gray-900 outline-none dark:text-white" />
                    </label>
                    <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("Note (optional)")} aria-label={t("Note to the student")}
                        className="flex-1 px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 dark:text-gray-100" />
                    <div className="flex gap-2">
                        <button type="button" onClick={() => review("reject")} disabled={!!busy}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-60">
                            {busy === "reject" ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} {t("Reject")}</button>
                        <button type="button" onClick={() => review("approve")} disabled={!!busy}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60">
                            {busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {t("Confirm")}</button>
                    </div>
                </div>
            ) : (
                <p className="text-xs text-gray-500 dark:text-gray-400 lg:w-56">
                    {payment.status !== "active" ? t("Rejected {{v0}}", { v0: payment.review ? formatDate(payment.review.reviewedAt) : "" })
                        : isCourse ? t("Owned since {{date}}", { date: payment.review ? formatDate(payment.review.reviewedAt) : formatDate(payment.createdAt) })
                        : t("Valid {{v0}} – {{v1}}", { v0: formatDate(payment.startsAt), v1: formatDate(payment.expiresAt) })}
                    {payment.review?.note && <span className="block">{t("Note:")} {t(payment.review.note)}</span>}
                </p>
            )}
        </li>
    );
};

const AdminPayments = () => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [tab, setTab] = useState("pending");
    const live = useLiveRound();
    const [result, setResult] = useState(null);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        let cancelled = false;
        AdminRequest(`/payments?status=${tab}`, { method: "GET" }).then((res) => !cancelled && setResult((old) => (res.success || old?.tab !== tab ? { tab, ...res } : old)));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab, live]);

    const review = async (id, decision, note, amountReceived) => {
        const res = await AdminRequest(`/payments/${id}`, { method: "PATCH", body: { decision, note, ...(amountReceived && { amountReceived }) } });
        setMessage({ ok: res.success, text: res.message });
        if (res.success) setResult((r) => ({ ...r, pending: r.pending - 1, data: r.data.filter((p) => p._id !== id) }));
    };

    const current = result?.tab === tab ? result : null;

    return (
        <Page>
            <div>
                <Link to="/admin/dashboard" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">{t("← Admin dashboard")}</Link>
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mt-1">{t("Payments")}</h1>
                <p className="text-gray-500 dark:text-gray-400">{t("Plans and single courses. Before confirming, find each payment in your mobile-money history: same number, same amount, same time (Somalia time).")}</p>
            </div>

            {current?.success && (
                <div className="grid gap-4 grid-cols-2 max-w-xl">
                    <StatCard Icon={Receipt} label={t("Waiting for confirmation")} value={current.pending} tone={current.pending ? "amber" : "green"} />
                    <StatCard Icon={Wallet} label={t("Confirmed revenue")} value={formatPrice(current.revenue)} tone="blue" />
                </div>
            )}

            <div role="tablist" className="inline-flex p-1 rounded-xl bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                {TABS.map(([id, label]) => (
                    <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                        className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${tab === id ? "bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm" : "text-gray-500 dark:text-gray-400"}`}>
                        {t(label)}
                    </button>
                ))}
            </div>

            {message && (
                <p role="status" className={`p-3 rounded-xl text-sm ${message.ok ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300" : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400"}`}>{t(message.text)}</p>
            )}

            <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800">
                {!current ? (
                    <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-7 w-7 animate-spin text-gray-400" /></div>
                ) : !current.success ? (
                    <p className="p-6 text-sm text-red-600">{current.message}</p>
                ) : current.data.length === 0 ? (
                    <EmptyState Icon={Receipt} title={tab === "pending" ? t("No payments waiting") : t("Nothing here yet")} />
                ) : (
                    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                        {current.data.map((p) => <PaymentRow key={p._id} payment={p} onReview={review} />)}
                    </ul>
                )}
            </div>
        </Page>
    );
};

export default AdminPayments;
