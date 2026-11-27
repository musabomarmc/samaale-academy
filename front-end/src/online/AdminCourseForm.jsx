/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowDown, ArrowUp, BookOpen, CalendarClock, Check, CircleDollarSign, Eye, FileText, Globe2, ImageIcon, Loader2, Map,
    Plus, Search, Sparkles, Trash2, Users
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import CourseImageField from "../components/CourseImageField.jsx";
import TechRoadmap from "./components/TechRoadmap.jsx";
import OnlineCourseCard from "./components/OnlineCourseCard.jsx";
import { CATEGORIES, DAYS, FormField, LEVELS, inputClass, labelClass, courseMonths } from "./onlineKit.jsx";
import { primaryButton, secondaryButton } from "./teachingKit.jsx";
import { useT, quiet, formatDate } from "../i18n/online.js";

// ---------- helpers ----------

// "2026-11-13T09:30" for a datetime-local input, in this browser's time
export const toLocalInput = (date) => {
    if (!date) return "";
    const d = new Date(date);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
// "18:00 – 20:00" ⇄ { from, to }
const splitTime = (text = "") => {
    const [from = "", to = ""] = text.match(/\d{1,2}:\d{2}/g) || [];
    const pad = (v) => (v && v.length === 4 ? `0${v}` : v);
    return { from: pad(from), to: pad(to) };
};
const addMonths = (date, months) => {
    const d = new Date(date);
    d.setMonth(d.getMonth() + Number(months || 0));
    return d;
};

const MONTH_PICKS = [1, 2, 3, 6, 9, 12];

// ---------- building blocks ----------

const Section = ({ n, Icon, title, text, children, aside }) => (
    <section className="rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <header className="flex items-start gap-4 border-b border-gray-100 px-6 py-5 dark:border-gray-800">
            <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/20">
                <Icon className="h-5 w-5" aria-hidden />
                <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-white text-[10px] font-extrabold text-blue-700 ring-2 ring-blue-100 dark:bg-gray-900 dark:text-blue-300 dark:ring-blue-900">{n}</span>
            </span>
            <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-gray-900 dark:text-white">{title}</h2>
                {text && <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{text}</p>}
            </div>
            {aside}
        </header>
        <div className="p-6">{children}</div>
    </section>
);

// Pick one option from a short list, as chips
const ChipChoice = ({ options, value, onChange, label }) => (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {options.map(([v, text]) => (
            <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
                className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition active:scale-95 ${value === v
                    ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20"
                    : "border-gray-200 bg-gray-50 text-gray-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300 dark:hover:border-blue-700 dark:hover:bg-blue-950/40"}`}>
                {text}
            </button>
        ))}
    </div>
);

// On / off switch
const Switch = ({ checked, onChange, label, hint }) => (
    <label className="relative flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-gray-200 p-4 transition hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600">
        <span>
            <span className="block text-sm font-semibold text-gray-900 dark:text-white">{label}</span>
            {hint && <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">{hint}</span>}
        </span>
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span aria-hidden className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-gray-300 transition peer-checked:bg-blue-600 peer-focus-visible:ring-4 peer-focus-visible:ring-blue-500/20 dark:bg-gray-700
            after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
    </label>
);

const Counter = ({ value, max }) => (
    <span className={`text-[11px] tabular-nums ${value.length > max * 0.9 ? "text-amber-600" : "text-gray-400"}`}>{value.length}/{max}</span>
);

// ---------- the form ----------

// Admins: the full course form, with a live preview of the course card
const AdminCourseForm = ({ id, initial, onSaved, unapproved }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [form, setForm] = useState(() => {
        const time = splitTime(initial.schedule?.time);
        return {
            ...initial,
            durationMonths: courseMonths(initial),
            // A new course starts now by default
            schedule: { ...initial.schedule, startDate: initial.schedule?.startDate || toLocalInput(new Date()), from: time.from || "18:00", to: time.to || "20:00" }
        };
    });
    const [teachers, setTeachers] = useState([]);
    const [teacherQuery, setTeacherQuery] = useState("");
    const [unlimited, setUnlimited] = useState(Number(initial.capacity) === 0 && Boolean(id));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/manage/teachers", { method: "GET" }).then((res) => !cancelled && setTeachers(res.data || []));
        // A new course gets the academy's default number of places
        if (!id) OnlineRequest("/settings", { method: "GET" }).then((res) => !cancelled && res.success && res.data.program.defaultCapacity &&
            setForm((f) => (Number(f.capacity) === 0 ? { ...f, capacity: res.data.program.defaultCapacity } : f)));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
    const field = (key) => ({ value: form[key] ?? "", onChange: (e) => set(key, e.target.value) });
    const setSchedule = (key, value) => setForm((f) => ({ ...f, schedule: { ...f.schedule, [key]: value } }));
    const toggleDay = (day) => setSchedule("days", form.schedule.days.includes(day) ? form.schedule.days.filter((d) => d !== day) : DAYS.filter((d) => [...form.schedule.days, day].includes(d)));
    // One teacher per course: choosing a teacher replaces the current one; choosing them again clears it
    const toggleTeacher = (teacherId) => set("teachers", form.teachers.length === 1 && form.teachers[0] === teacherId ? [] : [teacherId]);
    const setStep = (i, key, value) => set("roadmap", form.roadmap.map((s, n) => (n === i ? { ...s, [key]: value } : s)));
    const moveStep = (i, step) => {
        const list = [...form.roadmap];
        [list[i], list[i + step]] = [list[i + step], list[i]];
        set("roadmap", list);
    };

    const months = Number(form.durationMonths) || 1;
    const start = form.schedule.startDate ? new Date(form.schedule.startDate) : null;
    const end = start && !isNaN(start) ? addMonths(start, months) : null;
    const time = form.schedule.from && form.schedule.to ? `${form.schedule.from} – ${form.schedule.to}` : "";
    const badTime = form.schedule.from && form.schedule.to && form.schedule.to <= form.schedule.from;
    const price = Number(form.price) || 0;
    const shownTeachers = teachers.filter((x) => `${x.fullName} ${x.email} ${x.teacher?.specialization || ""}`.toLowerCase().includes(teacherQuery.trim().toLowerCase()));

    // What the course card will look like to students
    const preview = {
        ...form, slug: "preview", title: form.title || t("Course title"), price, coverImage: form.coverImage,
        durationMonths: months, language: undefined,
        teachers: teachers.filter((x) => form.teachers.includes(x._id)),
        schedule: { startDate: start && !isNaN(start) ? start.toISOString() : "", days: form.schedule.days, time },
        seatsLeft: Number(form.capacity) > 0 && !unlimited ? Number(form.capacity) : null
    };

    const save = async (e) => {
        e.preventDefault();
        setError("");
        if (form.title.trim().length < 3) return setError(t("Give the course a title (at least 3 characters)"));
        if (badTime) return setError(t("The class must end after it starts"));
        setBusy(true);
        const { from, to, ...schedule } = form.schedule;
        const body = {
            ...form, published: form.teachers.length > 0 && form.published, price, durationMonths: months, capacity: unlimited ? 0 : Number(form.capacity) || 0,
            schedule: { ...schedule, startDate: start && !isNaN(start) ? start.toISOString() : "", endDate: "", time: from && to ? `${from} – ${to}` : "" },
            roadmap: form.roadmap.filter((s) => s.title.trim())
        };
        const res = await OnlineRequest(id ? `/manage/courses/${id}` : "/manage/courses", { method: id ? "PUT" : "POST", body });
        setBusy(false);
        if (res.success) onSaved(res.message);
        else setError(res.message);
    };

    return (
        <form onSubmit={save} noValidate className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="space-y-6">
                {/* 1 · Basics */}
                <Section n="1" Icon={BookOpen} title={t("Course details")} text={t("What students see first: the name, a one-line summary and the full description.")}>
                    <div className="space-y-5">
                        <FormField label={<span className="flex items-center justify-between">{t("Title")}<Counter value={form.title} max={120} /></span>} required>
                            <input required maxLength={120} autoFocus={!id} {...field("title")} className={`${inputClass} text-base font-semibold`} placeholder={t("Full-stack web development (evening class)")} />
                        </FormField>
                        <FormField label={<span className="flex items-center justify-between">{t("One-line summary")}<Counter value={form.summary || ""} max={200} /></span>} hint={t("Shown on the course card")}>
                            <input maxLength={200} {...field("summary")} className={inputClass} placeholder={t("Build real websites from scratch in 6 months.")} />
                        </FormField>
                        <FormField label={t("Description")}>
                            <textarea rows={5} {...field("description")} className={`${inputClass} resize-y leading-relaxed`} placeholder={t("What students learn, how classes work and what they build.")} />
                        </FormField>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div><p className={labelClass}>{t("Category")}</p><ChipChoice label={t("Category")} options={CATEGORIES.map((c) => [c, t(c)])} value={form.category} onChange={(v) => set("category", v)} /></div>
                            <div><p className={labelClass}>{t("Level")}</p><ChipChoice label={t("Level")} options={LEVELS.map((l) => [l, t(l)])} value={form.level} onChange={(v) => set("level", v)} /></div>
                        </div>
                    </div>
                </Section>

                {/* 2 · Fee, length and places */}
                <Section n="2" Icon={CircleDollarSign} title={t("Fee, length and places")} text={t("Students pay the fee every month of the course.")}>
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField label={t("Monthly fee (USD)")} hint={t("0 = free")}>
                            <span className="relative block">
                                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-gray-400">$</span>
                                <input type="number" min="0" step="0.5" inputMode="decimal" {...field("price")} className={`${inputClass} pl-8 pr-20 text-base font-semibold`} />
                                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">{t("per month")}</span>
                            </span>
                        </FormField>
                        <FormField label={t("Duration (months)")} required hint={price > 0 ? t("Total for the whole course: ${{total}}", { total: (price * months).toLocaleString() }) : undefined}>
                            <span className="relative block">
                                <input type="number" min="1" max="24" required value={form.durationMonths} onChange={(e) => set("durationMonths", e.target.value.replace(/[^\d]/g, "").slice(0, 2))}
                                    className={`${inputClass} pr-24 text-base font-semibold`} />
                                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">{months === 1 ? t("month") : t("months")}</span>
                            </span>
                        </FormField>
                        <div className="sm:col-span-2 -mt-2 flex flex-wrap gap-1.5">
                            {MONTH_PICKS.map((m) => (
                                <button key={m} type="button" onClick={() => set("durationMonths", m)}
                                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${months === m ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-blue-50 hover:text-blue-700 dark:bg-gray-800 dark:text-gray-300"}`}>
                                    {m === 1 ? t("1 month") : t("{{n}} months", { n: m })}
                                </button>
                            ))}
                        </div>
                        <FormField label={t("Places")} hint={unlimited ? t("Anyone can be accepted") : t("Applications are refused once the course is full")}>
                            <input type="number" min="1" disabled={unlimited} {...field("capacity")} className={inputClass} />
                        </FormField>
                        <div className="flex items-end">
                            <label className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-medium text-gray-700 transition hover:border-gray-300 dark:border-gray-700 dark:text-gray-300">
                                <input type="checkbox" checked={unlimited} onChange={(e) => setUnlimited(e.target.checked)} className="h-4 w-4 rounded" />{t("No limit on places")}
                            </label>
                        </div>
                    </div>
                </Section>

                {/* 3 · Schedule */}
                <Section n="3" Icon={CalendarClock} title={t("Schedule")} text={t("Somalia time. Every student enrolled in the course takes the class at this time.")}>
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField label={t("Starts")} required>
                            <input type="datetime-local" required value={form.schedule.startDate} onChange={(e) => setSchedule("startDate", e.target.value)} className={inputClass} />
                        </FormField>
                        <div>
                            <p className={labelClass}>{t("Ends")}</p>
                            <div className="flex h-[42px] items-center gap-2 rounded-xl border border-dashed border-gray-200 bg-gray-50/60 px-3.5 text-sm dark:border-gray-700 dark:bg-gray-800/40">
                                <Sparkles className="h-4 w-4 text-blue-500" />
                                <span className="font-semibold text-gray-900 dark:text-white">{end ? formatDate(end, { day: true, month: "long", year: true }) : "—"}</span>
                                <span className="text-xs text-gray-500 dark:text-gray-400">· {t("worked out from the duration")}</span>
                            </div>
                        </div>
                    </div>
                    <p className={`${labelClass} mt-5`}>{t("Class days")}</p>
                    <div className="grid grid-cols-7 gap-1.5">
                        {DAYS.map((day) => {
                            const on = form.schedule.days.includes(day);
                            return (
                                <button key={day} type="button" aria-pressed={on} onClick={() => toggleDay(day)}
                                    className={`rounded-xl border py-2.5 text-xs font-bold transition active:scale-95 ${on
                                        ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20"
                                        : "border-gray-200 bg-gray-50 text-gray-600 hover:border-blue-300 hover:bg-blue-50 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300"}`}>{t(day)}</button>
                            );
                        })}
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-5">
                        <FormField label={t("Class starts at")}><input type="time" value={form.schedule.from} onChange={(e) => setSchedule("from", e.target.value)} className={inputClass} /></FormField>
                        <FormField label={t("Class ends at")}><input type="time" value={form.schedule.to} onChange={(e) => setSchedule("to", e.target.value)} className={`${inputClass} ${badTime ? "border-red-400" : ""}`} /></FormField>
                    </div>
                    {badTime && <p className="mt-2 text-xs font-medium text-red-600">{t("The class must end after it starts")}</p>}
                </Section>

                {/* 4 · Teacher (one per course) */}
                <Section n="4" Icon={Users} title={t("Teacher")} text={t("One teacher teaches this course. To change the teacher, choose another one: both teachers are told when you save.")}
                    aside={form.teachers.length === 1 && <span className="max-w-[12rem] truncate rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">{teachers.find((x) => x._id === form.teachers[0])?.fullName || t("1 selected")}</span>}>
                    {!teachers.length ? <p className="text-sm text-gray-500 dark:text-gray-400">{t("No teachers yet. Add them under Online → Teachers.")}</p> : (
                        <>
                            {form.teachers.length > 1 && (
                                <p role="alert" className="mb-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                                    {t("This course has {{n}} teachers. A course now has one teacher: choose the one who keeps it.", { n: form.teachers.length })}
                                </p>
                            )}
                            {teachers.length > 6 && (
                                <span className="relative mb-3 block">
                                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                    <input type="search" value={teacherQuery} onChange={(e) => setTeacherQuery(e.target.value)} placeholder={t("Search teachers")} className={`${inputClass} pl-10`} />
                                </span>
                            )}
                            <div role="radiogroup" aria-label={t("Teacher")} className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                                {shownTeachers.map((teacher) => {
                                    const on = form.teachers.includes(teacher._id);
                                    return (
                                        <button key={teacher._id} type="button" role="radio" aria-checked={on} onClick={() => toggleTeacher(teacher._id)}
                                            className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${on
                                                ? "border-blue-500 bg-blue-50 shadow-sm shadow-blue-500/10 dark:border-blue-600 dark:bg-blue-950/40"
                                                : "border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/60"}`}>
                                            <Avatar user={teacher} size="md" />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{teacher.fullName}</span>
                                                <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{teacher.teacher?.specialization || teacher.email}</span>
                                            </span>
                                            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 dark:border-gray-600"}`}>
                                                {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </Section>

                {/* 5 · Pictures */}
                <Section n="5" Icon={ImageIcon} title={t("Pictures")} text={t("Optional. Without a cover, the card gets a generated picture.")}>
                    <div className="grid gap-6 lg:grid-cols-2">
                        <CourseImageField kind="cover" value={form.coverImage} onChange={(v) => set("coverImage", v)} />
                        <CourseImageField kind="hero" value={form.heroImage} onChange={(v) => set("heroImage", v)} />
                    </div>
                </Section>

                {/* 6 · Requirements */}
                <Section n="6" Icon={FileText} title={t("Requirements and documents")}>
                    <FormField label={t("Requirements")} hint={t("What students need before they start")}>
                        <textarea rows={3} {...field("requirements")} className={`${inputClass} resize-y`} placeholder={t("A laptop, basic computer skills…")} />
                    </FormField>
                    <div className="mt-4 space-y-3">
                        <Switch checked={form.documentsRequired} onChange={(v) => set("documentsRequired", v)} label={t("Applicants must upload documents")} hint={t("For example a school certificate")} />
                        {form.documentsRequired && (
                            <FormField label={t("Which documents?")} className="animate-fade-in">
                                <input {...field("documentsNote")} maxLength={300} placeholder={t("Secondary school certificate (PDF or photo)")} className={inputClass} />
                            </FormField>
                        )}
                    </div>
                </Section>

                {/* 7 · Roadmap */}
                <Section n="7" Icon={Map} title={t("Roadmap")} text={t("The learning path shown on the course page, step by step.")}>
                    <div className="space-y-3">
                        {form.roadmap.map((step, i) => (
                            <div key={i} className="group flex gap-3 rounded-2xl border border-gray-200 bg-gray-50/40 p-3 transition hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800/30">
                                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 text-sm font-bold text-white shadow-md">{i + 1}</span>
                                <div className="flex-1 space-y-2">
                                    <input value={step.title} maxLength={80} onChange={(e) => setStep(i, "title", e.target.value)} placeholder={t("Step title, e.g. HTML & CSS basics")} aria-label={t("Step {{v0}} title", { v0: i + 1 })} className={`${inputClass} font-semibold`} />
                                    <input value={step.description} maxLength={400} onChange={(e) => setStep(i, "description", e.target.value)} placeholder={t("What students learn in this step (optional)")} aria-label={t("Step {{v0}} description", { v0: i + 1 })} className={inputClass} />
                                </div>
                                <div className="flex flex-col gap-1 opacity-60 transition group-hover:opacity-100">
                                    <button type="button" onClick={() => moveStep(i, -1)} disabled={i === 0} aria-label={t("Move up")} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30 dark:hover:bg-gray-800"><ArrowUp className="h-4 w-4" /></button>
                                    <button type="button" onClick={() => moveStep(i, 1)} disabled={i === form.roadmap.length - 1} aria-label={t("Move down")} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30 dark:hover:bg-gray-800"><ArrowDown className="h-4 w-4" /></button>
                                    <button type="button" onClick={() => set("roadmap", form.roadmap.filter((_, n) => n !== i))} aria-label={t("Remove step")} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
                                </div>
                            </div>
                        ))}
                        {form.roadmap.length < 12 && (
                            <button type="button" onClick={() => set("roadmap", [...form.roadmap, { title: "", description: "" }])}
                                className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 py-3 text-sm font-semibold text-gray-600 transition hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-600 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-blue-950/20">
                                <Plus className="h-4 w-4" /> {t("Add a step")}</button>
                        )}
                    </div>
                    {form.roadmap.some((s) => s.title.trim()) && (
                        <div className="mt-6">
                            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300"><Eye className="h-4 w-4 text-blue-600" /> {t("Preview")}</p>
                            <TechRoadmap steps={form.roadmap.filter((s) => s.title.trim()).map((s) => ({ title: quiet(s.title), description: quiet(s.description) }))} />
                        </div>
                    )}
                </Section>
            </div>

            {/* Right: live preview, visibility and saving (stays in view) */}
            <aside className="space-y-4 lg:sticky lg:top-24">
                <div>
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"><Eye className="h-3.5 w-3.5" />{t("Live preview")}</p>
                    <div className="pointer-events-none select-none" aria-hidden inert><OnlineCourseCard course={preview} /></div>
                </div>

                <div className="rounded-3xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                    <p className="mb-3 flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white"><Globe2 className="h-4 w-4 text-blue-600" />{t("Visibility")}</p>
                    <div className="grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
                        {[["open", t("Open")], ["upcoming", t("Soon")], ["closed", t("Closed")]].map(([v, label]) => (
                            <button key={v} type="button" aria-pressed={form.availability === v} onClick={() => set("availability", v)}
                                className={`rounded-lg py-2 text-xs font-bold transition ${form.availability === v ? "bg-white text-blue-700 shadow-sm dark:bg-gray-950 dark:text-blue-300" : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"}`}>{label}</button>
                        ))}
                    </div>
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        {form.availability === "open" ? t("Students can apply now.") : form.availability === "upcoming" ? t("Shown as opening soon; applications are not open yet.") : t("No new applications.")}
                    </p>
                    <div className="mt-4">
                        {unapproved
                            ? <p className="text-sm text-amber-700 dark:text-amber-300">{t("This course is published when you approve it (above).")}</p>
                            : !form.teachers.length
                                // A course needs a teacher before students may see it
                                ? <p className="flex items-start gap-2 rounded-2xl border border-dashed border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                                    <Users className="mt-0.5 h-4 w-4 flex-shrink-0" /> {t("Choose a teacher (section 4) before publishing. Students never see a course without a teacher.")}</p>
                                : <Switch checked={form.published} onChange={(v) => set("published", v)} label={t("Published")} hint={t("Visible to students under Available courses")} />}
                    </div>
                </div>

                {error && <p role="alert" className="animate-fade-in rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">{t(error)}</p>}
                <div className="flex flex-col gap-2">
                    <button type="submit" disabled={busy} className={`${primaryButton} py-3 text-base`}>
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {id ? t("Save changes") : t("Create course")}
                    </button>
                    <Link to="/online/manage" className={secondaryButton}>{t("Cancel")}</Link>
                </div>
            </aside>
        </form>
    );
};

export default AdminCourseForm;
