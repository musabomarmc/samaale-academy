import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Briefcase, FileCheck2, Presentation, RefreshCw } from "lucide-react";
import PageHero from "../components/PageHero.jsx";
import TaglineBand from "./components/TaglineBand.jsx";
import NetworkAnimation from "./components/animations/NetworkAnimation.jsx";
import TechOrbit from "./components/animations/TechOrbit.jsx";
import Reveal from "../components/motion/Reveal.jsx";
import { useT, tr } from "../i18n/online.js";
import { useInstructors } from "./instructorsData.js";
import { InstructorProfile, NoInstructors, ProfileSkeleton } from "./components/Faculty.jsx";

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

const Instructors = () => {
    const t = useT();
    const people = useInstructors();
    const { hash } = useLocation();

    // A face on the home page links to #instructor-<id>: scroll to that profile once the list has loaded
    useEffect(() => {
        if (!people || !hash.startsWith("#instructor-")) return;
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, [people, hash]);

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

                    <div className="mt-8 sm:mt-12">
                        {people && !people.length ? <NoInstructors /> : (
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {people
                                    ? people.map((person, i) => (
                                        <Reveal key={person._id} delay={(i % 3) * 120} className="h-full">
                                            <InstructorProfile person={person} i={i} />
                                        </Reveal>
                                    ))
                                    : [0, 1, 2].map((i) => <ProfileSkeleton key={i} />)}
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Standards */}
            <section className="relative overflow-hidden bg-gray-50 dark:bg-gray-950/40 border-y border-gray-200/70 dark:border-gray-800">
                <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-blue-200/30 blur-3xl dark:bg-blue-500/10" />
                <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
                    <SectionHeading eyebrow={t("Faculty standards")} title={t("The standards we uphold")} text={t("Every instructor appointed to Samaale Academy is expected to meet the following standards.")} />
                    <div className="mt-8 sm:mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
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