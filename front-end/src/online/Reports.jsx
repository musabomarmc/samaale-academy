import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    AlertTriangle, BadgeDollarSign, CalendarCheck, ClipboardList, Download, FileDown, GraduationCap, Loader2, MonitorPlay, PlayCircle, TrendingUp, Users
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { dateLabel, inputClass, rateTone } from "./onlineKit.jsx";
import { PageHeading, money, monthLabel, primaryButton, secondaryButton } from "./teachingKit.jsx";
import { useT, formatDate } from "../i18n/online.js";
import ExportLink from "../components/ExportLink.jsx";

const DAY = 86400000;
const somaliDay = (ms = Date.now()) => new Date(ms + 3 * 3600000).toISOString().slice(0, 10);
// Each preset turns "now" into a [from, to] pair of Somalia days
const PRESETS = [
    ["7d", "Last 7 days", (now) => [somaliDay(now - 6 * DAY), somaliDay(now)]],
    ["30d", "Last 30 days", (now) => [somaliDay(now - 29 * DAY), somaliDay(now)]],
    ["month", "This month", (now) => [`${somaliDay(now).slice(0, 7)}-01`, somaliDay(now)]],
    ["last-month", "Last month", (now) => {
        const [y, m] = somaliDay(now).slice(0, 7).split("-").map(Number);
        const first = new Date(Date.UTC(y, m - 2, 1)), last = new Date(Date.UTC(y, m - 1, 0));
        return [first.toISOString().slice(0, 10), last.toISOString().slice(0, 10)];
    }],
    ["90d", "Last 90 days", (now) => [somaliDay(now - 89 * DAY), somaliDay(now)]],
    ["year", "This year", (now) => [`${somaliDay(now).slice(0, 4)}-01-01`, somaliDay(now)]]
];

const Section = ({ title, text, children, action, className = "" }) => (
    <section className={`break-inside-avoid rounded-3xl border border-gray-200/80 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 print:rounded-xl print:p-4 ${className}`}>
        <div className="mb-5 flex items-start justify-between gap-3">
            <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
                {text && <p className="text-sm text-gray-500 dark:text-gray-400">{text}</p>}
            </div>
            {action}
        </div>
        {children}
    </section>
);

const Kpi = ({ Icon, label, value, hint, tone }) => (
    <div className="break-inside-avoid rounded-2xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500 dark:text-gray-400">{label}</span>
            <span className={`rounded-xl p-2 ${tone}`}><Icon className="h-4 w-4" /></span>
        </div>
        <p className="mt-2 text-3xl font-extrabold text-gray-900 dark:text-white">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-gray-400">{hint}</p>}
    </div>
);

// Weekly attendance % as an area chart, with the low-attendance line
const AttendanceChart = ({ trend, threshold }) => {
    const t = useT();
    const W = 640, H = 200, P = { l: 34, r: 12, t: 14, b: 28 };
    const pts = trend.map((item, i) => ({ ...item, x: P.l + (trend.length === 1 ? (W - P.l - P.r) / 2 : (i / (trend.length - 1)) * (W - P.l - P.r)), y: item.rate == null ? null : P.t + (1 - item.rate / 100) * (H - P.t - P.b) }));
    const withRate = pts.filter((p) => p.y != null);
    if (!withRate.length) return <p className="py-6 sm:py-10 text-center text-sm text-gray-400">{t("No classes were marked in this period.")}</p>;
    const line = withRate.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const area = `${line} L${withRate.at(-1).x.toFixed(1)},${H - P.b} L${withRate[0].x.toFixed(1)},${H - P.b} Z`;
    const ty = P.t + (1 - threshold / 100) * (H - P.t - P.b);
    const every = Math.ceil(pts.length / 8);
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={t("Weekly attendance rate")}>
            <defs>
                <linearGradient id="att-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity="0.35" /><stop offset="100%" stopColor="#10b981" stopOpacity="0" /></linearGradient>
            </defs>
            {[0, 25, 50, 75, 100].map((v) => {
                const y = P.t + (1 - v / 100) * (H - P.t - P.b);
                return <g key={v}><line x1={P.l} x2={W - P.r} y1={y} y2={y} className="stroke-gray-100 dark:stroke-gray-800" /><text x={P.l - 6} y={y + 3} textAnchor="end" className="fill-gray-400 text-[10px]">{v}%</text></g>;
            })}
            <line x1={P.l} x2={W - P.r} y1={ty} y2={ty} stroke="#f59e0b" strokeDasharray="5 4" strokeWidth="1.5" />
            <text x={W - P.r} y={ty - 5} textAnchor="end" className="fill-amber-500 text-[10px] font-semibold">{t("Low · {{n}}%", { n: threshold })}</text>
            <path d={area} fill="url(#att-fill)" />
            <path d={line} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {withRate.map((p) => (
                <g key={p.week}>
                    <circle cx={p.x} cy={p.y} r="4" fill="white" stroke={p.rate < threshold ? "#f59e0b" : "#10b981"} strokeWidth="2.5"><title>{t("Week of {{week}}: {{rate}}% ({{present}} present, {{late}} late, {{absent}} absent)", { week: p.week, rate: p.rate, present: p.present, late: p.late, absent: p.absent })}</title></circle>
                </g>
            ))}
            {pts.map((p, i) => i % every === 0 && <text key={p.week} x={p.x} y={H - 8} textAnchor="middle" className="fill-gray-400 text-[10px]">{formatDate(`${p.week}T00:00:00Z`, { day: true, month: "short", timeZone: "UTC" })}</text>)}
        </svg>
    );
};

