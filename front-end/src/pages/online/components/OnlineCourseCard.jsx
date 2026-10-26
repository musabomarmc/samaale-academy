import { createElement } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Clock, Hourglass, Languages, Repeat, Users } from "lucide-react";
import Avatar from "../../../components/Avatar.jsx";
import PriceTag from "../../../components/PriceTag.jsx";
import { iconFor, toneFor } from "../../../components/online/techIcons.js";
import { useT, quiet, formatDate } from "../../../i18n/online.js";

// The picture at the top of an Online course card: the teacher's cover image (darkened at the edges so the badges
// stay readable on any photo) or, when there is none, a generated tech cover in the roadmap's style.
//   children: badges laid over the picture
export const CourseCover = ({ course, className = "", children }) => {
    const tone = toneFor(course.title || "");
    const steps = (course.roadmap || []).slice(0, 7);
    return (
        <div className={`relative aspect-[16/10] overflow-hidden ${className}`}>
            {course.coverImage ? (
                <img src={course.coverImage} alt="" loading="lazy" decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
            ) : (
                <div aria-hidden className="absolute inset-0 bg-[#060c22]">
                    <div className="absolute inset-0 opacity-50" style={{ backgroundImage: "linear-gradient(rgba(148,197,255,.10) 1px, transparent 1px), linear-gradient(90deg, rgba(148,197,255,.10) 1px, transparent 1px)", backgroundSize: "26px 26px" }} />
                    <div className="absolute -left-10 -top-12 h-44 w-44 rounded-full blur-3xl opacity-60" style={{ background: tone.from }} />
                    <div className="absolute -bottom-16 -right-8 h-48 w-48 rounded-full blur-3xl opacity-50" style={{ background: tone.to }} />
                    {/* the course icon, glowing */}
                    <span className="absolute left-5 top-[38%] flex h-16 w-16 -translate-y-1/2 items-center justify-center rounded-2xl p-[2px] transition duration-500 group-hover:scale-110"
                        style={{ background: `linear-gradient(135deg, ${tone.from}, ${tone.to})`, boxShadow: `0 0 30px ${tone.from}80` }}>
                        <span className="flex h-full w-full items-center justify-center rounded-[14px] bg-slate-950/85">
                            {createElement(iconFor(course.title), { className: "h-8 w-8", style: { color: tone.from } })}
                        </span>
                    </span>
                    {/* a mini roadmap: one dot per step */}
                    {steps.length > 1 && (
                        <div className="absolute bottom-4 left-5 right-5 flex items-center">
                            <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full" style={{ background: `linear-gradient(90deg, ${tone.from}, ${tone.to})`, opacity: 0.7 }} />
                            <span className="relative flex w-full justify-between">
                                {steps.map((s, i) => (
                                    <span key={i} className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-950 ring-2" style={{ "--tw-ring-color": i % 2 ? tone.to : tone.from }} title={s.title}>
                                        {createElement(iconFor(s.title), { className: "h-2.5 w-2.5", style: { color: i % 2 ? tone.to : tone.from } })}
                                    </span>
                                ))}
                            </span>
                        </div>
                    )}
                </div>
            )}
            {/* keeps the badges readable on any picture */}
            <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/25" />
            <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">{children}</div>
        </div>
    );
};

// Glass badges over the picture
const Glass = ({ children, warn = false }) => (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 backdrop-blur-md ${warn ? "bg-amber-400 text-slate-950 ring-amber-200/60" : "bg-black/45 text-white ring-white/20"}`}>{children}</span>
);
const AVAILABILITY_DOT = { open: "bg-emerald-400", upcoming: "bg-amber-400", closed: "bg-gray-400" };

const Chip = ({ Icon, children, wide }) => (
    <span className={`flex min-w-0 items-center gap-1.5 rounded-lg ${wide ? "col-span-2" : ""} bg-gray-50 px-2 py-1.5 text-xs text-gray-700 dark:bg-gray-800/70 dark:text-gray-300`}>
        <Icon className="h-3.5 w-3.5 flex-shrink-0 text-blue-600 dark:text-sky-400" />
        <span className="truncate">{children}</span>
    </span>
);

const LANGUAGE = { so: "Somali", en: "English", both: "Somali and English" };

// An Online course on Available courses: the whole card opens the course page
const OnlineCourseCard = ({ course }) => {
    const t = useT();
    const teacher = course.teachers?.[0];
    const s = course.schedule || {};
    const few = course.seatsLeft !== null && course.seatsLeft !== undefined && course.seatsLeft <= 5;
    return (
        <Link to={`/online/courses/${course.slug}`}
            className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-500/10 dark:border-gray-800 dark:bg-gray-900">
            <CourseCover course={course}>
                <Glass><span className={`h-1.5 w-1.5 rounded-full ${AVAILABILITY_DOT[course.availability] || "bg-gray-400"}`} />
                    {course.availability === "open" ? t("Open for applications") : course.availability === "upcoming" ? t("Opening soon") : t("Closed")}</Glass>
                {few && course.seatsLeft > 0 && <Glass warn>{course.seatsLeft === 1 ? t("1 place left") : t("{{n}} places left", { n: course.seatsLeft })}</Glass>}
            </CourseCover>

            <div className="flex flex-1 flex-col p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-600 dark:text-sky-400">{t(course.category)} · {t(course.level)}</p>
                <h2 className="mt-1.5 line-clamp-2 text-xl font-extrabold leading-snug text-gray-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-sky-300">{quiet(course.title)}</h2>
                {course.summary && <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{quiet(course.summary)}</p>}

                {teacher && (
                    <div className="mt-4 flex items-center gap-2.5">
                        <Avatar user={teacher} size="sm" />
                        <span className="min-w-0 leading-tight">
                            <span className="block text-[11px] text-gray-500 dark:text-gray-400">{course.teachers.length > 1 ? t("Teachers") : t("Teacher")}</span>
                            <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{course.teachers.map((x) => x.fullName).join(", ")}</span>
                        </span>
                    </div>
                )}

                <div className="mb-5 mt-4 grid grid-cols-2 gap-1.5">
                    {s.startDate && <Chip Icon={CalendarDays} wide>{t("Starts {{date}}", { date: formatDate(s.startDate, { day: true, month: "short", year: true }) })}</Chip>}
                    {s.days?.length > 0 && <Chip Icon={Repeat}>{s.days.map((d) => t(d)).join(" · ")}</Chip>}
                    {s.time && <Chip Icon={Clock}>{s.time}</Chip>}
                    <Chip Icon={Hourglass}>{course.durationWeeks === 1 ? t("1 week") : t("{{n}} weeks", { n: course.durationWeeks })}</Chip>
                    {course.language && <Chip Icon={Languages}>{t(LANGUAGE[course.language] || "Somali")}</Chip>}
                    {!few && course.seatsLeft !== null && course.seatsLeft !== undefined && <Chip Icon={Users}>{t("{{n}} places left", { n: course.seatsLeft })}</Chip>}
                </div>

                <div className="mt-auto flex items-end justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                    {course.price > 0 ? <PriceTag amount={course.price} size="md" caption={t("per month")} /> : <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{t("Free")}</p>}
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition group-hover:bg-blue-700">
                        {course.availability === "open" ? t("Apply now") : t("View course")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                </div>
            </div>
        </Link>
    );
};

export default OnlineCourseCard;
