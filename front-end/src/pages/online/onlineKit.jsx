/* eslint-disable react-refresh/only-export-components */
// Small pieces shared by the Online pages
import { CalendarDays, Clock } from "lucide-react";
import { tr, formatDate } from "../../i18n/online.js";

export const CATEGORIES = ["Programming", "Design", "Business", "Language", "Other"];
export const LEVELS = ["Beginner", "Intermediate", "Advanced"];
export const DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

export const CATEGORY_TONES = {
    Programming: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
    Design: "bg-pink-50 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300",
    Business: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
    Language: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
    Other: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
};

export const AVAILABILITY = {
    open: { get label() { return tr("Open for applications"); }, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" },
    upcoming: { get label() { return tr("Opening soon"); }, tone: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
    closed: { get label() { return tr("Closed"); }, tone: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300" }
};

export const STATUS = {
    pending: { get label() { return tr("Pending"); }, tone: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
    approved: { get label() { return tr("Approved"); }, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" },
    rejected: { get label() { return tr("Rejected"); }, tone: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300" },
    withdrawn: { get label() { return tr("Withdrawn"); }, tone: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
    dropped: { get label() { return tr("Removed"); }, tone: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
    completed: { get label() { return tr("Completed"); }, tone: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300" }
};

// Course fee of an enrollment (paid courses: the classroom opens once it is paid or waived)
export const FEE_STATUS = {
    unpaid: { get label() { return tr("Fee due"); }, tone: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300" },
    pending: { get label() { return tr("Payment being checked"); }, tone: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
    paid: { get label() { return tr("Fee paid"); }, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" },
    waived: { get label() { return tr("Fee waived"); }, tone: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300" },
    none: { get label() { return tr("Free course"); }, tone: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" }
};

// Mobile-money services, card and office payments
export const FEE_METHODS = {
    evc: "EVC Plus", merchant: "EVC Plus Merchant", zaad: "Zaad", sahal: "Sahal", edahab: "eDahab",
    get card() { return tr("Mastercard / Visa"); }, get cash() { return tr("Cash"); }, get bank() { return tr("Bank transfer"); }
};

export const Badge = ({ tone, children }) => (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{children}</span>
);

// Online course fees are monthly
export const priceLabel = (price) => (Number(price) === 0 ? tr("Free") : tr("${{price}} / month", { price }));

// "Month 2 · 25 Oct – 25 Nov 2026" for a monthly fee
export const monthLabel = (period) => (period?.number
    ? `${tr("Month {{n}}", { n: period.number })}${period.start ? ` · ${formatDate(period.start, { day: true, month: "short" })} – ${formatDate(period.end, { day: true, month: "short", year: true })}` : ""}`
    : "");

// A teacher's course run on its way to being published
export const APPROVAL = {
    draft: { get label() { return tr("Draft"); }, tone: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
    pending: { get label() { return tr("Waiting for approval"); }, tone: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
    approved: { get label() { return tr("Approved"); }, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" },
    rejected: { get label() { return tr("Changes requested"); }, tone: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300" }
};

// The language a course is taught in
export const TEACHING_LANGUAGES = {
    so: { get label() { return tr("Somali"); } },
    en: { get label() { return tr("English"); } },
    both: { get label() { return tr("Somali and English"); } }
};

export const dateLabel = (date) => (date ? formatDate(date, { day: true, month: "short", year: true }) : "");

// "Sat, Mon, Wed · 18:00 – 20:00" and "Starts 1 Nov 2026"
export const ScheduleLine = ({ schedule }) => {
    if (!schedule) return null;
    const when = [schedule.days?.map((d) => tr(d)).join(", "), schedule.time].filter(Boolean).join(" · ");
    return (
        <span className="flex flex-col gap-1 text-sm text-gray-600 dark:text-gray-400">
            {when && <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 flex-shrink-0" /> {when}</span>}
            {schedule.startDate && (
                <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4 flex-shrink-0" /> {dateLabel(schedule.startDate)}{schedule.endDate ? ` – ${dateLabel(schedule.endDate)}` : ""}
                </span>
            )}
        </span>
    );
};

export const teacherNames = (teachers = []) => teachers.map((teacher) => teacher.fullName || `${teacher.firstName} ${teacher.lastName || ""}`.trim()).join(", ");

// Form controls that work in light and dark mode
export const inputClass = "w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 [color-scheme:light] dark:[color-scheme:dark]";
export const labelClass = "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

export const FormField = ({ label, hint, children, className = "" }) => (
    <label className={`block ${className}`}>
        <span className={labelClass}>{label}</span>
        {children}
        {hint && <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">{hint}</span>}
    </label>
);

// Student groups (Students page and profiles)
export const GROUPS = {
    applied: { get label() { return tr("Applied"); }, tone: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300", get hint() { return tr("Waiting for a decision"); } },
    approved: { get label() { return tr("Approved"); }, tone: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300", get hint() { return tr("Accepted; the course has not started"); } },
    ongoing: { get label() { return tr("Ongoing"); }, tone: "bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300", get hint() { return tr("Their course is running now"); } },
    active: { get label() { return tr("Active"); }, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300", get hint() { return tr("Ongoing and attended in the last 14 days"); } },
    completed: { get label() { return tr("Completed"); }, tone: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300", get hint() { return tr("Finished the course"); } },
    dropped: { get label() { return tr("Dropped"); }, tone: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300", get hint() { return tr("Removed from the course"); } }
};

export const rateTone = (rate) => (rate === null || rate === undefined ? "text-gray-400" : rate >= 80 ? "text-emerald-600 dark:text-emerald-400" : rate >= 60 ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400");
