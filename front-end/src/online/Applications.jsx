import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, ChevronDown, ClipboardList, Download, FileText, Loader2, Search, X } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, FEE_STATUS, STATUS, dateLabel, inputClass } from "./onlineKit.jsx";
import { useT } from "../i18n/online.js";
import PageBackground from "../components/PageBackground.jsx";
// The page picture: a bright desk with plants and a computer. Kept as the original PNG (no recompression) for the best quality.
import deskBackground from "../assets/backgrounds/applications-desk.png";
import ExportLink from "../components/ExportLink.jsx";

const TABS = [["", "All"], ["pending", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"], ["withdrawn", "Withdrawn"]];

const ApplicationRow = ({ app, onReviewed }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [open, setOpen] = useState(app.status === "pending");
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState("");

    const review = async (decision) => {
        setError("");
        if (decision === "reject" && !note.trim()) return setError(t("Please write the reason for the rejection; the student will see it."));
        setBusy(decision);
        const res = await OnlineRequest(`/applications/${app._id}`, { method: "PATCH", body: { decision, note } });
        setBusy(null);
        if (res.success) onReviewed(res.message);
        else setError(res.message);
    };
    return (
        <li className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800">
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-3 p-4 text-left">
                <Avatar user={app.student} size="sm" />
                <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-gray-900 dark:text-white">{app.student?.fullName || t("Deleted student")}</span>
                    <span className="block truncate text-xs text-gray-500 dark:text-gray-400"><span className="font-mono">{app.code}</span> · {app.course?.title} · {dateLabel(app.createdAt)}</span>
                </span>
                {["unpaid", "pending", "paid", "waived"].includes(app.fee?.status) && <span className="hidden sm:inline-flex"><Badge tone={FEE_STATUS[app.fee.status].tone}>{FEE_STATUS[app.fee.status].label}</Badge></span>}
                <Badge tone={STATUS[app.status].tone}>{STATUS[app.status].label}</Badge>
                <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && (
                <div className="border-t border-gray-100 dark:border-gray-800 p-4 space-y-4">
                    <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                        <div><dt className="text-xs text-gray-500">{t("Email")}</dt><dd className="break-all text-gray-900 dark:text-gray-100">{app.student?.email}</dd></div>
                        <div><dt className="text-xs text-gray-500">{t("Phone")}</dt><dd className="text-gray-900 dark:text-gray-100">{app.phone}</dd></div>
                        <div><dt className="text-xs text-gray-500">{t("Previous education")}</dt><dd className="text-gray-900 dark:text-gray-100">{app.previousEducation}</dd></div>
                        <div><dt className="text-xs text-gray-500">{t("Country")}</dt><dd className="text-gray-900 dark:text-gray-100">{app.student?.country || "—"}</dd></div>
                    </dl>
                    {app.motivation && <p className="rounded-xl bg-gray-50 dark:bg-gray-800/60 p-3 text-sm text-gray-700 dark:text-gray-300">“{app.motivation}”</p>}
                    {app.documents?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {app.documents.map((doc) => (
                                <a key={doc.filename} href={`/api/online/applications/${app._id}/documents/${doc.filename}`} target="_blank" rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-2.5 py-1.5 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">
                                    <FileText className="h-3.5 w-3.5" /> {doc.originalName}
                                </a>
                            ))}
                        </div>
                    )}
                    {app.review?.reviewedAt && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">{app.review.reviewedBy ? t("Reviewed {{date}} by {{name}}", { date: dateLabel(app.review.reviewedAt), name: app.review.reviewedBy.fullName }) : t("Reviewed {{date}}", { date: dateLabel(app.review.reviewedAt) })}{app.review.note ? ` — “${app.review.note}”` : ""}
                        </p>
                    )}
                    {app.status === "pending" && (
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder={t("Note to the student (required when rejecting)")} aria-label={t("Note to the student")} className={`${inputClass} flex-1`} />
                            <div className="flex gap-2">
                                <button type="button" onClick={() => review("reject")} disabled={!!busy} className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 dark:border-red-900 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-60">
                                    {busy === "reject" ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} {t("Reject")}</button>
                                <button type="button" onClick={() => review("approve")} disabled={!!busy} className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
                                    {busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {t("Approve")}</button>
                            </div>
                        </div>
                    )}
                    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                </div>
            )}
        </li>
    );
};

