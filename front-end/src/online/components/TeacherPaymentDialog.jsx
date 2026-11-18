import { useState } from "react";
import { BadgeCheck, Loader2, Trash2, Wallet } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { FormField, inputClass } from "../onlineKit.jsx";
import { Modal, PAYOUT_METHODS, PAY_STATUS, money, monthLabel, primaryButton, secondaryButton, modalActions } from "../teachingKit.jsx";
import { useT } from "../../i18n/online.js";
import { confirmDialog } from "../../components/ConfirmDialog.jsx";
import { usePayLine } from "./CoursePay.jsx";

const today = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);

/**
 * Pay one teacher for one month, or change / delete what was recorded (Teacher salaries and the teacher's profile).
 *   teacher    the teacher (with teacher.payout)
 *   month      "YYYY-MM"
 *   expected   what they earned that month (salary + courses), the amount offered by default
 *   breakdown  how it was worked out, if known: { salary, courses: [...] }
 *   payment    the existing record for that month, if any
 *   status     the status to start on ("paid" to pay, "delayed" to mark delayed)
 * onDone(message) runs after a save or delete; the dialog closes itself.
 */
const TeacherPaymentDialog = ({ teacher, month, expected = 0, breakdown, payment, status = "paid", onClose, onDone }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const payLine = usePayLine();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState({
        status,
        amount: payment?.amount ?? expected,
        method: payment?.method || teacher.teacher?.payout?.method || "",
        reference: payment?.reference || "",
        paidAt: payment?.paidAt ? payment.paidAt.slice(0, 10) : today(),
        note: payment?.note || "",
        reason: ""
    });
    // A salary already paid is in the books: changing its amount or status, or deleting it, needs a reason (audit trail)
    const wasPaid = payment?.status === "paid";
    const changesBooks = wasPaid && (form.status !== "paid" || Math.round(Number(form.amount) * 100) !== Math.round(Number(payment.amount) * 100));
    const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
    const lines = (breakdown?.courses || []).filter((l) => l.type !== "salary");

    const run = async (promise) => {
        setBusy(true);
        setError("");
        const res = await promise;
        setBusy(false);
        if (!res.success) return setError(res.message);
        onDone?.(res.message);
        onClose();
    };
    const save = (e) => {
        e.preventDefault();
        run(OnlineRequest("/teacher-payments", { method: "PUT", body: { ...form, amount: Number(form.amount), teacher: teacher._id, month } }));
    };
    const remove = async () => {
        if (wasPaid && form.reason.trim().length < 3) return setError(t("This salary is already paid. Write the reason below, then delete."));
        if (!await confirmDialog({ title: t("Delete this payment?"), message: t("The {{month}} record for {{name}} is removed. You can record it again later.", { month: monthLabel(month), name: teacher.fullName }), confirmLabel: t("Delete"), tone: "danger" })) return;
        run(OnlineRequest(`/teacher-payments/${payment._id}`, { method: "DELETE", body: { reason: form.reason } }));
    };

    return (
        <Modal title={`${teacher.fullName} · ${monthLabel(month)}`} Icon={Wallet} onClose={onClose}>
            <form onSubmit={save} className="space-y-4">
                {/* The amount, front and centre */}
                <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 p-4 dark:from-emerald-950/40 dark:to-teal-950/30">
                    <label className="block">
                        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">{t("Amount (USD)")}</span>
                        <span className="relative mt-1 block">
                            <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-3xl font-extrabold text-gray-400">$</span>
                            <input type="number" min="0" step="0.01" required value={form.amount} onChange={set("amount")} aria-label={t("Amount (USD)")}
                                className="w-full border-0 bg-transparent pl-6 text-4xl font-extrabold text-gray-900 outline-none focus:ring-0 dark:text-white" />
                        </span>
                    </label>
                    <div className="mt-2 space-y-0.5 text-xs text-gray-600 dark:text-gray-300">
                        <p className="flex justify-between gap-3"><span>{t("Monthly salary")}</span><span className="font-semibold">{money(breakdown?.salary ?? teacher.teacher?.salary)}</span></p>
                        {lines.map((line) => (
                            <p key={line.course} className="flex justify-between gap-3"><span className="min-w-0 truncate">{line.title} · {payLine(line)}</span><span className="font-semibold">{money(line.earned)}</span></p>
                        ))}
                        <p className="flex justify-between gap-3 border-t border-emerald-200/70 pt-1 font-bold text-gray-900 dark:border-emerald-900/60 dark:text-white"><span>{t("Earned")}</span><span>{money(expected)}</span></p>
                    </div>
                    {Number(form.amount) !== Number(expected) && (
                        <button type="button" onClick={() => setForm({ ...form, amount: expected })} className="mt-2 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("Use {{amount}}", { amount: money(expected) })}</button>
                    )}
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-2xl bg-gray-100 p-1 dark:bg-gray-800" role="radiogroup" aria-label={t("Status")}>
                    {["paid", "pending", "delayed"].map((key) => (
                        <button key={key} type="button" role="radio" aria-checked={form.status === key} onClick={() => setForm({ ...form, status: key })}
                            className={`rounded-xl py-2 text-sm font-semibold transition ${form.status === key ? "bg-white text-gray-900 shadow dark:bg-gray-900 dark:text-white" : "text-gray-500 hover:text-gray-800 dark:text-gray-400"}`}>
                            <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${PAY_STATUS[key].dot}`} />{PAY_STATUS[key].label}
                        </button>
                    ))}
                </div>

                {form.status === "paid" && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField label={t("Paid by")} hint={teacher.teacher?.payout?.number ? t("Teacher's number: {{number}}", { number: teacher.teacher.payout.number }) : undefined}>
                            <select required value={form.method} onChange={set("method")} className={inputClass}>
                                <option value="">{t("Choose…")}</option>
                                {Object.entries(PAYOUT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </select>
                        </FormField>
                        <FormField label={t("Date paid")}><input type="date" required value={form.paidAt} max={today()} onChange={set("paidAt")} className={inputClass} /></FormField>
                        <FormField label={t("Transaction ID (optional)")} className="sm:col-span-2">
                            <input value={form.reference} onChange={set("reference")} placeholder="e.g. 12345678" className={`${inputClass} font-mono`} />
                        </FormField>
                    </div>
                )}
                <FormField label={form.status === "delayed" ? t("Reason (emailed to the teacher)") : t("Note (optional)")}>
                    <textarea rows={2} value={form.note} onChange={set("note")} className={inputClass} />
                </FormField>
                {wasPaid && (
                    <FormField label={t("Reason for the change")} required={changesBooks}
                        hint={t("This salary is already paid. A changed amount or status, or deleting it, needs a reason (saved in the audit trail).")}>
                        <input value={form.reason} onChange={set("reason")} required={changesBooks} minLength={changesBooks ? 3 : undefined} maxLength={300} className={inputClass} />
                    </FormField>
                )}

                {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}

                <div className={modalActions.replace("sm:justify-end", "sm:justify-between")}>
                    {payment ? (
                        <button type="button" disabled={busy} onClick={remove} className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40">
                            <Trash2 className="h-4 w-4" /> {t("Delete payment")}
                        </button>
                    ) : <span />}
                    <span className="flex flex-col-reverse gap-2 sm:flex-row">
                        <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                        <button type="submit" disabled={busy} className={form.status === "paid" ? "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:opacity-60" : primaryButton}>
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : form.status === "paid" ? <BadgeCheck className="h-4 w-4" /> : <Wallet className="h-4 w-4" />}
                            {form.status === "paid" ? (payment?.status === "paid" ? t("Save payment") : t("Pay {{amount}}", { amount: money(form.amount) })) : t("Save")}
                        </button>
                    </span>
                </div>
            </form>
        </Modal>
    );
};

export default TeacherPaymentDialog;
