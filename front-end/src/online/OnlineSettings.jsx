import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    BellRing, CalendarCheck, Calculator, CheckCircle2, CircleSlash, CreditCard, ExternalLink, Globe2, Languages, Loader2, Mail, MonitorSmartphone, Save, Scale,
    Server, ShieldCheck, Smartphone, Tag, Undo2, UserCheck, Wallet
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { Page } from "../components/DashboardKit.jsx";
import { inputClass } from "./onlineKit.jsx";
import { Notice, PageHeading, primaryButton, secondaryButton } from "./teachingKit.jsx";
import { useT } from "../i18n/online.js";

const Card = ({ Icon, title, text, children }) => (
    <section className="rounded-3xl border border-gray-200/80 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-5 flex items-start gap-3">
            <span className="rounded-2xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"><Icon className="h-5 w-5" /></span>
            <span>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
                {text && <p className="text-sm text-gray-500 dark:text-gray-400">{text}</p>}
            </span>
        </div>
        <div className="divide-y divide-gray-100 dark:divide-gray-800">{children}</div>
    </section>
);

// One setting: label and explanation on the left, the control on the right
const Row = ({ label, hint, children, htmlFor }) => (
    <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
        <label htmlFor={htmlFor} className="min-w-0 sm:max-w-md">
            <span className="block text-sm font-semibold text-gray-900 dark:text-white">{label}</span>
            {hint && <span className="block text-xs text-gray-500 dark:text-gray-400">{hint}</span>}
        </label>
        <div className="flex-shrink-0">{children}</div>
    </div>
);

const Toggle = ({ id, checked, onChange, label }) => (
    <label htmlFor={id} className="relative inline-flex cursor-pointer items-center">
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" aria-label={label} />
        <span className="h-7 w-12 rounded-full bg-gray-300 transition peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 dark:bg-gray-700" />
        <span className="absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
    </label>
);

const NumberBox = ({ id, value, onChange, min, max, suffix, step = 1 }) => (
    <span className="inline-flex items-center gap-2">
        <input id={id} type="number" min={min} max={max} step={step} value={value} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} className={`${inputClass} w-24 text-center`} />
        {suffix && <span className="text-sm text-gray-500 dark:text-gray-400">{suffix}</span>}
    </span>
);

// Same formula as the server (back-end/utils/onlineEnrollments.js → rateOf)
const previewRate = (c, rules) => {
    const over = rules.excusedLimit > 0 ? Math.max(0, c.excused - rules.excusedLimit) : 0;
    const total = c.present + c.late + c.absent + over;
    return total ? Math.round(((c.present + c.late * rules.lateWeight) / total) * 100) : null;
};

// The academy-wide settings as the server stores them (empty = use the default)
const platformOf = (p = {}) => ({
    defaultLanguage: p.defaultLanguage || "auto",
    disabledPayments: [...(p.disabledPayments || [])], planPrices: { ...p.planPrices }, coursePrices: { ...p.coursePrices },
    trialDays: p.trialDays ?? "", trialDailyVideos: p.trialDailyVideos ?? "", maxDevices: p.maxDevices ?? "",
    idleMinutes: p.idleMinutes ?? 0, inactiveDays: p.inactiveDays ?? 0
});
const blankToNull = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
const platformBody = (p) => ({
    ...p, trialDays: blankToNull(p.trialDays), trialDailyVideos: blankToNull(p.trialDailyVideos), maxDevices: blankToNull(p.maxDevices),
    planPrices: Object.fromEntries(Object.entries(p.planPrices).map(([k, v]) => [k, blankToNull(v)])),
    coursePrices: Object.fromEntries(Object.entries(p.coursePrices).map(([k, v]) => [k, blankToNull(v)]))
});