// Online → Applications: review students' applications
const Applications = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [params, setParams] = useSearchParams();
    const [result, setResult] = useState(null);
    const [courses, setCourses] = useState([]);
    const [message, setMessage] = useState("");
    const [round, setRound] = useState(0);
    const live = useLiveRound();
    const filters = { status: params.get("status") || "", course: params.get("course") || "", from: params.get("from") || "", to: params.get("to") || "", q: params.get("q") || "" };
    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/manage/courses", { method: "GET" }).then((res) => !cancelled && setCourses(res.data || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(() => {
            OnlineRequest(`/applications${query ? `?${query}` : ""}`, { method: "GET" }).then((res) => !cancelled && setResult((old) => (res.success || !old ? res : old)));
        }, filters.q ? 300 : 0);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, round, live]);

    const setFilter = (key, value) => {
        const next = new URLSearchParams(params);
        if (value) next.set(key, value);
        else next.delete(key);
        setParams(next, { replace: true });
    };
    const counts = result?.counts || {};
    const total = Object.values(counts).reduce((a, b) => a + b, 0);

    return (
        <div className="relative isolate [clip-path:inset(0)]">
        {/* centred on the desk and screen; a white veil keeps the list easy to read over the colourful picture */}
        <PageBackground image={deskBackground} position="center 42%" light="bg-white/60 sm:bg-gradient-to-r sm:from-white/75 sm:via-white/55 sm:to-white/65" />
        <Page>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">{t("Online program")}</p>
                    <h1 className="mt-1 text-3xl font-extrabold text-gray-900 dark:text-white">{t("Applications")}</h1>
                </div>
                <ExportLink href={`/api/online/applications/export.csv${query ? `?${query}` : ""}`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <Download className="h-4 w-4" /> {t("Export to Excel (CSV)")}</ExportLink>
            </div>

            <div className="flex flex-wrap gap-1 rounded-2xl bg-gray-100 dark:bg-gray-800/60 p-1 w-fit">
                {TABS.map(([value, label]) => (
                    <button key={label} type="button" onClick={() => setFilter("status", value)} aria-pressed={filters.status === value}
                        className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${filters.status === value ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow" : "text-gray-600 dark:text-gray-400"}`}>
                        {t(label)} <span className="text-xs text-gray-400">{value ? counts[value] || 0 : total}</span>
                    </button>
                ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="relative sm:col-span-2 lg:col-span-1">
                    <span className="sr-only">{t("Search by name, email or application ID")}</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input type="search" value={filters.q} onChange={(e) => setFilter("q", e.target.value)} placeholder={t("Name, email or APP-…")} className={`${inputClass} pl-9`} />
                </label>
                <select aria-label={t("Course")} value={filters.course} onChange={(e) => setFilter("course", e.target.value)} className={inputClass}>
                    <option value="">{t("All courses")}</option>
                    {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
                <input type="date" aria-label={t("From date")} value={filters.from} onChange={(e) => setFilter("from", e.target.value)} className={inputClass} />
                <input type="date" aria-label={t("To date")} value={filters.to} onChange={(e) => setFilter("to", e.target.value)} className={inputClass} />
            </div>

            {message && <p role="status" className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">{message}</p>}

            {!result ? (
                <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : !result.data?.length ? (
                <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800">
                    <EmptyState Icon={ClipboardList} title={t("No applications found")} text={query ? t("Try different filters.") : t("Applications appear here when students apply for a published, open course.")}
                        action={!query && <Link to="/online/manage" className="text-sm font-semibold text-blue-600">{t("Manage courses")}</Link>} />
                </div>
            ) : (
                <ul className="space-y-3">
                    {result.data.map((app) => <ApplicationRow key={app._id} app={app} onReviewed={(text) => { setMessage(text); setRound((n) => n + 1); }} />)}
                </ul>
            )}
        </Page>
        </div>
    );
};

export default Applications;
