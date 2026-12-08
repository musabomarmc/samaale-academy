import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarClock, CheckCircle2, Clock3, FileUp, GraduationCap, Loader2, PlayCircle, Users, Wallet } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import TechRoadmap from "./components/TechRoadmap.jsx";
import PriceTag from "../components/PriceTag.jsx";
import { AVAILABILITY, Badge, CATEGORY_TONES, FormField, STATUS, ScheduleLine, inputClass, priceLabel, durationLabel } from "./onlineKit.jsx";
import { useT, quiet } from "../i18n/online.js";
import { can } from "../utils/roles.js";

const EDUCATION = ["None", "Secondary school (in progress)", "Secondary school (completed)", "Diploma", "University (in progress)", "Bachelor's degree", "Master's degree or higher", "Other"];

// Apply for a place: phone, previous education, why, and documents when the course asks for them
const ApplyForm = ({ course, user, onApplied }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [phone, setPhone] = useState(user.phone || "");
    const [education, setEducation] = useState("");
    const [motivation, setMotivation] = useState("");
    const [files, setFiles] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        if (!education) return setError(t("Choose your previous education."));
        if (course.documentsRequired && !files.length) return setError(t("Please attach the required documents."));
        const form = new FormData();
        form.append("phone", phone);
        form.append("previousEducation", education);
        form.append("motivation", motivation);
        files.forEach((file) => form.append("applicationDocs", file));
        setBusy(true);
        const res = await OnlineRequest(`/courses/${course._id}/apply`, { body: form });
        setBusy(false);
        if (res.success) onApplied(res.data, res.message);
        else setError(res.message);
    };

    return (
        <form onSubmit={submit} noValidate className="space-y-4">
            <FormField label={t("Phone number")}><input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+252 61 234 5678" className={inputClass} /></FormField>
            <FormField label={t("Previous education")}>
                <select value={education} onChange={(e) => setEducation(e.target.value)} className={inputClass}>
                    <option value="">{t("Choose…")}</option>
                    {EDUCATION.map((option) => <option key={option} value={option}>{t(option)}</option>)}
                </select>
            </FormField>
            <FormField label={t("Why do you want to join? (optional)")}>
                <textarea rows={3} maxLength={1000} value={motivation} onChange={(e) => setMotivation(e.target.value)} className={inputClass} />
            </FormField>
            {course.documentsRequired && (
                <FormField label={t("Required documents")} hint={t("{{v0}} · up to 3 files, 10MB each", { v0: course.documentsNote || "PDF or image" })}>
                    <span className="flex items-center gap-2 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 px-4 py-3 text-sm text-gray-600 dark:text-gray-400 cursor-pointer hover:border-blue-400">
                        <FileUp className="h-4 w-4" /> {files.length ? files.map((f) => f.name).join(", ") : t("Choose files")}
                        <input type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setFiles([...e.target.files].slice(0, 3))} />
                    </span>
                </FormField>
            )}
            {error && <p role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
            <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} {t("Submit application")}</button>
        </form>
    );
};