const StatusLine = ({ ok, label, hint }) => (
    <li className="flex items-start gap-2.5 py-2">
        {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-500" /> : <CircleSlash className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />}
        <span className="min-w-0"><span className="block text-sm font-semibold text-gray-900 dark:text-white">{label}</span><span className="block text-xs text-gray-500 dark:text-gray-400">{hint}</span></span>
    </li>
);

// Online → Settings (admins)
const OnlineSettings = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [saved, setSaved] = useState(null);
    const [form, setForm] = useState(null);
    const [message, setMessage] = useState(null);
    const [busy, setBusy] = useState(false);
    const [sample, setSample] = useState({ present: 14, late: 3, absent: 2, excused: 5 });

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/settings", { method: "GET" }).then((res) => {
            if (cancelled || !res.success) return;
            setSaved(res.data);
            setForm({ ...res.data, edit: platformOf(res.data.platform) });
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!form) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    const set = (section, key, value) => setForm({ ...form, [section]: { ...form[section], [key]: value } });
    const a = form.attendance, n = form.notifications, p = form.program, pl = form.edit;
    const info = saved.platform;
    const setPl = (patch) => setForm({ ...form, edit: { ...pl, ...patch } });
    const dirty = JSON.stringify({ a, n, p, pl: platformBody(pl) }) !== JSON.stringify({ a: saved.attendance, n: saved.notifications, p: saved.program, pl: platformBody(platformOf(saved.platform)) });
    const save = async () => {
        setBusy(true);
        const res = await OnlineRequest("/settings", { method: "PUT", body: { attendance: a, notifications: n, program: p, platform: platformBody(pl) } });
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) {
            setSaved(res.data);
            setForm({ ...res.data, edit: platformOf(res.data.platform) });
        }
    };
    const rate = previewRate(sample, { lateWeight: a.lateWeight || 1, excusedLimit: Number(a.excusedLimit) || 0 });

    return (
        <Page>
            <PageHeading title={t("Settings")} text={t("Rules and defaults for the Online program and the academy. Changes apply straight away.")} />
            <Notice message={message} />

            <div className="grid gap-6 xl:grid-cols-3">
                <div className="space-y-6 xl:col-span-2">
                    <Card Icon={CalendarCheck} title={t("Attendance rules")} text={t("How teachers mark classes and how attendance percentages are worked out.")}>
                        <Row label={t("Late after")} hint={t("Students who join more than this many minutes after the start are marked Late.")} htmlFor="late">
                            <NumberBox id="late" value={a.lateAfterMinutes} min={1} max={120} suffix="minutes" onChange={(v) => set("attendance", "lateAfterMinutes", v)} />
                        </Row>
                        <Row label={t("A late arrival counts as")} hint={t("Full attendance, or half a class.")}>
                            <div className="inline-flex rounded-xl bg-gray-100 p-1 dark:bg-gray-800" role="radiogroup" aria-label={t("A late arrival counts as")}>
                                {[[1, "Attended"], [0.5, "Half"]].map(([v, label]) => (
                                    <button key={v} type="button" role="radio" aria-checked={a.lateWeight === v} onClick={() => set("attendance", "lateWeight", v)}
                                        className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${a.lateWeight === v ? "bg-white text-gray-900 shadow dark:bg-gray-900 dark:text-white" : "text-gray-500"}`}>{t(label)}</button>
                                ))}
                            </div>
                        </Row>
                        <Row label={t("Excused absences allowed")} hint={t("Per student, per course. Excused classes beyond this count as absences. 0 = no limit.")} htmlFor="excused">
                            <NumberBox id="excused" value={a.excusedLimit} min={0} max={50} suffix="classes" onChange={(v) => set("attendance", "excusedLimit", v)} />
                        </Row>
                        <Row label={t("Low attendance warning")} hint={t("Students under this percentage are flagged in Reports.")} htmlFor="low">
                            <span className="flex items-center gap-3">
                                <input type="range" min={1} max={100} value={a.lowThreshold || 1} onChange={(e) => set("attendance", "lowThreshold", Number(e.target.value))} aria-label={t("Low attendance percentage")} className="w-32 accent-amber-500" />
                                <NumberBox id="low" value={a.lowThreshold} min={1} max={100} suffix="%" onChange={(v) => set("attendance", "lowThreshold", v)} />
                            </span>
                        </Row>
                        <Row label={t("Active student window")} hint={t("A student counts as Active if they attended within this many days.")} htmlFor="window">
                            <NumberBox id="window" value={a.activeWindowDays} min={1} max={90} suffix="days" onChange={(v) => set("attendance", "activeWindowDays", v)} />
                        </Row>
                        <Row label={t("Alert after absences in a row")} hint={t("Teachers and admins get a notification when a student misses this many classes in a row. 0 = off.")} htmlFor="streak">
                            <NumberBox id="streak" value={a.absenceAlertAfter} min={0} max={20} suffix="classes" onChange={(v) => set("attendance", "absenceAlertAfter", v)} />
                        </Row>
                        <Row label={t("Email absent students")} hint={t("When attendance is submitted, students marked Absent get an email.")} htmlFor="emailAbsent">
                            <Toggle id="emailAbsent" label={t("Email absent students")} checked={a.emailAbsentStudents} onChange={(v) => set("attendance", "emailAbsentStudents", v)} />
                        </Row>
                    </Card>

                    <Card Icon={BellRing} title={t("Notifications")} text={t("In-app notifications (the bell) are always on. Choose which emails are sent too.")}>
                        <Row label={t("Email students")} hint={t("Application decisions, grades, course moves and removals.")} htmlFor="emailStudents">
                            <Toggle id="emailStudents" label={t("Email students")} checked={n.emailStudents} onChange={(v) => set("notifications", "emailStudents", v)} />
                        </Row>
                        <Row label={t("Email teachers")} hint={t("Course assignments and salary payments.")} htmlFor="emailTeachers">
                            <Toggle id="emailTeachers" label={t("Email teachers")} checked={n.emailTeachers} onChange={(v) => set("notifications", "emailTeachers", v)} />
                        </Row>
                        <Row label={t("New lesson alerts")} hint={t("Tell enrolled students when a lesson is published.")} htmlFor="newLesson">
                            <Toggle id="newLesson" label={t("New lesson alerts")} checked={n.newLessonAlerts} onChange={(v) => set("notifications", "newLessonAlerts", v)} />
                        </Row>
                    </Card>

                    <Card Icon={Globe2} title={t("Program details")} text={t("Shown to students and used as defaults for new courses.")}>
                        <Row label={t("Support email")} htmlFor="supportEmail">
                            <input id="supportEmail" type="email" value={p.supportEmail} onChange={(e) => set("program", "supportEmail", e.target.value)} placeholder={t("online@samaaleacademy.com")} className={`${inputClass} sm:w-72`} />
                        </Row>
                        <Row label={t("Support WhatsApp")} htmlFor="supportWhatsapp">
                            <input id="supportWhatsapp" value={p.supportWhatsapp} onChange={(e) => set("program", "supportWhatsapp", e.target.value)} placeholder="+252 61 …" className={`${inputClass} sm:w-72`} />
                        </Row>
                        <Row label={t("Class time zone")} hint={t("Shown next to class times.")} htmlFor="tz">
                            <input id="tz" value={p.classTimezone} onChange={(e) => set("program", "classTimezone", e.target.value)} className={`${inputClass} sm:w-72`} />
                        </Row>
                        <Row label={t("Default course capacity")} hint={t("Suggested for new courses. 0 = no limit.")} htmlFor="capacity">
                            <NumberBox id="capacity" value={p.defaultCapacity} min={0} max={10000} suffix="students" onChange={(v) => set("program", "defaultCapacity", v)} />
                        </Row>
                    </Card>

                    <Card Icon={Languages} title={t("Language and currency")} text={t("For visitors who have not chosen a language yet. Everyone can still switch with EN | SO.")}>
                        <Row label={t("Default language")}>
                            <div className="inline-flex flex-wrap rounded-xl bg-gray-100 p-1 dark:bg-gray-800" role="radiogroup" aria-label={t("Default language")}>
                                {[["auto", t("Visitor's browser")], ["so", "Af-Soomaali"], ["en", "English"]].map(([v, label]) => (
                                    <button key={v} type="button" role="radio" lang={v} aria-checked={pl.defaultLanguage === v} onClick={() => setPl({ defaultLanguage: v })}
                                        className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${pl.defaultLanguage === v ? "bg-white text-gray-900 shadow dark:bg-gray-900 dark:text-white" : "text-gray-500"}`}>{label}</button>
                                ))}
                            </div>
                        </Row>
                        <Row label={t("Currency")} hint={t("Prices, fees and salaries are in US dollars, as with mobile money in Somalia.")}>
                            <span className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-200">USD ($)</span>
                        </Row>
                    </Card>

                    <Card Icon={Smartphone} title={t("Payment numbers")} text={t("Where learners send plan payments and course fees. The names and numbers are set in the server's .env file; switch each one on or off here.")}>
                        {(info.payments || []).length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">{t("No payment number is set in .env yet.")}</p>}
                        {(info.payments || []).map((m) => {
                            const on = !pl.disabledPayments.includes(m.id);
                            return (
                                <Row key={m.id} htmlFor={`pay-${m.id}`}
                                    label={<span className="flex flex-wrap items-center gap-2">{m.name} {!on && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase text-gray-500 dark:bg-gray-800">{t("Off")}</span>}</span>}
                                    hint={<span className="font-mono">{m.number}<span className="font-sans">{[m.provider, m.accountName].filter(Boolean).map((x) => ` · ${x}`).join("")}</span></span>}>
                                    <Toggle id={`pay-${m.id}`} label={`${m.name} ${m.number}`} checked={on}
                                        onChange={(v) => setPl({ disabledPayments: v ? pl.disabledPayments.filter((id) => id !== m.id) : [...pl.disabledPayments, m.id] })} />
                                </Row>
                            );
                        })}
                    </Card>

                    <Card Icon={Tag} title={t("Prices and free trial")} text={t("Self-paced video courses: plans, and single courses bought one at a time. Leave a price empty to keep the default (in grey).")}>
                        {(info.plans || []).map((plan) => (
                            <Row key={plan.id} label={t(plan.name)} htmlFor={`price-${plan.id}`}>
                                <span className="inline-flex items-center gap-2">
                                    <span className="text-sm text-gray-500">$</span>
                                    <input id={`price-${plan.id}`} type="number" min={0.01} step={0.01} value={pl.planPrices[plan.id] ?? ""} onChange={(e) => setPl({ planPrices: { ...pl.planPrices, [plan.id]: e.target.value } })} placeholder={String(info.defaults?.planPrices?.[plan.id] ?? "")} className={`${inputClass} w-28 text-center`} />
                                </span>
                            </Row>
                        ))}
                        {(info.courses || []).length > 0 && (
                            <p className="pt-4 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">{t("Single courses (one-time payment)")}</p>
                        )}
                        {(info.courses || []).map((course) => (
                            <Row key={course.id} label={course.name} htmlFor={`course-price-${course.id}`}>
                                <span className="inline-flex items-center gap-2">
                                    <span className="text-sm text-gray-500">$</span>
                                    <input id={`course-price-${course.id}`} type="number" min={0} step={0.01} value={pl.coursePrices[course.id] ?? ""} onChange={(e) => setPl({ coursePrices: { ...pl.coursePrices, [course.id]: e.target.value } })} placeholder={String(info.defaults?.coursePrices?.[course.id] ?? "")} className={`${inputClass} w-28 text-center`} />
                                </span>
                            </Row>
                        ))}
                        <Row label={t("Free trial length")} hint={t("One free trial per account.")} htmlFor="trialDays">
                            <span className="inline-flex items-center gap-2">
                                <input id="trialDays" type="number" min={1} max={60} value={pl.trialDays} onChange={(e) => setPl({ trialDays: e.target.value })} placeholder={String(info.defaults?.trialDays ?? 7)} className={`${inputClass} w-24 text-center`} />
                                <span className="text-sm text-gray-500 dark:text-gray-400">{t("days")}</span>
                            </span>
                        </Row>
                        <Row label={t("Free trial videos per day")} htmlFor="trialVideos">
                            <span className="inline-flex items-center gap-2">
                                <input id="trialVideos" type="number" min={1} max={100} value={pl.trialDailyVideos} onChange={(e) => setPl({ trialDailyVideos: e.target.value })} placeholder={String(info.defaults?.trialDailyVideos ?? 5)} className={`${inputClass} w-24 text-center`} />
                                <span className="text-sm text-gray-500 dark:text-gray-400">{t("videos")}</span>
                            </span>
                        </Row>
                    </Card>

                    <Card Icon={ShieldCheck} title={t("Sign-in and devices")} text={t("Keeps accounts safe on shared phones and computers.")}>
                        <Row label={t("Devices per account")} hint={t("Signing in on one more device signs out the one used longest ago.")} htmlFor="maxDevices">
                            <input id="maxDevices" type="number" min={1} max={10} value={pl.maxDevices} onChange={(e) => setPl({ maxDevices: e.target.value })} placeholder={String(info.defaults?.maxDevices ?? 2)} className={`${inputClass} w-24 text-center`} />
                        </Row>
                        <Row label={t("Auto sign-out when idle")} hint={t("Sign people out after this many minutes without using the site. 0 = off.")} htmlFor="idle">
                            <NumberBox id="idle" value={pl.idleMinutes} min={0} max={1440} suffix={t("minutes")} onChange={(v) => setPl({ idleMinutes: v })} />
                        </Row>
                        <Row label={t("Sign out unused devices")} hint={t("End a device's session when it has not been used for this many days. 0 = never.")} htmlFor="inactive">
                            <NumberBox id="inactive" value={pl.inactiveDays} min={0} max={365} suffix={t("days")} onChange={(v) => setPl({ inactiveDays: v })} />
                        </Row>
                    </Card>
                </div>

                <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
                    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 text-white">
                        <div aria-hidden className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-500/20 blur-3xl" />
                        <p className="relative flex items-center gap-2 text-sm font-semibold text-blue-100"><Calculator className="h-4 w-4" /> {t("Try the rules")}</p>
                        <p className="relative mt-1 text-xs text-blue-200/70">{t("An example student's classes. Change the numbers to see the percentage.")}</p>
                        <div className="relative mt-4 grid grid-cols-4 gap-2">
                            {["present", "late", "absent", "excused"].map((k) => (
                                <label key={k} className="text-center">
                                    <input type="number" min={0} max={99} value={sample[k]} onChange={(e) => setSample({ ...sample, [k]: Math.max(0, Number(e.target.value) || 0) })} aria-label={t("Example: {{k}}", { k: t(k) })}
                                        className="w-full rounded-xl border border-white/10 bg-white/10 px-1 py-2 text-center text-lg font-bold text-white outline-none focus:border-white/40" />
                                    <span className="mt-1 block text-[10px] uppercase tracking-wider text-blue-200/70">{t(k)}</span>
                                </label>
                            ))}
                        </div>
                        <p className="relative mt-5 text-4xl sm:text-5xl font-extrabold" aria-live="polite">{rate == null ? "—" : `${rate}%`}</p>
                        <p className={`relative mt-1 text-sm font-semibold ${rate != null && rate < (a.lowThreshold || 0) ? "text-amber-300" : "text-emerald-300"}`}>
                            {rate == null ? t("No classes counted") : rate < (a.lowThreshold || 0) ? t("Under {{lowThreshold}}%: flagged as low attendance", { lowThreshold: a.lowThreshold }) : t("Good attendance")}
                        </p>
                        {a.excusedLimit > 0 && sample.excused > a.excusedLimit && <p className="relative mt-2 text-xs text-blue-100/70">{t("{{n}} excused class(es) over the limit count as absences.", { n: sample.excused - a.excusedLimit })}</p>}
                    </section>

                    <section className="rounded-3xl border border-gray-200/80 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
                        <h2 className="flex items-center gap-2 font-bold text-gray-900 dark:text-white"><Server className="h-4 w-4" /> {t("Server connections")}</h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{t("Passwords and keys stay in the server's .env file; they are never stored in the database or shown here.")}</p>
                        <ul className="mt-3 divide-y divide-gray-100 dark:divide-gray-800">
                            <StatusLine ok={info.server?.email} label={t("Email (SMTP)")} hint={info.server?.email ? info.server.emailAddress : t("Set EMAIL and EMAIL_PASSWORD")} />
                            <StatusLine ok={info.server?.cardPayments} label={t("Card payments (WaafiPay)")} hint={info.server?.cardPayments ? t("Connected") : t("Set the WAAFIPAY_ keys and APP_URL")} />
                            <StatusLine ok={info.server?.assistant} label={t("AI assistant")} hint={info.server?.assistant ? t("Connected") : t("Set ANTHROPIC_API_KEY")} />
                            <StatusLine ok={false} label={t("SMS and WhatsApp messages")} hint={t("Not connected: notifications go in the app and by email")} />
                        </ul>
                    </section>

                    <section className="rounded-3xl border border-gray-200/80 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
                        <h2 className="font-bold text-gray-900 dark:text-white">{t("Elsewhere in the academy")}</h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{t("These are managed on their own pages.")}</p>
                        <ul className="mt-4 space-y-1">
                            {[
                                { to: "/admin/payments", Icon: Wallet, label: t("Plan payments"), hint: t("EVC Plus, Zaad, Sahal, eDahab, card") },
                                { to: "/online/fees", Icon: CreditCard, label: t("Course fees"), hint: t("Online course payments to confirm") },
                                { to: "/pricing", Icon: Tag, label: t("Plans and prices"), hint: t("What learners see") },
                                { to: "/admin/approvals", Icon: UserCheck, label: t("Approvals"), hint: t("Instructors and admins waiting") },
                                { to: "/admin/users", Icon: ShieldCheck, label: t("Users and roles"), hint: t("Suspend or change accounts") },
                                { to: "/admin/legal", Icon: Scale, label: t("Terms and Privacy"), hint: t("Edit the legal pages") }
                            ].map(({ to, Icon, label, hint }) => (
                                <li key={to}>
                                    <Link to={to} className="group flex items-center gap-3 rounded-2xl p-2.5 hover:bg-gray-50 dark:hover:bg-gray-800/60">
                                        <span className="rounded-xl bg-gray-100 p-2 text-gray-600 dark:bg-gray-800 dark:text-gray-300"><Icon className="h-4 w-4" /></span>
                                        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-gray-900 dark:text-white">{t(label)}</span><span className="block truncate text-xs text-gray-500">{hint}</span></span>
                                        <ExternalLink className="h-4 w-4 text-gray-300 group-hover:text-blue-600" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-gray-50 p-3 text-xs text-gray-600 dark:bg-gray-800/60 dark:text-gray-300">
                            <MonitorSmartphone className="h-4 w-4 flex-shrink-0" /> {t("Each account can be signed in on {{n}} devices at once.", { n: info.effective?.maxDevices })}</p>
                        {p.supportEmail && <p className="mt-2 flex items-center gap-2 text-xs text-gray-500"><Mail className="h-3.5 w-3.5" /> {p.supportEmail}</p>}
                    </section>
                </aside>
            </div>

            <div className={`sticky bottom-4 z-30 transition-all duration-300 ${dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`} aria-hidden={!dirty}>
                <div className="mx-auto flex max-w-xl items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white/95 p-3 pl-5 shadow-2xl backdrop-blur dark:border-gray-700 dark:bg-gray-900/95">
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">{t("You have unsaved changes")}</span>
                    <span className="flex gap-2">
                        <button type="button" tabIndex={dirty ? 0 : -1} onClick={() => setForm({ ...saved, edit: platformOf(saved.platform) })} className={secondaryButton}><Undo2 className="h-4 w-4" /> {t("Undo")}</button>
                        <button type="button" tabIndex={dirty ? 0 : -1} disabled={busy} onClick={save} className={primaryButton}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {t("Save settings")}</button>
                    </span>
                </div>
            </div>
        </Page>
    );
};

export default OnlineSettings;
