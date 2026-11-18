import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, BookOpen, Briefcase, Globe, GraduationCap, Languages, PlayCircle, Presentation, Wifi } from "lucide-react";
import { FaLinkedin } from "react-icons/fa";
import Reveal from "../../components/motion/Reveal.jsx";
import { initials } from "../../utils/roles.js";
import { roleLine } from "../instructorsData.js";
import { useT } from "../../i18n/online.js";

// Faces of the registered instructors. Photos come only from each instructor's own profile; without one, their initials.

const TONES = [
    { banner: "from-sky-500 via-blue-600 to-indigo-600", text: "text-blue-600 dark:text-sky-400", chip: "bg-sky-50 text-sky-700 ring-sky-100 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/20", stat: "text-sky-600 dark:text-sky-400" },
    { banner: "from-emerald-400 via-teal-500 to-cyan-600", text: "text-teal-600 dark:text-teal-400", chip: "bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20", stat: "text-emerald-600 dark:text-emerald-400" },
    { banner: "from-violet-500 via-purple-600 to-fuchsia-600", text: "text-violet-600 dark:text-violet-400", chip: "bg-violet-50 text-violet-700 ring-violet-100 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/20", stat: "text-violet-600 dark:text-violet-400" },
    { banner: "from-amber-400 via-orange-500 to-rose-500", text: "text-orange-600 dark:text-orange-400", chip: "bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20", stat: "text-orange-600 dark:text-orange-400" }
];
const toneOf = (i) => TONES[i % TONES.length];

// The profile photo, or the initials on a gradient when there is none (or it fails to load)
const FacePhoto = ({ person, className = "", textClass = "text-3xl" }) => {
    const [failed, setFailed] = useState(false);
    if (person.avatar && !failed) {
        return <img src={person.avatar} alt={person.fullName} loading="lazy" decoding="async" onError={() => setFailed(true)} className={`object-cover ${className}`} />;
    }
    return (
        <span role="img" aria-label={person.fullName} className={`grid place-items-center bg-gradient-to-br from-blue-500 to-indigo-600 font-extrabold text-white ${textClass} ${className}`}>
            {initials(person) || "?"}
        </span>
    );
};

// A round face with a slowly turning gradient ring
const RingFace = ({ person, size = "h-44 w-44 sm:h-52 sm:w-52 lg:h-56 lg:w-56" }) => (
    <span className={`motion-safe-anim relative block rounded-full p-1 shadow-2xl shadow-blue-900/20 transition duration-500 group-hover:scale-105 group-hover:shadow-blue-900/30 ${size}`}
        style={{ background: "conic-gradient(from var(--border-angle), #38bdf8, #34d399, #818cf8, #f472b6, #38bdf8)", animation: "border-spin 6s linear infinite" }}>
        <span className="block h-full w-full overflow-hidden rounded-full bg-white p-1.5 dark:bg-gray-900">
            <FacePhoto person={person} textClass="text-4xl sm:text-6xl" className="h-full w-full rounded-full object-top transition duration-700 group-hover:scale-110" />
        </span>
    </span>
);

// ---------- Home: faces and names only ----------

const FaceItem = ({ person, i }) => (
    <Link to={`/instructors#instructor-${person._id}`} className="group flex w-52 flex-shrink-0 flex-col items-center text-center sm:w-60 lg:w-64">
        <span className="motion-safe-anim block" style={{ animation: `float-y ${5 + (i % 3)}s ${(i % 4) * 0.4}s ease-in-out infinite` }}>
            <RingFace person={person} />
        </span>
        <span className="mt-5 line-clamp-2 text-lg font-extrabold text-gray-900 transition group-hover:text-blue-600 dark:text-white dark:group-hover:text-sky-400">{person.fullName}</span>
    </Link>
);

