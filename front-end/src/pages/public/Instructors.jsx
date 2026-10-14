import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, ArrowRight, Briefcase, FileCheck2, Presentation, RefreshCw } from "lucide-react";
import PageHero from "../../components/PageHero.jsx";
import Avatar from "../../components/Avatar.jsx";
import TaglineBand from "../../components/TaglineBand.jsx";
import NetworkAnimation from "../../components/animations/NetworkAnimation.jsx";
import TechOrbit from "../../components/animations/TechOrbit.jsx";
import Reveal from "../../components/motion/Reveal.jsx";
import { LEAD_INSTRUCTOR } from "../Courses/courses.js";
import { useT, tr } from "../../i18n/online.js";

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
            <p className="text-xs font-semibold tracking-[0.25em] uppercase text-blue-600 dark:text-sky-400">{t(eyebrow)}</p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">{t(title)}</h2>
            {text && <p className="mt-4 leading-relaxed text-gray-600 dark:text-gray-400">{t(text)}</p>}
        </Reveal>
    );
};

const InstructorCard = ({ person, title }) => {
    const t = useT();

    return (
        <article className="group flex flex-col items-center text-center rounded-3xl p-7 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 hover:-translate-y-1 hover:shadow-xl transition">
            <span className="rounded-full p-1 bg-gradient-to-br from-sky-400 to-emerald-400 transition-transform duration-500 group-hover:rotate-6">
                <Avatar user={person} size="xl" className="ring-4 ring-white dark:ring-gray-900" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">{person.fullName}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">{t(title)}</p>
        </article>
    );
};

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
            <section id="faculty" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
                <SectionHeading eyebrow={t("Meet the faculty")} title={t("The educators behind our courses")} text={t("Our instructors bring professional knowledge of modern software development to every lesson they deliver.")} />
                <div className="mt-12 grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                    {faculty.map(({ key, person, title }, i) => (
                        <Reveal key={key} delay={(i % 3) * 120} className="h-full">
                            <InstructorCard person={person} title={title} />
                        </Reveal>
                    ))}
                </div>
                {teachers === null && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>}
            </section>

            {/* Standards */}
            <section className="bg-gray-50 dark:bg-gray-950/40 border-y border-gray-200/70 dark:border-gray-800">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
                    <SectionHeading eyebrow={t("Faculty standards")} title={t("The standards we uphold")} text={t("Every instructor appointed to Samaale Academy is expected to meet the following standards.")} />
                    <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {STANDARDS.map(({ Icon, title, text }, i) => (
                            <Reveal key={title} delay={i * 110} className="h-full">
                                <div className="group h-full rounded-2xl p-6 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-900/5 transition duration-300">
                                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-sky-400 transition duration-500 group-hover:bg-blue-600 group-hover:text-white group-hover:-rotate-6">
                                        <Icon className="h-6 w-6" />
                                    </span>
                                    <h3 className="mt-5 font-bold text-gray-900 dark:text-white">{t(title)}</h3>
                                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{t(text)}</p>
                                </div>
                            </Reveal>
                        ))}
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
