import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, CheckCircle2, Clock3, Layers, Loader2, Map, Pencil, Plus, Send, ShieldCheck, Trash2, XCircle } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { Page, Panel } from "../dashboard/DashboardKit.jsx";
import TechRoadmap from "../../components/online/TechRoadmap.jsx";
import CourseImageField from "../../components/online/CourseImageField.jsx";
import { CourseCover } from "../../components/online/OnlineCourseCard.jsx";
import PriceTag from "../../components/PriceTag.jsx";
import { APPROVAL, Badge, CATEGORIES, DAYS, FormField, LEVELS, TEACHING_LANGUAGES, inputClass } from "./onlineKit.jsx";
import { useT, quiet } from "../../i18n/online.js";

const EMPTY = {
    title: "", summary: "", description: "", category: "Programming", level: "Beginner", price: 0, durationWeeks: 8, capacity: 0,
    availability: "upcoming", published: false, teachers: [], requirements: "", documentsRequired: false, documentsNote: "",
    template: "", language: "so", contactPhone: "", coverImage: "", heroImage: "",
    schedule: { startDate: "", endDate: "", days: [], time: "" },
    roadmap: [{ title: "", description: "" }]
};

// Saved courses keep the picture's file name; forms show its address
const imageUrl = (name) => (!name ? "" : name.startsWith("/") ? name : `/uploads/course-images/${name}`);
const toDateInput = (date) => (date ? new Date(new Date(date).getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10) : "");
const somaliToday = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
const primary = "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60";
const secondary = "inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 px-6 py-3 font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-60";

// The course roadmap as a motion graphic (the catalog's text is shown in the reader's language)
const RoadmapPreview = ({ course, className = "" }) => {
    const steps = (course.roadmap || []).filter((s) => s.title?.trim()).map((s) => ({ title: quiet(s.title), description: quiet(s.description) }));
    return <TechRoadmap steps={steps} className={className} />;
};

// Optional pictures: the cover (top of the course card) and the hero (banner at the top of the course page)
const ImagesPanel = ({ form, set, disabled }) => {
    const t = useT();
    return (
        <Panel title={t("Pictures")}>
            <div className="grid gap-6 lg:grid-cols-2">
                <CourseImageField kind="cover" value={form.coverImage} onChange={(v) => set("coverImage", v)} disabled={disabled} />
                <CourseImageField kind="hero" value={form.heroImage} onChange={(v) => set("heroImage", v)} disabled={disabled} />
            </div>
        </Panel>
    );
};

// Step 1 of a new course: the academy's courses
const CatalogPicker = ({ catalog, isAdmin }) => {
    const t = useT();
    return (
        <Page>
            <Link to="/online/manage" className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {t("Courses")}</Link>
            <div>
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{t("Start a new online course")}</h1>
                <p className="mt-1 text-gray-500 dark:text-gray-400">{isAdmin
                    ? t("Choose one of the academy's courses, or create a custom course.")
                    : t("Choose the course you want to teach. You then add your schedule and send it to the admins for approval.")}</p>
            </div>
            {!catalog ? <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div> : (
                <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {catalog.map((c) => (
                        <li key={c.id}>
                            <Link to={`/online/manage/new?template=${c.id}`} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white transition hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-500/10 dark:border-gray-800 dark:bg-gray-900">
                                <CourseCover course={c} />
                                <div className="flex flex-1 flex-col p-6">
                                    <div className="flex flex-wrap gap-2">
                                        <Badge tone="bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">{t(c.level)}</Badge>
                                        <Badge tone="bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">{t("{{n}} weeks", { n: c.durationWeeks })}</Badge>
                                        {c.published > 0 && <Badge tone="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">{t("{{n}} running", { n: c.published })}</Badge>}
                                    </div>
                                    <h2 className="mt-3 text-xl font-extrabold text-gray-900 dark:text-white">{quiet(c.title)}</h2>
                                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{quiet(c.summary)}</p>
                                    <div className="mt-4 flex items-end justify-between gap-3">
                                        <PriceTag amount={c.suggestedPrice} size="md" caption={t("suggested, per month")} />
                                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white group-hover:bg-blue-700">{t("Choose")}</span>
                                    </div>
                                </div>
                            </Link>
                        </li>
                    ))}
                    {isAdmin && (
                        <li>
                            <Link to="/online/manage/new?template=custom" className="flex h-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-gray-300 p-8 text-center text-gray-600 transition hover:border-blue-400 hover:text-blue-600 dark:border-gray-700 dark:text-gray-400">
                                <Plus className="h-8 w-8" />
                                <span className="font-bold">{t("Custom course")}</span>
                                <span className="text-sm">{t("Write your own title, description and roadmap.")}</span>
                            </Link>
                        </li>
                    )}
                </ul>
            )}
        </Page>
    );
};