export const FacultyFaces = ({ people }) => {
    const t = useT();
    if (people && !people.length) return null;
    // many instructors: a slow, endless row (paused on hover); a few: one centred row
    const scrolling = people && people.length > 6;
    return (
        <section className="relative overflow-hidden border-y border-gray-200/70 bg-white px-4 py-12 sm:py-20 sm:px-6 lg:px-8 dark:border-gray-800 dark:bg-gray-900/50">
            <div aria-hidden className="motion-safe-anim pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-sky-300/25 blur-3xl dark:bg-sky-500/10" style={{ animation: "aurora 16s ease-in-out infinite" }} />
            <div aria-hidden className="motion-safe-anim pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-emerald-300/25 blur-3xl dark:bg-emerald-500/10" style={{ animation: "aurora 20s 2s ease-in-out infinite reverse" }} />
            <div className="relative mx-auto max-w-6xl">
                <Reveal className="mx-auto max-w-2xl text-center">
                    <span className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-600 dark:text-sky-400">{t("Our faculty")}</span>
                    <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl dark:text-white">{t("Meet the people who teach you")}</h2>
                </Reveal>

                <div className="mt-8 sm:mt-12">
                    {!people ? (
                        <div className="flex justify-center gap-8">
                            {[0, 1, 2].map((i) => <span key={i} className="flex flex-col items-center gap-5"><span className="h-44 w-44 animate-pulse rounded-full bg-gray-100 sm:h-52 sm:w-52 lg:h-56 lg:w-56 dark:bg-gray-800" /><span className="h-4 w-32 animate-pulse rounded bg-gray-100 dark:bg-gray-800" /></span>)}
                        </div>
                    ) : scrolling ? (
                        <div className="group/row relative overflow-hidden py-3 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
                            <div className="motion-safe-anim flex w-max gap-6 group-hover/row:[animation-play-state:paused]" style={{ animation: `marquee-x ${people.length * 4}s linear infinite` }}>
                                {[...people, ...people].map((person, i) => <FaceItem key={`${person._id}-${i}`} person={person} i={i} />)}
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-wrap justify-center gap-x-6 gap-y-6 sm:gap-y-10 py-3">
                            {people.map((person, i) => (
                                <Reveal key={person._id} from="scale" delay={i * 110}><FaceItem person={person} i={i} /></Reveal>
                            ))}
                        </div>
                    )}
                </div>

                <div className="mt-6 sm:mt-10 text-center">
                    <Link to="/instructors" className="inline-flex items-center gap-2 font-semibold text-blue-600 transition-all hover:gap-3 dark:text-blue-400">{t("Meet the faculty")} <ArrowRight className="h-4 w-4" /></Link>
                </div>
            </div>
        </section>
    );
};

// ---------- /instructors: the full profile ----------

const Stat = ({ value, label, tone }) => (
    <div className="rounded-2xl bg-gray-50 px-3 py-2.5 text-center ring-1 ring-gray-100 transition group-hover:bg-white dark:bg-gray-800/60 dark:ring-gray-800 dark:group-hover:bg-gray-800">
        <p className={`text-xl font-black tabular-nums ${tone.stat}`}>{value}</p>
        <p className="text-[11px] font-medium leading-tight text-gray-500 dark:text-gray-400">{label}</p>
    </div>
);

const InfoRow = ({ Icon, children }) => (
    <p className="flex items-start gap-2.5 text-sm text-gray-600 dark:text-gray-300">
        <Icon className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />
        <span className="min-w-0">{children}</span>
    </p>
);

