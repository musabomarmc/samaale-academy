import { useEffect, useState } from "react";
import { AlertCircle, Briefcase, Check, Loader2, Mail, Phone, Search, User, UserPlus, X } from "lucide-react";
import { useT } from "../i18n/online.js";
import CoursePayPicker, { emptyPay } from "./components/CoursePay.jsx";

const fieldClass =
    "w-full rounded-xl border border-gray-200 bg-gray-50/60 py-2.5 pl-10 pr-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition " +
    "hover:border-gray-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 " +
    "dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-100 dark:hover:border-gray-600 dark:focus:bg-gray-900 [color-scheme:light] dark:[color-scheme:dark]";

// A labelled input with an icon inside it on the left (and optional text on the right)
const IconField = ({ label, Icon, prefix, suffix, required, className = "", ...props }) => (
    <label className={`block ${className}`}>
        <span className="mb-1.5 block text-[13px] font-semibold text-gray-700 dark:text-gray-300">
            {label}{required && <span className="ml-0.5 text-rose-500">*</span>}
        </span>
        <span className="group relative block">
            {Icon && <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 transition group-focus-within:text-blue-500" aria-hidden />}
            {prefix && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400 transition group-focus-within:text-blue-500">{prefix}</span>}
            <input required={required} className={`${fieldClass} ${suffix ? "pr-20" : ""}`} {...props} />
            {suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">{suffix}</span>}
        </span>
    </label>
);

const SectionTitle = ({ step, children, aside }) => (
    <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-blue-600 text-[11px] font-bold text-white">{step}</span>
            {children}
        </h3>
        {aside}
    </div>
);

/**
 * "Add a teacher" dialog (Online → Teachers).
 * value / onChange hold { fullName, email, phone, specialization, salary, courses: [ids], pay: { [courseId]: { type, amount } } }.
 * onSubmit returns the server answer ({ success, message }); a failure is shown inside the dialog.
 */
const AddTeacherForm = ({ value, onChange, courses, onSubmit, onClose }) => {
    const t = useT();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");
    const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });

    // Escape closes; the page behind does not scroll
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && !busy && onClose();
        document.addEventListener("keydown", onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = overflow;
        };
    }, [onClose, busy]);

    const shown = courses.filter((c) => c.title.toLowerCase().includes(query.trim().toLowerCase()));
    const allShownSelected = shown.length > 0 && shown.every((c) => value.courses.includes(c._id));
    const toggle = (id) => onChange({ ...value, courses: value.courses.includes(id) ? value.courses.filter((x) => x !== id) : [...value.courses, id] });
    const setPay = (id, pay) => onChange({ ...value, pay: { ...value.pay, [id]: pay } });
    const toggleAll = () => {
        const ids = shown.map((c) => c._id);
        onChange({ ...value, courses: allShownSelected ? value.courses.filter((id) => !ids.includes(id)) : [...new Set([...value.courses, ...ids])] });
    };

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        const res = await onSubmit();
        setBusy(false);
        if (!res?.success) setError(res?.message || t("Something went wrong. Please try again."));
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4"
            onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
            <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="add-teacher-title"
                className="animate-fade-in flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-gray-900 sm:max-w-2xl sm:rounded-3xl">

                {/* Header */}
                <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-600 px-6 pb-5 pt-6 text-white">
                    <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" aria-hidden />
                    <div className="pointer-events-none absolute -bottom-16 right-16 h-32 w-32 rounded-full bg-white/5" aria-hidden />
                    <div className="relative flex items-start gap-4">
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
                            <UserPlus className="h-6 w-6" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                            <h2 id="add-teacher-title" className="text-xl font-bold">{t("Add a teacher")}</h2>
                            <p className="mt-0.5 text-sm text-blue-100">{t("Create an account and assign courses.")}</p>
                        </div>
                        <button type="button" onClick={onClose} disabled={busy} aria-label={t("Close")}
                            className="rounded-xl p-2 text-white/80 transition hover:bg-white/15 hover:text-white disabled:opacity-50">
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 space-y-7 overflow-y-auto overscroll-contain px-6 py-6">
                    <section>
                        <SectionTitle step="1">{t("Teacher details")}</SectionTitle>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <IconField className="sm:col-span-2" label={t("Full name")} Icon={User} required autoFocus autoComplete="off"
                                value={value.fullName} onChange={set("fullName")} />
                            <IconField label={t("Email")} Icon={Mail} type="email" required autoComplete="off"
                                value={value.email} onChange={set("email")} placeholder="name@example.com" />
                            <IconField label={t("Phone (optional)")} Icon={Phone} type="tel" inputMode="tel"
                                value={value.phone} onChange={set("phone")} placeholder="+252 61…" />
                            <IconField label={t("Subject / specialization")} Icon={Briefcase}
                                value={value.specialization} onChange={set("specialization")} placeholder={t("e.g. Web development")} />
                            <IconField label={t("Monthly salary (USD)")} prefix="$" suffix={t("per month")} inputMode="numeric"
                                value={value.salary} placeholder="0"
                                onChange={(e) => onChange({ ...value, salary: e.target.value.replace(/[^\d]/g, "").slice(0, 6) })} />
                        </div>
                    </section>

                    {courses.length > 0 && (
                        <section>
                            <SectionTitle step="2" aside={
                                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${value.courses.length ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"}`}>
                                    {t("{{count}} selected", { count: value.courses.length })}
                                </span>
                            }>{t("Assign to courses")}</SectionTitle>
                            <p className="-mt-1 mb-3 text-xs text-gray-500 dark:text-gray-400">{t("For each course, choose how the teacher is paid: by the monthly salary, a fixed amount per course, or a percentage of the course income.")}</p>

                            <div className="mb-3 flex items-center gap-2">
                                {courses.length > 6 && (
                                    <span className="relative flex-1">
                                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
                                        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search courses")}
                                            className={`${fieldClass} py-2`} />
                                    </span>
                                )}
                                {shown.length > 0 && (
                                    <button type="button" onClick={toggleAll}
                                        className="ml-auto shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50">
                                        {allShownSelected ? t("Clear") : t("Select all")}
                                    </button>
                                )}
                            </div>

                            {shown.length ? (
                                <div className="grid max-h-96 items-start gap-2 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-2">
                                    {shown.map((c) => {
                                        const on = value.courses.includes(c._id);
                                        return (
                                            <div key={c._id} className={`rounded-xl border transition ${on
                                                ? "border-blue-500 bg-blue-50 shadow-sm shadow-blue-500/10 dark:border-blue-500 dark:bg-blue-950/40"
                                                : "border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:border-gray-600 dark:hover:bg-gray-800/60"}`}>
                                            <label
                                                className={`flex cursor-pointer items-center gap-3 px-3.5 py-3 text-sm font-medium ${on ? "text-blue-900 dark:text-blue-100" : "text-gray-700 dark:text-gray-200"}`}>
                                                <input type="checkbox" checked={on} onChange={() => toggle(c._id)} className="peer sr-only" />
                                                <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition peer-focus-visible:ring-4 peer-focus-visible:ring-blue-500/20 ${on ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 dark:border-gray-600"}`}>
                                                    {on && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}
                                                </span>
                                                <span className="min-w-0 flex-1 truncate">{c.title}</span>
                                            </label>
                                            {on && (
                                                <div className="px-3.5 pb-3">
                                                    <CoursePayPicker value={value.pay?.[c._id] || emptyPay} onChange={(v) => setPay(c._id, v)} salary={Number(value.salary || 0)} price={c.price} />
                                                </div>
                                            )}
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="rounded-xl border border-dashed border-gray-200 px-4 py-6 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">{t("No courses match.")}</p>
                            )}
                        </section>
                    )}

                    <div className="flex gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3.5 text-sm text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-100">
                        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
                        <p>{t("An active teacher account is created and a temporary password is emailed to the teacher.")}</p>
                    </div>

                    {error && (
                        <div role="alert" className="flex gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                            <p>{error}</p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/80 px-6 py-4 dark:border-gray-800 dark:bg-gray-950/40 sm:flex-row sm:justify-end">
                    <button type="button" onClick={onClose} disabled={busy}
                        className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800">
                        {t("Cancel")}
                    </button>
                    <button type="submit" disabled={busy}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60">
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} {t("Create account")}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default AddTeacherForm;
