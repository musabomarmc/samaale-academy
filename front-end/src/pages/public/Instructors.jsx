import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Briefcase, FileCheck2, GraduationCap, Presentation, RefreshCw } from "lucide-react";
import PageHero from "../../components/PageHero.jsx";
import Avatar from "../../components/Avatar.jsx";
import TaglineBand from "../../components/TaglineBand.jsx";
import NetworkAnimation from "../../components/animations/NetworkAnimation.jsx";
import TechOrbit from "../../components/animations/TechOrbit.jsx";
import Reveal from "../../components/motion/Reveal.jsx";
import { LEAD_INSTRUCTOR } from "../Courses/courses.js";
import { useT, tr } from "../../i18n/online.js";

/* ---------- Instructor photos ----------
   Photos live in  public/images/teachers/
   For each instructor the page tries, in this order, until one loads:
     1. an entry below:  "Full Name": "/images/teachers/file-name.jpeg"
     2. the photo saved on their account (person.avatar)
     3. /images/teachers/<full-name-as-slug>.(jpg|jpeg|png|webp)
        e.g. "Ali Hassan" -> /images/teachers/ali-hassan.jpg
   If nothing loads, the card falls back to the initials avatar. */
const TEACHER_PHOTOS = {
    "Musab Omar Abdulle": "/images/teachers/musabOmar.jpeg",
};

const EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

const slugify = (name = "") =>
    name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

// Manual entry wins; also matches a shorter or longer spelling of the same name
const manualPhoto = (name = "") => {
    const s = slugify(name);
    if (!s) return null;
    for (const [key, url] of Object.entries(TEACHER_PHOTOS)) {
        const k = slugify(key);
        if (k === s || k.startsWith(s) || s.startsWith(k)) return url;
    }
    return null;
};

// Every URL worth trying, best guess first
const photoCandidates = (person) => {
    const s = slugify(person.fullName);
    const list = [
        manualPhoto(person.fullName),
        person.avatar,
        ...EXTENSIONS.map((e) => `/images/teachers/${s}.${e}`)
    ];
    return [...new Set(list.filter((u) => typeof u === "string" && u))];
};

// Colour themes cycled across the cards
const TONES = [
    { photo: "from-sky-400 to-blue-600", bar: "from-sky-400 to-blue-500", chip: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300", icon: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400", iconHover: "group-hover:bg-sky-600" },
    { photo: "from-emerald-400 to-teal-600", bar: "from-emerald-400 to-teal-500", chip: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300", icon: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400", iconHover: "group-hover:bg-emerald-600" },
    { photo: "from-violet-400 to-indigo-600", bar: "from-violet-400 to-indigo-500", chip: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300", icon: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400", iconHover: "group-hover:bg-violet-600" },
    { photo: "from-amber-400 to-orange-600", bar: "from-amber-400 to-orange-500", chip: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300", icon: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400", iconHover: "group-hover:bg-amber-600" }
];

const STANDARDS = [
    {
        Icon: Briefcase,
        get title() { return tr("Professional expertise"); },
        get text() { return tr("Instructors are appointed on the strength of demonstrated, practical experience in the technologies they teach."); }
    },
    {
        Icon: FileCheck2,
        get title() { return tr("Reviewed experience"); },
        get text() { return tr("Each applicant's curriculum vitae, professional profile and portfolio are reviewed by the academy team before appointment."); }
    },
    {
        Icon: Presentation,
        get title() { return tr("Teaching excellence"); },
        get text() { return tr("Our faculty are expected to explain complex concepts with clarity, patience and a sustained focus on the learner's progress."); }
    },
    {
        Icon: RefreshCw,
        get title() { return tr("Continuous review"); },
        get text() { return tr("Course material is reviewed regularly to ensure that it remains accurate, current and aligned with professional practice."); }
    }
];

const SectionHeading = ({ eyebrow, title, text }) => {
    const t = useT();

    return (
        <Reveal className="max-w-2xl mx-auto text-center">
            <p className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 dark:bg-sky-500/10 dark:text-sky-300">
                <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-sky-400 to-emerald-400" />
                {t(eyebrow)}
            </p>
            <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">{t(title)}</h2>
            {text && <p className="mt-4 leading-relaxed text-gray-600 dark:text-gray-400">{t(text)}</p>}
        </Reveal>
    );
};