// Active / inactive / completed / dropped as a ring
const StudentsDonut = ({ s }) => {
    const t = useT();
    const parts = [["Active", s.active, "#10b981"], ["Inactive", s.inactive, "#f59e0b"], ["Completed", s.completed, "#3b82f6"], ["Dropped", s.dropped, "#9ca3af"]];
    const total = parts.reduce((n, p) => n + p[1], 0);
    const R = 54, C = 2 * Math.PI * R;
    let offset = 0;
    return (
        <div className="flex flex-col items-center gap-6 sm:flex-row">
            <svg viewBox="0 0 140 140" className="h-40 w-40 flex-shrink-0 -rotate-90" role="img" aria-label={t("Students by status")}>
                <circle cx="70" cy="70" r={R} fill="none" strokeWidth="16" className="stroke-gray-100 dark:stroke-gray-800" />
                {total > 0 && parts.map(([label, v, color]) => {
                    const len = (v / total) * C;
                    const el = <circle key={label} cx="70" cy="70" r={R} fill="none" stroke={color} strokeWidth="16" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} />;
                    offset += len;
                    return el;
                })}
                <text x="70" y="66" textAnchor="middle" transform="rotate(90 70 70)" className="fill-gray-900 text-[26px] font-extrabold dark:fill-white">{s.ongoing}</text>
                <text x="70" y="84" textAnchor="middle" transform="rotate(90 70 70)" className="fill-gray-400 text-[10px]">{t("in running courses")}</text>
            </svg>
            <ul className="w-full space-y-2.5">
                {parts.map(([label, v, color]) => (
                    <li key={label} className="flex items-center gap-3 text-sm">
                        <span className="h-3 w-3 rounded-full" style={{ background: color }} />
                        <span className="flex-1 text-gray-600 dark:text-gray-300">{t(label)}</span>
                        <span className="font-bold text-gray-900 dark:text-white">{v}</span>
                        <span className="w-10 text-right text-xs text-gray-400">{total ? Math.round((v / total) * 100) : 0}%</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

const Bars = ({ items, format = (v) => v, tone = "from-blue-600 to-indigo-500" }) => {
    const max = Math.max(1, ...items.map((i) => i.value));
    return (
        <ul className="space-y-3">
            {items.map((i) => (
                <li key={i.label}>
                    <div className="flex justify-between text-sm"><span className="truncate text-gray-700 dark:text-gray-300">{i.label}</span><span className="font-semibold text-gray-900 dark:text-white">{format(i.value)}</span></div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><div className={`h-full rounded-full bg-gradient-to-r ${tone}`} style={{ width: `${(i.value / max) * 100}%` }} /></div>
                </li>
            ))}
        </ul>
    );
};

const pct = (v) => (v == null ? "—" : `${v}%`);

// Online → Reports (admins: everything; teachers: their courses). "Download PDF" prints the page.
const Reports = () => {
    const t = useT();
    const { user, OnlineRequest } = useApi();
    const [params, setParams] = useSearchParams();
    const [courses, setCourses] = useState([]);
    const [loaded, setLoaded] = useState(null);     // { query, report }
    const [now] = useState(() => Date.now());
    const preset = params.get("range") || (params.get("from") ? "custom" : "30d");
    const [from, to] = preset === "custom" ? [params.get("from") || somaliDay(now - 29 * DAY), params.get("to") || somaliDay(now)] : (PRESETS.find((p) => p[0] === preset) || PRESETS[1])[2](now);
    const course = params.get("course") || "";
    const query = new URLSearchParams({ from, to, ...(course && { course }) }).toString();

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/manage/courses", { method: "GET" }).then((res) => !cancelled && setCourses(res.data || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/reports?${query}`, { method: "GET" }).then((res) => !cancelled && setLoaded({ query, report: res.data || null }));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query]);

    const update = (changes) => {
        const next = new URLSearchParams(params);
        for (const [k, v] of Object.entries(changes)) v ? next.set(k, v) : next.delete(k);
        setParams(next, { replace: true });
    };
    const isAdmin = user?.role === "admin";
    const report = loaded?.report;
    const loading = loaded?.query !== query;
    const courseTitle = courses.find((c) => c._id === course)?.title;

    return (
        <Page>
            <div className="print:hidden">
                <PageHeading title={t("Reports")} text={isAdmin ? t("Enrollment, attendance, completion, students and money across the Online program.") : t("How your courses are going.")}>
                    <ExportLink href={`/api/online/reports/export.csv?${query}`} className={secondaryButton}><Download className="h-4 w-4" /> {t("CSV")}</ExportLink>
                    <button type="button" onClick={() => window.print()} disabled={!report} className={primaryButton}><FileDown className="h-4 w-4" /> {t("Download PDF")}</button>
                </PageHeading>
            </div>

            <div className="flex flex-col gap-3 rounded-3xl border border-gray-200/80 bg-white p-3 dark:border-gray-800 dark:bg-gray-900 lg:flex-row lg:items-center print:hidden">
                <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="group" aria-label={t("Period")}>
                    {[...PRESETS.map(([k, label]) => [k, label]), ["custom", "Custom"]].map(([k, label]) => (
                        <button key={k} type="button" aria-pressed={preset === k} onClick={() => update(k === "custom" ? { range: "", from, to } : { range: k === "30d" ? "" : k, from: "", to: "" })}
                            className={`flex-shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${preset === k ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"}`}>{t(label)}</button>
                    ))}
                </div>
                {preset === "custom" && (
                    <div className="flex items-center gap-2">
                        <input type="date" aria-label={t("From")} value={from} max={to} onChange={(e) => update({ from: e.target.value })} className={`${inputClass} py-2`} />
                        <span className="text-gray-400">→</span>
                        <input type="date" aria-label={t("To")} value={to} min={from} max={somaliDay(now)} onChange={(e) => update({ to: e.target.value })} className={`${inputClass} py-2`} />
                    </div>
                )}
                <select aria-label={t("Course")} value={course} onChange={(e) => update({ course: e.target.value })} className={`${inputClass} py-2 lg:ml-auto lg:w-64`}>
                    <option value="">{isAdmin ? t("All courses") : t("All my courses")}</option>
                    {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
            </div>

            {/* Printed letterhead */}
            <div className="hidden border-b-2 border-gray-900 pb-4 print:block">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-700">{t("Samaale Academy · Online program")}</p>
                <h1 className="mt-1 text-3xl font-extrabold text-gray-900">{t("Program report")}</h1>
                <p className="mt-1 text-sm text-gray-600">{dateLabel(from)} – {dateLabel(to)}{" · "}{courseTitle || (isAdmin ? t("All courses") : t("My courses"))}</p>
                {report && <p className="text-xs text-gray-400">{t("Generated {{date}} by {{name}}", { date: formatDate(report.generatedAt, { day: true, month: "short", year: true, time: true }), name: user?.fullName })}</p>}
            </div>

            {!report ? (
                <div className="flex justify-center py-14 sm:py-24"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : (
                <div className={`space-y-6 transition-opacity ${loading ? "opacity-50" : ""}`}>
                    <div className={`grid grid-cols-2 gap-4 ${report.money ? "lg:grid-cols-5 print:grid-cols-5" : "lg:grid-cols-4 print:grid-cols-4"}`}>
                        <Kpi Icon={ClipboardList} label={t("New applications")} value={report.applications.total} hint={t("{{v0}} approved · {{pending}} waiting", { v0: report.applications.approved + report.applications.completed, pending: report.applications.pending })} tone="bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400" />
                        <Kpi Icon={CalendarCheck} label={t("Attendance")} value={pct(report.attendance.rate)} hint={(report.attendance.sessions === 1 ? t("1 class marked") : t("{{n}} classes marked", { n: report.attendance.sessions }))} tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400" />
                        <Kpi Icon={Users} label={t("Active students")} value={report.students.active} hint={t("{{inactive}} inactive · {{enrolled}} enrolled", { inactive: report.students.inactive, enrolled: report.students.enrolled })} tone="bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400" />
                        <Kpi Icon={GraduationCap} label={t("Completed")} value={report.students.completed} hint={t("{{dropped}} dropped", { dropped: report.students.dropped })} tone="bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400" />
                        {report.money && <Kpi Icon={BadgeDollarSign} label={t("Net income")} value={money(report.money.net)} hint={t("{{v0}} in · {{v1}} salaries", { v0: money(report.money.revenue), v1: money(report.money.salaries) })} tone="bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400" />}
                    </div>

                    <div className="grid gap-6 lg:grid-cols-5 print:grid-cols-1">
                        <Section title={t("Weekly attendance")} text={t("Present and late ÷ classes held, per school week (Saturday to Friday).")} className="lg:col-span-3">
                            <AttendanceChart trend={report.trend} threshold={report.rules.lowThreshold} />
                            <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
                                {[["Present", report.attendance.present, "text-emerald-600"], ["Late", report.attendance.late, "text-amber-600"], ["Absent", report.attendance.absent, "text-red-600"], ["Excused", report.attendance.excused, "text-gray-500"]].map(([l, v, c]) => (
                                    <div key={l} className="rounded-xl bg-gray-50 py-2 dark:bg-gray-800/60"><dt className="text-[11px] uppercase tracking-wider text-gray-400">{t(l)}</dt><dd className={`text-lg font-bold ${c}`}>{v}</dd></div>
                                ))}
                            </dl>
                        </Section>
                        <Section title={t("Active vs inactive")} text={t("Active = attended in the last {{activeWindowDays}} days.", { activeWindowDays: report.rules.activeWindowDays })} className="lg:col-span-2">
                            <StudentsDonut s={report.students} />
                        </Section>
                    </div>

                    <Section title={t("Courses")} text={t("Enrollment, completion, attendance and lesson progress for each course.")}>
                        {!report.courses.length ? <EmptyState Icon={GraduationCap} title={t("No courses")} /> : (
                            <div className="-mx-6 overflow-x-auto px-6 print:mx-0 print:px-0">
                                <table className="w-full min-w-[720px] text-sm">
                                    <thead>
                                        <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wider text-gray-400 dark:border-gray-800">
                                            {["Course", "Waiting", "Enrolled", "Active", "Completed", "Dropped", "Completion", "Attendance", "Lessons", ...(report.money ? ["Fees"] : [])].map((h, i) => <th key={h} className={`pb-3 font-semibold ${i ? "text-right" : ""}`}>{t(h)}</th>)}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {report.courses.map((c) => (
                                            <tr key={c._id} className="break-inside-avoid">
                                                <td className="py-3 pr-3 font-semibold text-gray-900 dark:text-white">{c.title}{c.capacity ? <span className="block text-xs font-normal text-gray-400">{t("{{enrolled}}/{{capacity}} places", c)}</span> : null}</td>
                                                <td className="py-3 text-right text-gray-600 dark:text-gray-300">{c.applied}</td>
                                                <td className="py-3 text-right font-semibold text-gray-900 dark:text-white">{c.enrolled}</td>
                                                <td className="py-3 text-right text-gray-600 dark:text-gray-300">{c.active}</td>
                                                <td className="py-3 text-right text-gray-600 dark:text-gray-300">{c.completed}</td>
                                                <td className="py-3 text-right text-gray-600 dark:text-gray-300">{c.dropped}</td>
                                                <td className="py-3 text-right text-gray-600 dark:text-gray-300">{pct(c.completion)}</td>
                                                <td className={`py-3 text-right font-bold ${rateTone(c.attendance)}`}>{pct(c.attendance)}</td>
                                                <td className="py-3 text-right text-gray-600 dark:text-gray-300">{c.lessons}{c.lessonProgress != null && <span className="block text-xs text-gray-400">{t("{{n}}% done", { n: c.lessonProgress })}</span>}</td>
                                                {report.money && <td className="py-3 text-right font-semibold text-gray-900 dark:text-white">{c.fees ? money(c.fees) : "—"}</td>}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Section>

                    <Section title={t("Students with low attendance")} text={t("Under {{lowThreshold}}% in this period (change the limit in Settings).", { lowThreshold: report.rules.lowThreshold })}
                        action={report.lowAttendance.length > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"><AlertTriangle className="h-3.5 w-3.5" /> {report.lowAttendance.length}</span>}>
                        {!report.lowAttendance.length ? <p className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">{t("Everyone is at or above {{n}}%.", { n: report.rules.lowThreshold })}</p> : (
                            <ul className="grid gap-2 md:grid-cols-2 print:grid-cols-2">
                                {report.lowAttendance.map((r) => (
                                    <li key={`${r.courseId}-${r.student._id}`} className="break-inside-avoid">
                                        <Link to={`/online/students/${r.student._id}`} className="flex items-center gap-3 rounded-2xl border border-gray-100 p-3 hover:border-amber-300 dark:border-gray-800">
                                            <Avatar user={r.student} size="sm" />
                                            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{r.student.fullName}</span><span className="block truncate text-xs text-gray-500">{r.course} · {t("{{absent}} absent, {{late}} late", r)}</span></span>
                                            <span className={`text-lg font-extrabold ${rateTone(r.rate)}`}>{r.rate}%</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>

                    {report.money && (
                        <div className="grid gap-6 lg:grid-cols-5 print:grid-cols-1">
                            <Section title={t("Money in and out")} text={t("Plan payments and course fees confirmed, and teacher salaries paid, by month.")} className="lg:col-span-3">
                                {!report.money.months.length ? <p className="py-5 sm:py-8 text-center text-sm text-gray-400">{t("No payments in this period.")}</p> : (
                                    <div className="flex h-48 items-end gap-4">
                                        {report.money.months.map((m) => {
                                            const max = Math.max(1, ...report.money.months.flatMap((x) => [x.revenue, x.salaries]));
                                            return (
                                                <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                                                    <div className="flex h-full w-full items-end justify-center gap-1.5">
                                                        <span className="w-1/3 max-w-[28px] rounded-t-lg bg-gradient-to-t from-emerald-600 to-emerald-400" style={{ height: `${Math.max(2, (m.revenue / max) * 100)}%` }} title={t("Revenue {{v0}}", { v0: money(m.revenue) })} />
                                                        <span className="w-1/3 max-w-[28px] rounded-t-lg bg-gradient-to-t from-rose-500 to-rose-300" style={{ height: `${Math.max(2, (m.salaries / max) * 100)}%` }} title={t("Salaries {{v0}}", { v0: money(m.salaries) })} />
                                                    </div>
                                                    <span className="text-xs text-gray-500">{monthLabel(m.month, "short")}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                                <div className="mt-4 flex flex-wrap gap-4 text-sm">
                                    <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded bg-emerald-500" /> {t("Revenue")} <strong>{money(report.money.revenue)}</strong> <span className="text-gray-400">({(report.money.payments === 1 ? t("1 payment") : t("{{n}} payments", { n: report.money.payments }))})</span></span>
                                    <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded bg-rose-400" /> {t("Salaries")} <strong>{money(report.money.salaries)}</strong></span>
                                    <span className={`ml-auto inline-flex items-center gap-1 font-bold ${report.money.net >= 0 ? "text-emerald-600" : "text-red-600"}`}><TrendingUp className="h-4 w-4" /> {t("Net")} {money(report.money.net)}</span>
                                </div>
                            </Section>
                            <Section title={t("Revenue by method and plan")} className="lg:col-span-2">
                                {!report.money.methods.length ? <p className="py-5 sm:py-8 text-center text-sm text-gray-400">{t("No revenue in this period.")}</p> : (
                                    <div className="space-y-6">
                                        <Bars items={report.money.methods.map((m) => ({ label: m.name, value: m.total }))} format={money} tone="from-emerald-600 to-teal-400" />
                                        <Bars items={report.money.plans.map((m) => ({ label: m.name, value: m.total }))} format={money} />
                                    </div>
                                )}
                            </Section>
                        </div>
                    )}

                    {report.learners && (
                        <Section title={t("Online and self-paced learners")} text={t("Online = scheduled classes with teachers. Self-paced = the video courses with a plan.")}>
                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 p-5 dark:from-blue-950/40 dark:to-indigo-950/30">
                                    <p className="flex items-center gap-2 text-sm font-bold text-blue-900 dark:text-blue-200"><MonitorPlay className="h-4 w-4" /> {t("Online program")}</p>
                                    <dl className="mt-3 grid grid-cols-2 gap-3">
                                        <div><dt className="text-xs text-blue-800/70 dark:text-blue-200/70">{t("New enrollments")}</dt><dd className="text-2xl font-extrabold text-gray-900 dark:text-white">{report.learners.online.newEnrollments}</dd></div>
                                        <div><dt className="text-xs text-blue-800/70 dark:text-blue-200/70">{t("Enrolled now")}</dt><dd className="text-2xl font-extrabold text-gray-900 dark:text-white">{report.learners.online.enrolled}</dd></div>
                                    </dl>
                                </div>
                                <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 p-5 dark:from-emerald-950/40 dark:to-teal-950/30">
                                    <p className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200"><PlayCircle className="h-4 w-4" /> {t("Self-paced courses")}</p>
                                    <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                        <div><dt className="text-xs text-emerald-800/70 dark:text-emerald-200/70">{t("Learning")}</dt><dd className="text-2xl font-extrabold text-gray-900 dark:text-white">{report.learners.selfPaced.active}</dd></div>
                                        <div><dt className="text-xs text-emerald-800/70 dark:text-emerald-200/70">{t("Free trials")}</dt><dd className="text-2xl font-extrabold text-gray-900 dark:text-white">{report.learners.selfPaced.trials}</dd></div>
                                        <div><dt className="text-xs text-emerald-800/70 dark:text-emerald-200/70">{t("Plans / courses sold")}</dt><dd className="text-2xl font-extrabold text-gray-900 dark:text-white">{report.learners.selfPaced.plansSold} / {report.learners.selfPaced.coursesSold ?? 0}</dd></div>
                                        <div><dt className="text-xs text-emerald-800/70 dark:text-emerald-200/70">{t("Paying now")}</dt><dd className="text-2xl font-extrabold text-gray-900 dark:text-white">{report.learners.selfPaced.payingNow}</dd></div>
                                    </dl>
                                </div>
                            </div>
                            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{t("{{n}} learner(s) did both in this period.", { n: report.learners.both })}{report.money ? ` ${t("Income: plans {{plans}} · course fees {{fees}}.", { plans: money(report.money.planRevenue), fees: money(report.money.feeRevenue) })}${report.money.courseRevenue ? ` ${t("Single courses: {{amount}}.", { amount: money(report.money.courseRevenue) })}` : ""}` : ""}</p>
                        </Section>
                    )}

                    {report.teachers && (
                        <Section title={t("Teachers")} text={t("Across all their courses (not limited to the period).")}>
                            {!report.teachers.length ? <p className="text-sm text-gray-500">{t("No teacher is assigned to a course yet.")}</p> : (
                                <div className="-mx-6 overflow-x-auto px-6 print:mx-0 print:px-0">
                                    <table className="w-full min-w-[640px] text-sm">
                                        <thead>
                                            <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wider text-gray-400 dark:border-gray-800">
                                                {["Teacher", "Courses", "Students", "Classes", "Attendance", "Completion", "Rating", "Lessons"].map((h, i) => <th key={h} className={`pb-3 font-semibold ${i ? "text-right" : ""}`}>{t(h)}</th>)}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                            {report.teachers.map((teacher) => (
                                                <tr key={teacher._id}>
                                                    <td className="py-3 pr-3"><Link to={`/online/teachers/${teacher._id}`} className="flex items-center gap-2 font-semibold text-gray-900 hover:underline dark:text-white"><Avatar user={teacher} size="sm" /> {teacher.fullName}</Link></td>
                                                    <td className="py-3 text-right">{teacher.courses}</td>
                                                    <td className="py-3 text-right">{teacher.students}</td>
                                                    <td className="py-3 text-right">{teacher.sessions}</td>
                                                    <td className={`py-3 text-right font-bold ${rateTone(teacher.attendance)}`}>{pct(teacher.attendance)}</td>
                                                    <td className="py-3 text-right">{pct(teacher.completion)}</td>
                                                    <td className="py-3 text-right">{teacher.rating ? `★ ${teacher.rating.average.toFixed(1)}` : "—"}</td>
                                                    <td className="py-3 text-right">{teacher.lessons}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </Section>
                    )}
                    <p className="text-center text-xs text-gray-400">{t("Attendance follows Settings: excused classes beyond the allowed number count as absences for each student.")}</p>
                </div>
            )}
        </Page>
    );
};

export default Reports;
