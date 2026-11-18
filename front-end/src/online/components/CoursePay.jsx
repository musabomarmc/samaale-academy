/* eslint-disable react-refresh/only-export-components */
import { BadgeDollarSign, CalendarClock, Percent } from "lucide-react";
import { useT } from "../../i18n/online.js";
import { money } from "../teachingKit.jsx";

// How an assigned course pays its teacher (back-end/utils/teacherPay.js):
//   salary  covered by the teacher's monthly salary (paid once a month, however many courses)
//   fixed   a set amount every month for this course
//   share   a percentage of the course fees students paid in the month
export const PAY_OPTIONS = [
    { type: "salary", label: "Monthly salary", Icon: CalendarClock },
    { type: "fixed", label: "Fixed per course", Icon: BadgeDollarSign },
    { type: "share", label: "% of income", Icon: Percent }
];

export const emptyPay = { type: "salary", amount: "" };

// The request body for one course: { course, type, amount }
export const payTerm = (course, pay = emptyPay) => ({ course, type: pay.type, amount: pay.type === "salary" ? 0 : Number(pay.amount || 0) });

// One line of a month's pay (from the server's breakdown), in words
export const usePayLine = () => {
    const t = useT();
    return (line) => line.type === "fixed" ? t("{{amount}} a month", { amount: money(line.amount) })
        : line.type === "share" ? t("{{percent}}% of {{income}} received", { percent: line.amount, income: money(line.income) })
            : t("Covered by the monthly salary");
};

/**
 * The pay choice under an assigned course. value = { type, amount }; salary = the teacher's monthly salary;
 * price = the course's monthly fee, used for the worked example of a percentage.
 */
const CoursePayPicker = ({ value = emptyPay, onChange, salary, price, disabled }) => {
    const t = useT();
    const amount = Number(value.amount || 0);
    const example = price > 0 && amount > 0 ? Math.round(10 * price * amount) / 100 : null;
    return (
        <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800" role="radiogroup" aria-label={t("How this course is paid")}>
                {PAY_OPTIONS.map(({ type, label, Icon }) => (
                    <button key={type} type="button" role="radio" aria-checked={value.type === type} disabled={disabled}
                        onClick={() => onChange({ type, amount: type === value.type ? value.amount : "" })}
                        className={`flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-semibold leading-tight transition disabled:opacity-50 sm:text-xs ${value.type === type
                            ? "bg-white text-blue-700 shadow-sm dark:bg-gray-900 dark:text-blue-300"
                            : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"}`}>
                        <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:block" aria-hidden /> {t(label)}
                    </button>
                ))}
            </div>

            {value.type === "salary" ? (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                    {salary > 0 ? t("No extra pay: covered by the monthly salary of {{salary}}.", { salary: money(salary) }) : t("No extra pay. Set the teacher's monthly salary so this course is paid.")}
                </p>
            ) : (
                <label className="block">
                    <span className="sr-only">{value.type === "fixed" ? t("Amount per month (USD)") : t("Percentage of the course income")}</span>
                    <span className="relative block">
                        {value.type === "fixed" && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">$</span>}
                        <input type="number" inputMode="decimal" min="1" max={value.type === "share" ? 100 : 100000} step={value.type === "share" ? 1 : 0.01} required disabled={disabled}
                            value={value.amount} onChange={(e) => onChange({ ...value, amount: e.target.value })}
                            placeholder={value.type === "share" ? "60" : "50"}
                            className={`w-full rounded-lg border border-gray-200 bg-white py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 ${value.type === "fixed" ? "pl-7 pr-24" : "pl-3 pr-28"}`} />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
                            {value.type === "fixed" ? t("per month") : t("% of income")}
                        </span>
                    </span>
                    <span className="mt-1.5 block text-xs text-gray-500 dark:text-gray-400">
                        {value.type === "fixed"
                            ? t("Paid every month for this course, on top of any salary.")
                            : example != null
                                ? t("Of the course fees received each month. Example: 10 students × {{price}} = {{income}} → the teacher gets {{earned}}.", { price: money(price), income: money(10 * price), earned: money(example) })
                                : t("Of the course fees students pay for this course each month.")}
                    </span>
                </label>
            )}
        </div>
    );
};

export default CoursePayPicker;