// A teacher's course run: the academy's content plus the teacher's schedule, places and monthly fee
const TeacherCourseForm = ({ id, initial, template, onSaved }) => {
    const t = useT();
    const { user, OnlineRequest } = useApi();
    const [form, setForm] = useState(initial);
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState("");
    const status = initial.approval?.status || "draft";
    const locked = status === "approved";
    const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
    const setSchedule = (key, value) => setForm((f) => ({ ...f, schedule: { ...f.schedule, [key]: value } }));
    const toggleDay = (day) => setSchedule("days", form.schedule.days.includes(day) ? form.schedule.days.filter((d) => d !== day) : DAYS.filter((d) => [...form.schedule.days, day].includes(d)));

    const save = async (submit) => {
        setError("");
        setBusy(submit ? "submit" : "save");
        const body = { ...form, template: template.id, price: Number(form.price), durationWeeks: Number(form.durationWeeks), capacity: Number(form.capacity), submit };
        const res = await OnlineRequest(id ? `/manage/courses/${id}` : "/manage/courses", { method: id ? "PUT" : "POST", body });
        setBusy(null);
        if (res.success) onSaved(res.message);
        else setError(res.message);
    };

    return (
        <div className="space-y-6">
            {status === "rejected" && initial.approval?.reviewNote && (
                <p className="flex gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-300"><XCircle className="h-5 w-5 flex-shrink-0" />
                    <span><strong>{t("The admins asked for changes:")}</strong> {initial.approval.reviewNote}</span></p>
            )}
            {status === "pending" && (
                <p className="flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"><Clock3 className="h-5 w-5 flex-shrink-0" />
                    {t("Sent for approval. You can still change it; the admins see your latest version.")}</p>
            )}
            {locked && (
                <p className="flex gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"><CheckCircle2 className="h-5 w-5 flex-shrink-0" />
                    {t("Approved and published. To change the schedule or the fee, ask an admin.")}</p>
            )}

            <Panel title={t("The course")}>
                <div className="space-y-6">
                    <div>
                        <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">{quiet(template.title)}</h2>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">{quiet(template.summary)}</p>
                        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-600 dark:text-gray-400">{quiet(template.description)}</p>
                        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{t("The description, requirements and roadmap come from the academy, so every class of this course is the same course.")}</p>
                    </div>
                    <RoadmapPreview course={template} />
                </div>
            </Panel>

            <fieldset disabled={locked} className="space-y-6 disabled:opacity-70">
                <Panel title={t("Teacher")}>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField label={t("Teacher")} hint={t("Your name as students see it. Change it in your profile.")}><input value={user?.fullName || ""} readOnly className={`${inputClass} bg-gray-50 dark:bg-gray-800`} /></FormField>
                        <FormField label={t("Phone number (WhatsApp)")} hint={t("For the admins, to contact you about this course")}><input type="tel" value={form.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} placeholder="+252 61 234 5678" className={inputClass} /></FormField>
                        <FormField label={t("Teaching language")}>
                            <select value={form.language} onChange={(e) => set("language", e.target.value)} className={inputClass}>
                                {Object.entries(TEACHING_LANGUAGES).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}
                            </select>
                        </FormField>
                    </div>
                </Panel>

                <Panel title={t("Schedule")}>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <FormField label={t("Start date")}><input type="date" min={somaliToday()} value={form.schedule.startDate} onChange={(e) => setSchedule("startDate", e.target.value)} className={inputClass} /></FormField>
                        <FormField label={t("Duration (weeks)")} hint={t("Suggested: {{n}} weeks", { n: template.durationWeeks })}><input type="number" min="1" max="104" value={form.durationWeeks} onChange={(e) => set("durationWeeks", e.target.value)} className={inputClass} /></FormField>
                        <FormField label={t("Time (Somalia time)")}><input value={form.schedule.time} onChange={(e) => setSchedule("time", e.target.value)} placeholder="18:00 – 20:00" className={inputClass} /></FormField>
                    </div>
                    <p className="mt-4 mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">{t("Class days")}</p>
                    <div className="flex flex-wrap gap-2">
                        {DAYS.map((day) => (
                            <button key={day} type="button" aria-pressed={form.schedule.days.includes(day)} onClick={() => toggleDay(day)}
                                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${form.schedule.days.includes(day) ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"}`}>{t(day)}</button>
                        ))}
                    </div>
                </Panel>

                <ImagesPanel form={form} set={set} disabled={locked} />

                <Panel title={t("Places and fee")}>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField label={t("Monthly fee (USD)")} hint={t("Students pay it every month of the course. Suggested: ${{price}}", { price: template.suggestedPrice })}><input type="number" min="0" step="0.5" value={form.price} onChange={(e) => set("price", e.target.value)} className={inputClass} /></FormField>
                        <FormField label={t("Places")} hint={t("0 = no limit")}><input type="number" min="0" value={form.capacity} onChange={(e) => set("capacity", e.target.value)} className={inputClass} /></FormField>
                        <FormField label={t("Note to the admins (optional)")} className="sm:col-span-2"><textarea rows={3} maxLength={1000} value={form.note} onChange={(e) => set("note", e.target.value)} className={inputClass} placeholder={t("Anything the admins should know, for example where you teach from or your experience with this course")} /></FormField>
                    </div>
                </Panel>
            </fieldset>

            {error && <p role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
            {!locked && (
                <div className="flex flex-col gap-3 sm:flex-row">
                    <button type="button" onClick={() => save(true)} disabled={!!busy} className={primary}>
                        {busy === "submit" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {status === "pending" ? t("Save and keep waiting for approval") : t("Send for approval")}</button>
                    {status !== "pending" && (
                        <button type="button" onClick={() => save(false)} disabled={!!busy} className={secondary}>
                            {busy === "save" && <Loader2 className="h-4 w-4 animate-spin" />} {t("Save draft")}</button>
                    )}
                    <Link to="/online/manage" className={secondary}>{t("Cancel")}</Link>
                </div>
            )}
        </div>
    );
};

// Admins: approve a teacher's course (it is published straight away) or send it back with a reason
const ReviewPanel = ({ course, onReviewed }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [note, setNote] = useState("");
    const [price, setPrice] = useState(String(course.price));
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState("");
    const review = async (decision) => {
        setError("");
        setBusy(decision);
        const res = await OnlineRequest(`/manage/courses/${course._id}/review`, { method: "PATCH", body: { decision, note, price: Number(price) } });
        setBusy(null);
        if (res.success) onReviewed(res.message);
        else setError(res.message);
    };
    const teacher = course.teachers?.[0];
    return (
        <section className="rounded-3xl border-2 border-amber-300 bg-amber-50/60 p-6 dark:border-amber-800 dark:bg-amber-950/20">
            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white"><ShieldCheck className="h-5 w-5 text-amber-600" /> {t("Waiting for your approval")}</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                <div><dt className="text-gray-500 dark:text-gray-400">{t("Teacher")}</dt><dd className="font-semibold text-gray-900 dark:text-white">{teacher?.fullName || "—"}</dd></div>
                <div><dt className="text-gray-500 dark:text-gray-400">{t("Phone number (WhatsApp)")}</dt><dd className="font-semibold text-gray-900 dark:text-white">{course.contactPhone || "—"}</dd></div>
                <div><dt className="text-gray-500 dark:text-gray-400">{t("Teaching language")}</dt><dd className="font-semibold text-gray-900 dark:text-white">{TEACHING_LANGUAGES[course.language]?.label}</dd></div>
            </dl>
            {course.approval?.note && <p className="mt-3 rounded-xl bg-white/70 p-3 text-sm text-gray-700 dark:bg-gray-900/60 dark:text-gray-300"><strong>{t("Note from the teacher:")}</strong> {course.approval.note}</p>}
            <div className="mt-4 grid gap-4 sm:grid-cols-[12rem_1fr]">
                <FormField label={t("Monthly fee (USD)")}><input type="number" min="0" step="0.5" value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} /></FormField>
                <FormField label={t("Note to the teacher")} hint={t("Required when you ask for changes")}><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} className={inputClass} /></FormField>
            </div>
            {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <button type="button" onClick={() => review("approve")} disabled={!!busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
                    {busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} {t("Approve and publish")}</button>
                <button type="button" onClick={() => review("reject")} disabled={!!busy} className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-6 py-3 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40">
                    {busy === "reject" ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />} {t("Ask for changes")}</button>
            </div>
        </section>
    );
};

// Admins: the full course form (also for courses that started from the catalog)
const AdminCourseForm = ({ id, initial, onSaved }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [form, setForm] = useState(initial);
    const [teachers, setTeachers] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const unapproved = initial.approval?.status && initial.approval.status !== "approved";

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/manage/teachers", { method: "GET" }).then((res) => !cancelled && setTeachers(res.data || []));
        if (!id) OnlineRequest("/settings", { method: "GET" }).then((res) => !cancelled && res.success && res.data.program.defaultCapacity && setForm((f) => (Number(f.capacity) === 0 ? { ...f, capacity: res.data.program.defaultCapacity } : f)));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
    const field = (key, cast = (v) => v) => ({ value: form[key], onChange: (e) => set(key, cast(e.target.value)) });
    const setSchedule = (key, value) => setForm((f) => ({ ...f, schedule: { ...f.schedule, [key]: value } }));
    const toggleDay = (day) => setSchedule("days", form.schedule.days.includes(day) ? form.schedule.days.filter((d) => d !== day) : DAYS.filter((d) => [...form.schedule.days, day].includes(d)));
    const toggleTeacher = (teacherId) => set("teachers", form.teachers.includes(teacherId) ? form.teachers.filter((teacher) => teacher !== teacherId) : [...form.teachers, teacherId]);
    const setStep = (i, key, value) => set("roadmap", form.roadmap.map((s, n) => (n === i ? { ...s, [key]: value } : s)));
    const moveStep = (i, step) => {
        const list = [...form.roadmap];
        [list[i], list[i + step]] = [list[i + step], list[i]];
        set("roadmap", list);
    };

    const save = async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        const body = { ...form, price: Number(form.price), durationWeeks: Number(form.durationWeeks), capacity: Number(form.capacity), roadmap: form.roadmap.filter((s) => s.title.trim()) };
        const res = await OnlineRequest(id ? `/manage/courses/${id}` : "/manage/courses", { method: id ? "PUT" : "POST", body });
        setBusy(false);
        if (res.success) onSaved(res.message);
        else setError(res.message);
    };

    return (
        <form onSubmit={save} noValidate className="space-y-6">
            <Panel title={t("Course details")}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label={t("Title")} className="sm:col-span-2"><input required maxLength={120} {...field("title")} className={inputClass} placeholder={t("Full-stack web development (evening class)")} /></FormField>
                    <FormField label={t("One-line summary")} className="sm:col-span-2" hint={t("Shown on the course card")}><input maxLength={200} {...field("summary")} className={inputClass} /></FormField>
                    <FormField label={t("Description")} className="sm:col-span-2"><textarea rows={5} {...field("description")} className={inputClass} /></FormField>
                    <FormField label={t("Category")}><select {...field("category")} className={inputClass}>{CATEGORIES.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select></FormField>
                    <FormField label={t("Level")}><select {...field("level")} className={inputClass}>{LEVELS.map((l) => <option key={l} value={l}>{t(l)}</option>)}</select></FormField>
                    <FormField label={t("Monthly fee (USD)")} hint={t("Students pay it every month of the course. 0 = free")}><input type="number" min="0" step="0.5" {...field("price")} className={inputClass} /></FormField>
                    <FormField label={t("Duration (weeks)")}><input type="number" min="1" max="104" {...field("durationWeeks")} className={inputClass} /></FormField>
                    <FormField label={t("Places")} hint={t("0 = no limit")}><input type="number" min="0" {...field("capacity")} className={inputClass} /></FormField>
                    <FormField label={t("Teaching language")}>
                        <select {...field("language")} className={inputClass}>{Object.entries(TEACHING_LANGUAGES).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}</select>
                    </FormField>
                    <FormField label={t("Availability")}>
                        <select {...field("availability")} className={inputClass}>
                            <option value="open">{t("Open for applications")}</option>
                            <option value="upcoming">{t("Upcoming (opening soon)")}</option>
                            <option value="closed">{t("Closed")}</option>
                        </select>
                    </FormField>
                </div>
                {unapproved ? (
                    <p className="mt-4 text-sm text-amber-700 dark:text-amber-300">{t("This course is published when you approve it (above).")}</p>
                ) : (
                    <label className="mt-4 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                        <input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} className="h-4 w-4 accent-blue-600" />{t("Published (visible to students under Available courses)")}</label>
                )}
            </Panel>

            <Panel title={t("Schedule")}>
                <div className="grid gap-4 sm:grid-cols-3">
                    <FormField label={t("Start date")}><input type="date" value={form.schedule.startDate} onChange={(e) => setSchedule("startDate", e.target.value)} className={inputClass} /></FormField>
                    <FormField label={t("End date")}><input type="date" value={form.schedule.endDate} onChange={(e) => setSchedule("endDate", e.target.value)} className={inputClass} /></FormField>
                    <FormField label={t("Time (Somalia time)")}><input value={form.schedule.time} onChange={(e) => setSchedule("time", e.target.value)} placeholder="18:00 – 20:00" className={inputClass} /></FormField>
                </div>
                <p className="mt-4 mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">{t("Class days")}</p>
                <div className="flex flex-wrap gap-2">
                    {DAYS.map((day) => (
                        <button key={day} type="button" aria-pressed={form.schedule.days.includes(day)} onClick={() => toggleDay(day)}
                            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${form.schedule.days.includes(day) ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"}`}>{t(day)}</button>
                    ))}
                </div>
            </Panel>

            <Panel title={t("Teachers")}>
                {!teachers.length ? <p className="text-sm text-gray-500 dark:text-gray-400">{t("No teachers yet. Add them under Online → Teachers.")}</p> : (
                    <div className="grid gap-2 sm:grid-cols-2">
                        {teachers.map((teacher) => (
                            <label key={teacher._id} className="flex items-center gap-3 rounded-xl border border-gray-200 dark:border-gray-700 p-3 text-sm cursor-pointer has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50 dark:has-[:checked]:bg-blue-950/30">
                                <input type="checkbox" checked={form.teachers.includes(teacher._id)} onChange={() => toggleTeacher(teacher._id)} className="h-4 w-4 accent-blue-600" />
                                <span><span className="block font-semibold text-gray-900 dark:text-white">{teacher.fullName}</span><span className="block text-xs text-gray-500">{teacher.teacher?.specialization || teacher.email}</span></span>
                            </label>
                        ))}
                    </div>
                )}
            </Panel>

            <ImagesPanel form={form} set={set} />

            <Panel title={t("Requirements and documents")}>
                <FormField label={t("Requirements")} hint={t("What students need before they start")}><textarea rows={3} {...field("requirements")} className={inputClass} placeholder={t("A laptop, basic computer skills…")} /></FormField>
                <label className="mt-4 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                    <input type="checkbox" checked={form.documentsRequired} onChange={(e) => set("documentsRequired", e.target.checked)} className="h-4 w-4 accent-blue-600" />{t("Applicants must upload documents")}</label>
                {form.documentsRequired && <FormField label={t("Which documents?")} className="mt-3"><input {...field("documentsNote")} maxLength={300} placeholder={t("Secondary school certificate (PDF or photo)")} className={inputClass} /></FormField>}
            </Panel>

            <Panel title={t("Roadmap")}>
                <div className="grid gap-6">
                    <div className="space-y-3">
                        {form.roadmap.map((step, i) => (
                            <div key={i} className="flex gap-3 rounded-xl border border-gray-200 dark:border-gray-700 p-3">
                                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-emerald-500 text-sm font-bold text-white">{i + 1}</span>
                                <div className="flex-1 space-y-2">
                                    <input value={step.title} maxLength={80} onChange={(e) => setStep(i, "title", e.target.value)} placeholder={t("Step title, e.g. HTML & CSS basics")} aria-label={t("Step {{v0}} title", { v0: i + 1 })} className={inputClass} />
                                    <input value={step.description} maxLength={400} onChange={(e) => setStep(i, "description", e.target.value)} placeholder={t("What students learn in this step (optional)")} aria-label={t("Step {{v0}} description", { v0: i + 1 })} className={inputClass} />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <button type="button" onClick={() => moveStep(i, -1)} disabled={i === 0} aria-label={t("Move up")} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                                    <button type="button" onClick={() => moveStep(i, 1)} disabled={i === form.roadmap.length - 1} aria-label={t("Move down")} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                                    <button type="button" onClick={() => set("roadmap", form.roadmap.filter((_, n) => n !== i))} aria-label={t("Remove step")} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
                                </div>
                            </div>
                        ))}
                        {form.roadmap.length < 12 && (
                            <button type="button" onClick={() => set("roadmap", [...form.roadmap, { title: "", description: "" }])}
                                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 py-3 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:border-blue-400 hover:text-blue-600">
                                <Plus className="h-4 w-4" /> {t("Add a step")}</button>
                        )}
                    </div>
                    <div>
                        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300"><Map className="h-4 w-4 text-blue-600" /> {t("Preview")}</p>
                        {form.roadmap.some((s) => s.title.trim()) ? <RoadmapPreview course={form} /> : <p className="rounded-2xl bg-gray-50 py-12 text-center text-sm text-gray-500 dark:bg-gray-800/50 dark:text-gray-400">{t("Add steps to see the roadmap.")}</p>}
                    </div>
                </div>
            </Panel>

            {error && <p role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
            <div className="flex gap-3">
                <button type="submit" disabled={busy} className={primary}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {id ? t("Save changes") : t("Create course")}</button>
                <Link to="/online/manage" className={secondary}>{t("Cancel")}</Link>
            </div>
        </form>
    );
};

// Online → Courses → New (choose a course from the catalog) / Edit
const CourseEditor = () => {
    const t = useT();
    const { id } = useParams();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const { user, OnlineRequest } = useApi();
    const isAdmin = user?.role === "admin";
    const [catalog, setCatalog] = useState(null);
    const [course, setCourse] = useState(id ? null : undefined);
    const [error, setError] = useState("");
    const templateId = id ? course?.template : params.get("template");

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/manage/catalog", { method: "GET" }).then((res) => !cancelled && setCatalog(res.data || []));
        if (id) OnlineRequest(`/manage/courses/${id}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) setCourse(res.data);
            else setError(res.message);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const done = (message) => navigate("/online/manage", { state: { message } });
    if (error) return <Page><p className="text-red-600">{error}</p></Page>;
    if (!id && !templateId) return <CatalogPicker catalog={catalog} isAdmin={isAdmin} />;
    if (!catalog || course === null) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    const template = catalog.find((c) => c.id === templateId) || null;
    const status = course?.approval?.status;
    // The form's starting values: the saved course, or the chosen catalog course
    const base = course
        ? {
            ...EMPTY, ...course,
            teachers: (course.teachers || []).map((teacher) => teacher._id || teacher),
            schedule: { startDate: toDateInput(course.schedule?.startDate), endDate: toDateInput(course.schedule?.endDate), days: course.schedule?.days || [], time: course.schedule?.time || "" },
            roadmap: course.roadmap?.length ? course.roadmap : EMPTY.roadmap,
            coverImage: imageUrl(course.coverImage), heroImage: imageUrl(course.heroImage),
            note: course.approval?.note || ""
        }
        : template
            ? { ...EMPTY, template: template.id, title: template.title, summary: template.summary, description: template.description, category: template.category, level: template.level, requirements: template.requirements, roadmap: template.roadmap, durationWeeks: template.durationWeeks, price: template.suggestedPrice, note: "" }
            : { ...EMPTY, note: "" };

    const teacherRun = !isAdmin && template;
    return (
        <Page>
            <Link to={id ? "/online/manage" : "/online/manage/new"} className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {id ? t("Courses") : t("All courses")}</Link>
            <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{id ? (teacherRun ? quiet(base.title) : t("Edit course")) : teacherRun ? t("Teach {{course}}", { course: quiet(template.title) }) : t("New course")}</h1>
                {status && APPROVAL[status] && <Badge tone={APPROVAL[status].tone}>{APPROVAL[status].label}</Badge>}
                {template && !teacherRun && <Badge tone="bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"><Layers className="mr-1 h-3.5 w-3.5" /> {quiet(template.title)}</Badge>}
            </div>
            {isAdmin && status === "pending" && <ReviewPanel course={course} onReviewed={done} />}
            {teacherRun ? <TeacherCourseForm id={id} initial={base} template={template} onSaved={done} />
                : !isAdmin ? <p className="text-gray-600 dark:text-gray-400"><Pencil className="mr-1 inline h-4 w-4" /> {t("Choose one of the academy's courses to teach.")} <Link to="/online/manage/new" className="font-semibold text-blue-600">{t("See the courses")}</Link></p>
                    : <AdminCourseForm id={id} initial={base} onSaved={done} />}
        </Page>
    );
};

export default CourseEditor;