const OnlineCourseDetail = () => {
    const t = useT();
    const { slug } = useParams();
    const { user, OnlineRequest } = useApi();
    const [course, setCourse] = useState(null);
    const [error, setError] = useState("");
    const [application, setApplication] = useState(undefined); // undefined = still checking
    const [notice, setNotice] = useState("");
    const live = useLiveRound();

    useEffect(() => {
        let cancelled = false;
        OnlineRequest(`/courses/${slug}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) setCourse(res.data);
            else setError(res.message);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [slug]);

    // A student's existing application to this course
    useEffect(() => {
        if (!course || user?.role !== "student") return;
        let cancelled = false;
        OnlineRequest("/my-applications", { method: "GET" }).then((res) => {
            if (cancelled || (!res.success && application !== undefined)) return;
            const mine = (res.data || []).find((a) => a.course?._id === course._id && a.status !== "withdrawn");
            setApplication(mine || null);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [course, user, live]);

    if (error) return <div className="max-w-xl mx-auto px-4 py-14 sm:py-24 text-center text-gray-600 dark:text-gray-400">{error} <Link to="/online/courses" className="text-blue-600 underline">{t("See available courses")}</Link></div>;
    if (!course) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    const status = application && STATUS[application.status];
    // The academy's catalog text is shown in the reader's language (a teacher's own text stays as written)
    const roadmap = course.roadmap.map((s) => ({ title: quiet(s.title), description: quiet(s.description) }));
    const panel = (() => {
        if (!user) return (
            <>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Sign in with your student account to apply.")}</p>
                <Link to="/sign-in" state={{ from: `/online/courses/${course.slug}` }} className="mt-4 block rounded-xl bg-blue-600 px-5 py-3 text-center font-semibold text-white hover:bg-blue-700">{t("Sign in to apply")}</Link>
                <Link to="/sign-up" className="mt-2 block text-center text-sm font-semibold text-blue-600 dark:text-sky-400">{t("Create a free account")}</Link>
            </>
        );
        if (user.role !== "student") return <p className="text-sm text-gray-600 dark:text-gray-400">{t("Only student accounts can apply for online courses.")}</p>;
        if (!can(user, "applyOnline") && !application) return <p className="text-sm text-gray-600 dark:text-gray-400">{t("Applying for online courses is not open to your account. Contact the academy if you need it.")}</p>;
        if (application === undefined) return <Loader2 className="h-6 w-6 animate-spin text-gray-400" />;
        if (application) return (
            <div>
                {notice && <p className="mb-3 flex gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-3 text-sm text-emerald-800 dark:text-emerald-300"><CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5" /> {notice}</p>}
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Your application")} <strong className="font-mono">{application.code}</strong></p>
                <p className="mt-2"><Badge tone={status.tone}>{status.label}</Badge></p>
                {application.review?.note && application.review.note !== "Accepted automatically" && <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">{t("Note:")} {application.review.note}</p>}
                {/* Accepted: the next step is paying the month (paid courses) or the classroom */}
                {application.status === "approved" && (application.fee?.status === "unpaid"
                    ? <Link to={`/online/pay/${application._id}`} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700"><Wallet className="h-4 w-4" /> {t("Pay the first month")} <ArrowRight className="h-4 w-4" /></Link>
                    : <Link to={`/online/classroom/${course._id}`} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"><PlayCircle className="h-4 w-4" /> {t("Go to the classroom")} <ArrowRight className="h-4 w-4" /></Link>)}
                <Link to="/online/my-applications" className="mt-4 inline-block text-sm font-semibold text-blue-600 dark:text-sky-400">{t("All my applications →")}</Link>
            </div>
        );
        if (course.availability !== "open") return <p className="text-sm text-gray-600 dark:text-gray-400">{course.availability === "upcoming" ? t("Applications open soon. Check back later.") : t("Applications are closed.")}</p>;
        if (course.seatsLeft === 0) return <p className="text-sm text-gray-600 dark:text-gray-400">{t("This course is full.")}</p>;
        return <ApplyForm course={course} user={user} onApplied={(app, message) => { setApplication(app); setNotice(message); }} />;
    })();

    return (
        <div>
            {/* The hero: the teacher's hero image (if any) behind the course title */}
            <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 text-white">
                {course.heroImage && (
                    <>
                        <img src={course.heroImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
                        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-slate-950/30" />
                    </>
                )}
                <div className={`relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${course.heroImage ? "py-14 sm:py-24" : "py-10 sm:py-14"}`}>
                    <Link to="/online/courses" className="inline-flex items-center gap-1.5 text-sm text-blue-200/80 hover:text-white"><ArrowLeft className="h-4 w-4" /> {t("Available courses")}</Link>
                    <div className="mt-4 flex flex-wrap gap-2">
                        <Badge tone={CATEGORY_TONES[course.category]}>{t(course.category)}</Badge>
                        <Badge tone={AVAILABILITY[course.availability].tone}>{AVAILABILITY[course.availability].label}</Badge>
                    </div>
                    <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight">{quiet(course.title)}</h1>
                    {course.summary && <p className="mt-3 max-w-2xl text-lg text-blue-100/80">{quiet(course.summary)}</p>}
                    <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
                        <div className="flex items-center gap-2"><Wallet className="h-4 w-4 text-sky-300" /><dt className="sr-only">{t("Price")}</dt><dd className="font-semibold">{priceLabel(course.price)}</dd></div>
                        <div className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-sky-300" /><dt className="sr-only">{t("Duration")}</dt><dd>{durationLabel(course)} · {t(course.level)}</dd></div>
                        {course.seatsLeft !== null && <div className="flex items-center gap-2"><Users className="h-4 w-4 text-sky-300" /><dt className="sr-only">{t("Places")}</dt><dd>{course.seatsLeft === 1 ? t("1 place left") : t("{{n}} places left", { n: course.seatsLeft })}</dd></div>}
                    </dl>
                </div>
            </section>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 grid gap-8 lg:grid-cols-[1fr_22rem] items-start">
                <div className="space-y-8 min-w-0">
                    {course.description && (
                        <section>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t("About this course")}</h2>
                            <p className="mt-3 whitespace-pre-line leading-relaxed text-gray-700 dark:text-gray-300">{quiet(course.description)}</p>
                        </section>
                    )}

                    {roadmap.length > 0 && <TechRoadmap steps={roadmap} title={t("Course roadmap")} />}

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t("Schedule")}</h2>
                        <div className="mt-3"><ScheduleLine schedule={course.schedule} /></div>
                        {!course.schedule?.startDate && !course.schedule?.days?.length && <p className="mt-2 text-sm text-gray-500">{t("The schedule will be announced soon.")}</p>}
                    </section>

                    {course.requirements && (
                        <section>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t("Requirements")}</h2>
                            <p className="mt-3 whitespace-pre-line text-gray-700 dark:text-gray-300">{quiet(course.requirements)}</p>
                        </section>
                    )}

                    {course.teachers.length > 0 && (
                        <section>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">{course.teachers.length > 1 ? t("Teachers") : t("Teacher")}</h2>
                            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                                {course.teachers.map((teacher) => (
                                    <li key={teacher._id} className="flex items-center gap-3 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 p-4">
                                        <Avatar user={teacher} size="md" />
                                        <span className="min-w-0">
                                            <span className="block font-semibold text-gray-900 dark:text-white">{teacher.fullName}</span>
                                            {teacher.teacher?.specialization && <span className="block text-sm text-gray-500 dark:text-gray-400">{teacher.teacher.specialization}</span>}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>

                <aside className="lg:sticky lg:top-24 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 p-6">
                    <h2 className="flex items-center gap-2 font-bold text-gray-900 dark:text-white"><GraduationCap className="h-5 w-5 text-blue-600" /> {t("Apply for this course")}</h2>
                    {course.price > 0
                        ? <PriceTag amount={course.price} size="xl" caption={t("per month")} className="mt-3" />
                        : <p className="mt-1 text-2xl font-extrabold text-gray-900 dark:text-white">{priceLabel(course.price)}</p>}
                    {course.price > 0 && (
                        <p className="mt-3 flex gap-2 rounded-xl bg-blue-50 p-3 text-xs text-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
                            <CalendarClock className="h-4 w-4 flex-shrink-0" />
                            {t("Applying is free and you are accepted straight away. You pay the fee every month of the course; the lessons open as soon as the month is paid (EVC Plus, Zaad, Sahal, eDahab or card).")}
                        </p>
                    )}
                    <p className="mb-4 mt-2 text-xs text-gray-500 dark:text-gray-400">{course.price > 0 ? "" : t("No fee: this course is free.")}</p>
                    {panel}
                </aside>
            </div>
        </div>
    );
};

export default OnlineCourseDetail;
