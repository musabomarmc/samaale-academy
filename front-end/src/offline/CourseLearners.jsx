import { useEffect, useState } from "react";
import { Award, Loader2, Mail, Phone, Search, ShoppingBag, Sparkles, Users, Wallet } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Modal } from "../online/teachingKit.jsx";
import { money } from "./offlineKit.jsx";
import { useT, formatDate } from "../i18n/online.js";

const ACCESS = {
    bought: { label: "Bought", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300", Icon: ShoppingBag },
    plan: { label: "Plan", tone: "bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300", Icon: Sparkles },
    pending: { label: "Payment waiting", tone: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300", Icon: Wallet },
    refunded: { label: "Refunded", tone: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300", Icon: Wallet }
};
const FILTERS = [["all", "All"], ["bought", "Bought"], ["plan", "Plan"], ["finished", "Finished"]];

// Offline → Self-paced courses → Learners: who bought or started one course, and how far each one is
const CourseLearners = ({ course, onClose }) => {
    const t = useT();
    const { OfflineRequest } = useApi();
    const [result, setResult] = useState(null);
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("all");

    useEffect(() => {
        let cancelled = false;
        OfflineRequest(`/manage/courses/${course._id}/learners`, { method: "GET" }).then((res) => !cancelled && setResult(res));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [course._id]);

    const rows = (result?.data || []).filter((r) =>
        (filter === "all" || (filter === "finished" ? r.percent === 100 : r.access === filter)) &&
        `${r.fullName} ${r.email} ${r.phone || ""}`.toLowerCase().includes(query.trim().toLowerCase()));
    const s = result?.summary;

    return (
        <Modal title={t("Learners")} subtitle={course.title} Icon={Users} onClose={onClose} wide>
            {!result ? <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-7 w-7 animate-spin text-gray-400" /></div>
                : !result.success ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{t(result.message)}</p>
                    : (
                        <div className="space-y-5">
                            {/* numbers */}
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {[[Users, t("Learners"), s.learners, "text-blue-600 bg-blue-50 dark:bg-blue-950/50"], [ShoppingBag, t("Bought"), s.bought, "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50"],
                                    [Award, t("Finished"), s.finished, "text-amber-600 bg-amber-50 dark:bg-amber-950/50"], [Wallet, t("Earned"), money(s.revenue), "text-violet-600 bg-violet-50 dark:bg-violet-950/50"]].map(([Icon, label, value, tone]) => (
                                    <div key={label} className="flex items-center gap-3 rounded-2xl border border-gray-200/80 p-3 dark:border-gray-800">
                                        <span className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="h-4 w-4" /></span>
                                        <span><span className="block text-lg font-extrabold leading-tight text-gray-900 dark:text-white">{value}</span><span className="text-[11px] text-gray-500 dark:text-gray-400">{label}</span></span>
                                    </div>
                                ))}
                            </div>

                            {/* search and filter */}
                            {s.learners > 0 && (
                                <div className="flex flex-col gap-2 sm:flex-row">
                                    <span className="relative flex-1">
                                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search by name, email or phone")}
                                            className="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-800/50 dark:text-white" />
                                    </span>
                                    <div className="flex gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
                                        {FILTERS.map(([key, label]) => (
                                            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}
                                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${filter === key ? "bg-white text-gray-900 shadow-sm dark:bg-gray-950 dark:text-white" : "text-gray-500 hover:text-gray-800 dark:text-gray-400"}`}>{t(label)}</button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* the learners */}
                            {!rows.length ? (
                                <div className="rounded-2xl border border-dashed border-gray-300 py-8 sm:py-12 text-center dark:border-gray-700">
                                    <Users className="mx-auto h-8 w-8 text-gray-300" />
                                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{s.learners ? t("No learners match") : t("No one has bought or started this course yet.")}</p>
                                </div>
                            ) : (
                                <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200/80 dark:divide-gray-800 dark:border-gray-800">
                                    {rows.map((r) => {
                                        const access = ACCESS[r.access] || ACCESS.plan;
                                        return (
                                            <li key={r._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                                    <Avatar user={r} size="md" />
                                                    <div className="min-w-0">
                                                        <p className="flex flex-wrap items-center gap-2">
                                                            <span className="truncate font-semibold text-gray-900 dark:text-white">{r.fullName}</span>
                                                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${access.tone}`}><access.Icon className="h-3 w-3" /> {t(access.label)}{r.access === "bought" && r.paid ? ` · ${money(r.paid)}` : ""}</span>
                                                            {r.certificate && <span title={t("Certificate")} className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"><Award className="h-3 w-3" /> {t("Certificate")}</span>}
                                                        </p>
                                                        <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-gray-500 dark:text-gray-400">
                                                            <a href={`mailto:${r.email}`} className="inline-flex items-center gap-1 hover:text-blue-600"><Mail className="h-3 w-3" /> {r.email}</a>
                                                            {r.phone && <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1 hover:text-blue-600"><Phone className="h-3 w-3" /> {r.phone}</a>}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="w-full sm:w-52">
                                                    <div className="flex items-center justify-between text-xs">
                                                        <span className="font-semibold text-gray-700 dark:text-gray-300">{t("{{done}}/{{total}} lessons", { done: r.completed, total: r.total })}</span>
                                                        <span className="font-bold text-gray-900 dark:text-white">{r.percent}%</span>
                                                    </div>
                                                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                                                        <div className={`h-full rounded-full ${r.percent === 100 ? "bg-emerald-500" : "bg-blue-500"}`} style={{ width: `${r.percent}%` }} />
                                                    </div>
                                                    <p className="mt-1 text-[11px] text-gray-400">
                                                        {r.lastActive ? t("Active {{date}}", { date: formatDate(r.lastActive, { day: true, month: "short", year: true }) })
                                                            : r.boughtAt ? t("Bought {{date}}, not started", { date: formatDate(r.boughtAt, { day: true, month: "short", year: true }) }) : ""}
                                                    </p>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    )}
        </Modal>
    );
};

export default CourseLearners;