export const InstructorProfile = ({ person, i }) => {
    const t = useT();
    const tone = toneOf(i);
    const [open, setOpen] = useState(false);
    const longBio = person.bio.length > 240;
    const stats = [
        person.teachingExperience && [person.teachingExperience, t("Years teaching")],
        person.industryExperience && [person.industryExperience, t("Years in industry")],
        person.courses.length > 0 && [person.courses.length, person.courses.length === 1 ? t("Course") : t("Courses")]
    ].filter(Boolean);

    return (
        <article id={`instructor-${person._id}`}
            className="group relative flex h-full scroll-mt-28 flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm transition duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-blue-900/10 target:ring-4 target:ring-sky-400/50 dark:border-gray-800 dark:bg-gray-900">
            {/* the big portrait: the instructor's own profile photo, with their name on it */}
            <div className={`relative aspect-[4/5] overflow-hidden bg-gradient-to-br ${tone.banner}`}>
                <div aria-hidden className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.7)_1px,transparent_0)] [background-size:16px_16px]" />
                <div aria-hidden className="motion-safe-anim absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/25 blur-3xl" style={{ animation: `aurora ${12 + (i % 3) * 3}s ease-in-out infinite` }} />
                <FacePhoto person={person} textClass="text-8xl" className="absolute inset-0 h-full w-full object-top transition duration-[1.2s] ease-out group-hover:scale-105" />
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-gray-950/85 via-gray-950/35 to-transparent" />
                {/* light sweep on hover */}
                <div aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-0 transition-all duration-1000 group-hover:left-[120%] group-hover:opacity-100" />
                <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/30 backdrop-blur-md">
                    <BadgeCheck className="h-3.5 w-3.5" /> {t("Verified instructor")}
                </span>
                <div className="absolute inset-x-0 bottom-0 p-6">
                    <h3 className="text-2xl font-extrabold tracking-tight text-white drop-shadow">{person.fullName}</h3>
                    <p className="mt-1 text-sm font-semibold text-white/85">{roleLine(person) || t("Instructor")}</p>
                    <span className="mt-3 block h-1 w-12 rounded-full bg-gradient-to-r from-white to-white/40 transition-all duration-500 group-hover:w-24" />
                </div>
            </div>

            <div className="relative flex flex-1 flex-col px-6 pb-6 pt-5">
                {person.department && <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{person.department}</p>}

                {stats.length > 0 && (
                    <div className={`mt-5 grid gap-2 ${stats.length === 3 ? "grid-cols-3" : stats.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
                        {stats.map(([value, label]) => <Stat key={label} value={value} label={label} tone={tone} />)}
                    </div>
                )}

                {person.bio && (
                    <div className="mt-5">
                        <p className={`whitespace-pre-line text-sm leading-relaxed text-gray-600 dark:text-gray-300 ${longBio && !open ? "line-clamp-4" : ""}`}>{person.bio}</p>
                        {longBio && <button type="button" onClick={() => setOpen((o) => !o)} className={`mt-1 text-xs font-semibold hover:underline ${tone.text}`}>{open ? t("Show less") : t("Read more")}</button>}
                    </div>
                )}

                <div className="mt-5 space-y-2.5">
                    {(person.degree || person.institution) && <InfoRow Icon={GraduationCap}>{[person.degree, person.institution].filter(Boolean).join(" — ")}</InfoRow>}
                    {person.languages.length > 0 && <InfoRow Icon={Languages}>{person.languages.join(", ")}</InfoRow>}
                    {!person.courses.length && person.subjects.length > 0 && <InfoRow Icon={Briefcase}>{person.subjects.join(", ")}</InfoRow>}
                </div>

                {person.courses.length > 0 && (
                    <div className="mt-5">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-400">{t("Courses taught")}</p>
                        <ul className="flex flex-wrap gap-2">
                            {person.courses.map((course) => (
                                <li key={course.link}>
                                    <Link to={course.link} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition hover:-translate-y-0.5 hover:shadow-md ${tone.chip}`}>
                                        {course.type === "online" ? <Wifi className="h-3.5 w-3.5" /> : <PlayCircle className="h-3.5 w-3.5" />} {course.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {(person.linkedIn || person.website) && (
                    <div className="mt-auto flex gap-2 pt-6">
                        {person.linkedIn && <a href={person.linkedIn} target="_blank" rel="noreferrer noopener" aria-label={`LinkedIn: ${person.fullName}`} className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-gray-600 transition hover:-translate-y-0.5 hover:bg-[#0a66c2] hover:text-white dark:bg-gray-800 dark:text-gray-300"><FaLinkedin className="h-4 w-4" /></a>}
                        {person.website && <a href={person.website} target="_blank" rel="noreferrer noopener" aria-label={`${t("Website")}: ${person.fullName}`} className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-gray-600 transition hover:-translate-y-0.5 hover:bg-gray-900 hover:text-white dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white dark:hover:text-gray-900"><Globe className="h-4 w-4" /></a>}
                    </div>
                )}
            </div>
        </article>
    );
};

export const ProfileSkeleton = () => (
    <div className="animate-pulse overflow-hidden rounded-3xl border border-gray-200/80 bg-white pb-6 dark:border-gray-800 dark:bg-gray-900">
        <div className="aspect-[4/5] bg-gray-100 dark:bg-gray-800" />
        <div className="mx-6 mt-5 h-4 w-1/2 rounded bg-gray-100 dark:bg-gray-800" />
        <div className="mx-6 mt-3 h-3 w-1/3 rounded bg-gray-100 dark:bg-gray-800" />
    </div>
);

export const NoInstructors = () => {
    const t = useT();
    return (
        <div className="mx-auto max-w-md rounded-3xl border border-dashed border-gray-300 p-6 sm:p-10 text-center dark:border-gray-700">
            <Presentation className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 font-semibold text-gray-700 dark:text-gray-200">{t("Our instructors will appear here soon.")}</p>
            <Link to="/courses" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline dark:text-sky-400"><BookOpen className="h-4 w-4" /> {t("Browse the courses")}</Link>
        </div>
    );
};
