import { useEffect, useState } from "react";
import { BadgeCheck, CalendarClock, Hourglass, Loader2, WalletCards } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { Page, Panel, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, dateLabel } from "./onlineKit.jsx";
import { PAYOUT_METHODS, PAY_STATUS, PageHeading, money, monthLabel } from "./teachingKit.jsx";
import { useT } from "../i18n/online.js";
import { usePayLine } from "./components/CoursePay.jsx";

// Online → My payments (teachers): salary and payment history
const MyPayments = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [data, setData] = useState(null);
    const payLine = usePayLine();

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/my-payments", { method: "GET" }).then((res) => !cancelled && setData(res.data || { records: [], totals: {} }));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!data) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    const year = new Date().getFullYear();

    return (
        <Page>
            <PageHeading title={t("My payments")} text={t("Your monthly salary for teaching online, and every payment recorded for you.")} />

            <div className="grid gap-4 md:grid-cols-3">
                <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 p-6 text-white md:col-span-1">
                    <div aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
                    <p className="relative text-xs uppercase tracking-widest text-emerald-100/80">{t("Monthly salary")}</p>
                    <p className="relative mt-1 text-4xl font-extrabold">{money(data.salary)}</p>
                    <p className="relative mt-3 text-sm text-emerald-50/90">
                        {data.payout?.method ? <>{t("Paid to")} {PAYOUT_METHODS[data.payout.method]} <span className="font-mono">{data.payout.number}</span></> : t("Ask an administrator to add your payout number.")}
                    </p>
                    {data.employeeId && <p className="relative mt-1 font-mono text-xs text-emerald-100/70">{data.employeeId}</p>}
                </section>
                {[
                    { Icon: BadgeCheck, label: t("Paid in {{year}}", { year }), value: data.totals.paidThisYear, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400" },
                    { Icon: Hourglass, label: t("Still to be paid"), value: data.totals.outstanding, tone: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400" }
                ].map(({ Icon, label, value, tone }) => (
                    <div key={label} className="flex items-center gap-4 rounded-3xl border border-gray-200/80 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
                        <span className={`rounded-2xl p-3 ${tone}`}><Icon className="h-6 w-6" /></span>
                        <span>
                            <span className="block text-3xl font-extrabold text-gray-900 dark:text-white">{money(value)}</span>
                            <span className="text-sm text-gray-500 dark:text-gray-400">{label}</span>
                        </span>
                    </div>
                ))}
            </div>

            {data.pay?.courses.length > 0 && (
                <Panel title={t("How you are paid · {{month}}", { month: monthLabel(data.month) })}>
                    <ul className="divide-y divide-gray-100 text-sm dark:divide-gray-800">
                        <li className="flex justify-between gap-3 py-2.5"><span className="text-gray-700 dark:text-gray-200">{t("Monthly salary")}</span><span className="font-bold text-gray-900 dark:text-white">{money(data.pay.salary)}</span></li>
                        {data.pay.courses.map((line) => (
                            <li key={line.course} className="flex justify-between gap-3 py-2.5">
                                <span className="min-w-0">
                                    <span className="block truncate font-medium text-gray-900 dark:text-white">{line.title}</span>
                                    <span className="block text-xs text-gray-500 dark:text-gray-400">{payLine(line)}</span>
                                </span>
                                <span className="font-bold text-gray-900 dark:text-white">{line.type === "salary" ? "—" : money(line.earned)}</span>
                            </li>
                        ))}
                        <li className="flex justify-between gap-3 pt-3 text-base font-extrabold text-gray-900 dark:text-white"><span>{t("So far this month")}</span><span>{money(data.pay.total)}</span></li>
                    </ul>
                </Panel>
            )}

            <Panel title={t("Payment history")}>
                {!data.records.length ? <EmptyState Icon={WalletCards} title={t("No payments yet")} text={t("Each month's salary appears here once it is recorded.")} /> : (
                    <ol className="relative ml-3 border-l-2 border-gray-100 dark:border-gray-800">
                        {data.records.map((r) => {
                            const st = PAY_STATUS[r.status];
                            return (
                                <li key={r._id} className="relative mb-5 ml-6 last:mb-0">
                                    <span className={`absolute -left-[33px] top-1.5 h-4 w-4 rounded-full ring-4 ring-white dark:ring-gray-900 ${st.dot}`} />
                                    <div className="flex flex-col gap-2 rounded-2xl border border-gray-100 p-4 dark:border-gray-800 sm:flex-row sm:items-center">
                                        <span className="min-w-0 flex-1">
                                            <span className="block font-semibold text-gray-900 dark:text-white">{monthLabel(r.month)}</span>
                                            <span className="block text-sm text-gray-500 dark:text-gray-400">
                                                {r.status === "paid"
                                                    ? <>{PAYOUT_METHODS[r.method]}{r.reference && <span className="font-mono"> · {r.reference}</span>} · {dateLabel(r.paidAt)}</>
                                                    : <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> {r.note || (r.status === "delayed" ? t("Payment delayed") : t("Waiting to be paid"))}</span>}
                                            </span>
                                        </span>
                                        <span className="flex items-center gap-3">
                                            <span className="text-xl font-extrabold text-gray-900 dark:text-white">{money(r.amount)}</span>
                                            <Badge tone={st.tone}>{st.label}</Badge>
                                        </span>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </Panel>
        </Page>
    );
};

export default MyPayments;