// Portrait: tries each candidate URL in turn, then falls back to the initials avatar
const FacultyPhoto = ({ person, tone, className = "" }) => {
    const candidates = photoCandidates(person);
    const [index, setIndex] = useState(0);
    const src = candidates[index]; // undefined once every option has failed

    const handleError = () => {
        if (import.meta.env.DEV) console.warn(`[Instructors] photo not found: ${src}`);
        setIndex((i) => i + 1);
    };

    return (
        <div className={`relative overflow-hidden bg-gradient-to-br ${tone.photo} ${className}`}>
            {/* soft light + pattern so empty/fallback photos still look designed */}
            <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/25 blur-2xl" />
            <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.6)_1px,transparent_0)] [background-size:18px_18px]" />
            {!src ? (
                <div className="absolute inset-0 grid place-items-center">
                    <Avatar user={person} size="xl" className="ring-4 ring-white/80" />
                </div>
            ) : (
                <img
                    key={src}
                    src={src}
                    alt={person.fullName}
                    loading="lazy"
                    decoding="async"
                    onError={handleError}
                    className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
            )}
        </div>
    );
};

const InstructorCard = ({ person, title, tone, featured = false }) => {
    const t = useT();

    if (featured) {
        return (
            <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm transition duration-300 hover:shadow-2xl hover:shadow-blue-900/10 dark:border-gray-800 dark:bg-gray-900 sm:flex-row">
                <FacultyPhoto person={person} tone={tone} className="aspect-[4/5] w-full sm:aspect-auto sm:min-h-[22rem] sm:w-2/5 sm:shrink-0" />
                <div className="relative flex flex-1 flex-col justify-center p-6 sm:p-8">
                    <div className={`pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gradient-to-br ${tone.bar} opacity-10 blur-2xl`} />
                    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                        <GraduationCap className="h-3.5 w-3.5" /> {t("Lead instructor")}
                    </span>
                    <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">{person.fullName}</h3>
                    <p className="mt-1 text-base text-gray-600 dark:text-gray-400">{t(title)}</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                        {STANDARDS.slice(0, 3).map(({ title: s }) => (
                            <span key={s} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${tone.chip}`}>
                                <BadgeCheck className="h-3.5 w-3.5" /> {t(s)}
                            </span>
                        ))}
                    </div>
                    <Link to="/courses" className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200">
                        {t("Browse the courses")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                </div>
            </article>
        );
    }

    return (
        <article className="group relative h-full overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-900/10 dark:border-gray-800 dark:bg-gray-900">
            <FacultyPhoto person={person} tone={tone} className="aspect-[4/5] w-full" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-gray-950/85 via-gray-950/40 to-transparent" />
            <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/20 text-white backdrop-blur-md ring-1 ring-white/30">
                <BadgeCheck className="h-5 w-5" />
            </span>
            <div className="absolute inset-x-0 bottom-0 p-5">
                <h3 className="text-lg font-bold leading-snug text-white">{person.fullName}</h3>
                <p className="mt-0.5 line-clamp-2 text-sm text-white/80">{t(title)}</p>
                <span className={`mt-3 block h-1 w-10 rounded-full bg-gradient-to-r ${tone.bar} transition-all duration-500 group-hover:w-20`} />
            </div>
        </article>
    );
};

const CardSkeleton = () => (
    <div className="h-full animate-pulse overflow-hidden rounded-3xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="aspect-[4/5] w-full bg-gray-100 dark:bg-gray-800" />
    </div>
);

const Instructors = () => {
    const t = useT();
    const [teachers, setTeachers] = useState(null);

    useEffect(() => {
        fetch("/api/public/instructors")
            .then((res) => res.json())
            .then((res) => setTeachers(res.data || []))
            .catch(() => setTeachers([]));
    }, []);

    const faculty = [
        { key: "lead", person: { fullName: LEAD_INSTRUCTOR.name, avatar: LEAD_INSTRUCTOR.image }, title: LEAD_INSTRUCTOR.title },
        ...(teachers || []).map((person) => ({ key: person._id, person, title: [person.teacher?.academicTitle, person.teacher?.department].filter(Boolean).join(" · ") || t("Instructor") }))
    ];

    return (
        <div>
            <PageHero
                eyebrow={t("Our Faculty")}
                title={t("Instruction led by accomplished practitioners")}
                subtitle={t("Every Samaale Academy course is delivered by professionals who combine practical industry experience with a commitment to rigorous, learner-centred teaching.")}
                visual={<TechOrbit />}
            >
                <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                    <a href="#faculty" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-white text-blue-700 font-semibold shadow-xl hover:-translate-y-0.5 transition">{t("Meet the faculty")}</a>
                    <Link to="/courses" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-white/10 border border-white/25 text-white font-semibold hover:bg-white/20 transition">{t("Browse the courses")} <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>
            </PageHero>

            {/* Faculty */}
            <section id="faculty" className="relative scroll-mt-20 overflow-hidden">
                <div className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-30 [background-image:radial-gradient(circle_at_1px_1px,rgba(59,130,246,0.14)_1px,transparent_0)] [background-size:26px_26px]" />
                <div className="pointer-events-none absolute -left-32 top-24 h-72 w-72 rounded-full bg-sky-300/25 blur-3xl dark:bg-sky-500/10" />
                <div className="pointer-events-none absolute -right-32 bottom-10 h-72 w-72 rounded-full bg-emerald-300/25 blur-3xl dark:bg-emerald-500/10" />

                <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
                    <SectionHeading eyebrow={t("Meet the faculty")} title={t("The educators behind our courses")} text={t("Our instructors bring professional knowledge of modern software development to every lesson they deliver.")} />

                    <div className="mt-12 grid gap-5 sm:gap-6 grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3">
                        {faculty.map(({ key, person, title }, i) => (
                            <Reveal
                                key={key}
                                delay={(i % 3) * 120}
                                className={`h-full ${i === 0 ? "min-[480px]:col-span-2 lg:col-span-2" : ""}`}
                            >
                                <InstructorCard person={person} title={title} tone={TONES[i % TONES.length]} featured={i === 0} />
                            </Reveal>
                        ))}
                        {teachers === null && (
                            <>
                                <CardSkeleton />
                                <CardSkeleton />
                            </>
                        )}
                    </div>
                </div>
            </section>

            {/* Standards */}
            <section className="relative overflow-hidden bg-gray-50 dark:bg-gray-950/40 border-y border-gray-200/70 dark:border-gray-800">
                <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-blue-200/30 blur-3xl dark:bg-blue-500/10" />
                <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
                    <SectionHeading eyebrow={t("Faculty standards")} title={t("The standards we uphold")} text={t("Every instructor appointed to Samaale Academy is expected to meet the following standards.")} />
                    <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {STANDARDS.map(({ Icon, title, text }, i) => {
                            const tone = TONES[i % TONES.length];
                            return (
                                <Reveal key={title} delay={i * 110} className="h-full">
                                    <div className="group relative h-full overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-900/5 dark:border-gray-800 dark:bg-gray-900">
                                        <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${tone.bar}`} />
                                        <span className={`inline-flex h-12 w-12 items-center justify-center rounded-xl transition duration-500 group-hover:text-white group-hover:-rotate-6 ${tone.icon} ${tone.iconHover}`}>
                                            <Icon className="h-6 w-6" />
                                        </span>
                                        <h3 className="mt-5 font-bold text-gray-900 dark:text-white">{t(title)}</h3>
                                        <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{t(text)}</p>
                                    </div>
                                </Reveal>
                            );
                        })}
                    </div>
                </div>
            </section>

            <TaglineBand
                tagline={t("Empowering Future Leaders")}
                title={t("Learn directly from our faculty")}
                text={t("Every course is taught by professionals who build software for a living. Continue your studies and put their experience to work in your own projects.")}
                cta={{ to: "/courses", label: t("Browse the courses") }}
                animation={<NetworkAnimation />}
            />
        </div>
    );
};

export default Instructors;