import { Link } from "react-router-dom";
import {
    ArrowRight, Sparkles, BookOpen, Clock, GraduationCap, BadgeCheck, UserPlus, Code2, LineChart,
    Users, Award, Smartphone, Mail, MessageSquareText, Languages, Clock3, ShieldCheck, Wallet, Bot
} from "lucide-react";
import { BsWhatsapp } from "react-icons/bs";
import { SiJavascript, SiReact, SiNodedotjs, SiExpress, SiMongodb, SiHtml5, SiCss, SiTailwindcss, SiGit } from "react-icons/si";
import { useApi } from "../context/api.context.jsx";
import { courses, availableCourses, CATEGORIES } from "../offline/courses.js";
import { useInstructors } from "./instructorsData.js";
import { FacultyFaces } from "./components/Faculty.jsx";
import { useAcademyNumbers } from "./academyNumbers.js";
import { SITE, whatsappLink } from "../config/site.js";
import { dashboardPath } from "../utils/roles.js";
import CourseCard from "../components/CourseCard.jsx";
import CourseLogo from "../components/CourseLogo.jsx";
import ImageSlideshow from "../components/ImageSlideshow.jsx";
import CircuitAnimation from "../offline/components/CircuitAnimation.jsx";
import PlanetOrbit from "../offline/components/animations/PlanetOrbit.jsx";
import RadarOrbit from "../offline/components/animations/RadarOrbit.jsx";
import GyroOrbit from "../offline/components/animations/GyroOrbit.jsx";
import Reveal from "../components/motion/Reveal.jsx";
import TrailFollower from "../components/follower/TrailFollower.jsx";
import CountUp from "../components/motion/CountUp.jsx";
import { openAssistant } from "../components/assistant/AssistantWidget.jsx";
import { homeSlides } from "../components/slideshowData.js";
import { StoryBlocks, PocketClassroom, LifeGallery } from "./components/HomeShowcase.jsx";
// Photos from Pexels (free to use, pexels.com/license)
import phoneLearning from "../assets/home/step-register.jpg";
import liveLesson from "../assets/home/step-study.jpg";
import certificatePhoto from "../assets/home/step-certificate.png";
import teamCoding from "../assets/home/learn-together.jpg";
import videoTeacher from "../assets/home/live-class.jpg";
import { useT, tr } from "../i18n/online.js";

const STEPS = [
    {
        Icon: UserPlus,
        photo: phoneLearning, position: "center 28%",
        get alt() { return tr("A smiling student using his phone"); },
        get title() { return tr("Register"); },
        get text() { return tr("Create a student account in a few minutes and verify your email address to begin your complimentary seven-day trial."); }
    },
    {
        Icon: Code2,
        photo: liveLesson, position: "center 35%",
        get alt() { return tr("A student in a hijab taking notes while she studies"); },
        get title() { return tr("Study and build"); },
        get text() { return tr("Progress through concise video lessons and apply every concept by writing working code of your own."); }
    },
    {
        Icon: LineChart,
        photo: certificatePhoto, position: "center 22%",
        get alt() { return tr("A graduate holding her certificate"); },
        get title() { return tr("Advance and certify"); },
        get text() { return tr("Monitor your progress through each course and receive a verifiable certificate upon completion."); }
    }
];

const FEATURES = [
    {
        Icon: Award,
        get title() { return tr("Instruction by practitioners"); },
        get text() { return tr("Lessons are prepared by developers with practical experience of building and delivering software."); }
    },
    {
        Icon: Clock,
        get title() { return tr("Self-paced study"); },
        get text() { return tr("Every lesson remains available at any hour, so that learners may pause, review and revisit material as required."); }
    },
    {
        Icon: Smartphone,
        get title() { return tr("Study on any device"); },
        get text() { return tr("Courses may be followed on a computer or a mobile phone, wherever the learner may be."); }
    },
    {
        Icon: Users,
        get title() { return tr("A supportive community"); },
        get text() { return tr("Learners study alongside Somali peers and receive prompt assistance through WhatsApp."); }
    }
];

// Brand marks for the courses (crisper than the logo images on small tiles)
const BRAND = {
    javascript: { Icon: SiJavascript, color: "#e9b800" },
    reactjs: { Icon: SiReact, color: "#149eca" },
    "react-native": { Icon: SiReact, color: "#7c3aed" },
    nodejs: { Icon: SiNodedotjs, color: "#539e43" }
};
const BrandMark = ({ course, className }) => {
    const brand = BRAND[course.id];
    return brand ? <brand.Icon aria-hidden className={className} style={{ color: brand.color }} /> : <CourseLogo course={course} className={className} />;
};

// Technologies in the curriculum (planet graphic)
const CURRICULUM_TECH = [
    { name: "JavaScript", Icon: SiJavascript, color: "#e9b800" },
    { name: "React", Icon: SiReact, color: "#149eca" },
    { name: "Node.js", Icon: SiNodedotjs, color: "#539e43" },
    { name: "MongoDB", Icon: SiMongodb, color: "#00a35c" },
    { name: "Tailwind CSS", Icon: SiTailwindcss, color: "#0ea5e9" },
    { name: "Express", Icon: SiExpress, color: "#111827" },
    { name: "HTML5", Icon: SiHtml5, color: "#e34f26" },
    { name: "CSS", Icon: SiCss, color: "#663399" },
    { name: "Git", Icon: SiGit, color: "#f05032" }
];

// What every learner receives (radar graphic)
const EXPERIENCE_ITEMS = [
    { name: "Expert instruction", Icon: Award, color: "#2563eb" },
    { name: "Self-paced study", Icon: Clock, color: "#0891b2" },
    { name: "Any device", Icon: Smartphone, color: "#7c3aed" },
    { name: "Peer community", Icon: Users, color: "#059669" },
    { name: "Verified certificates", Icon: BadgeCheck, color: "#d97706" },
    { name: "Samaale AI assistant", Icon: Bot, color: "#0ea5e9" },
    { name: "Secure accounts", Icon: ShieldCheck, color: "#4f46e5" },
    { name: "Affordable plans", Icon: Wallet, color: "#16a34a" }
];

// Course marks floating around the gyroscope (closing invitation)

const SectionTitle = ({ eyebrow, title, subtitle, light = false }) => {
    const t = useT();

    return (
        <Reveal className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
            <span className={`text-xs font-semibold tracking-[0.25em] uppercase ${light ? "text-sky-300" : "text-blue-600 dark:text-sky-400"}`}>{t(eyebrow)}</span>
            <h2 className={`mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight ${light ? "text-white" : "text-gray-900 dark:text-white"}`}>{t(title)}</h2>
            {subtitle && <p className={`mt-4 leading-relaxed ${light ? "text-blue-100/75" : "text-gray-600 dark:text-gray-400"}`}>{t(subtitle)}</p>}
        </Reveal>
    );
};

const Home = () => {
    const t = useT();
    const instructors = useInstructors();
    const { user } = useApi();
    const numbers = useAcademyNumbers();
    const featured = [...courses].sort((a, b) => Number(!!a.comingSoon) - Number(!!b.comingSoon)).slice(0, 6);
    // Learning paths: the first four published self-paced courses, labelled with their category
    const paths = availableCourses.slice(0, 4).map((course) => ({ course, path: CATEGORIES.find((c) => c.id === course.category)?.label || t("Self-paced course") }));
    const courseItems = availableCourses.map((course) => ({ name: course.courseName, node: <BrandMark course={course} className="h-7 w-7 sm:h-8 sm:w-8" /> }));

    const stats = [
        { value: numbers.courses, suffix: "", label: t("Specialised courses") },
        { value: numbers.live, suffix: "", label: t("Live online courses") },
        { value: numbers.stages, suffix: "", label: t("Lessons and learning stages") },
        { value: 7, suffix: " days", label: t("Complimentary trial") }
    ];

    return (
        <div>
            {/* Floating WhatsApp button */}
            <a
                href={whatsappLink()}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("Chat with us on WhatsApp")}
                className="fixed bottom-24 right-6 z-40 p-3 rounded-full bg-green-500 hover:bg-green-600 text-white shadow-xl shadow-green-500/30 hover:scale-110 transition"
            >
                <BsWhatsapp className="w-6 h-6" />
            </a>

            {/* Hero */}
            <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950">
                <div aria-hidden className="absolute -top-32 -left-32 w-[32rem] h-[32rem] rounded-full bg-blue-600/25 blur-3xl" />
                <div aria-hidden className="absolute -bottom-40 -right-20 w-[36rem] h-[36rem] rounded-full bg-indigo-600/20 blur-3xl" />
                <div aria-hidden className="absolute inset-0 opacity-[0.07] bg-[linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] bg-[size:48px_48px]" />
                <TrailFollower preset="stardust" />

                {/* Phones: text → slideshow → stats. Desktop: text and stats on the left; the arc slideshow fills the right half, flush with the screen edge */}
                <div className="relative lg:static max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16 grid gap-8 lg:gap-x-12 lg:gap-y-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
                    <div className="relative lg:col-start-1 lg:row-start-1">
                        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-sm text-blue-100">
                            <Sparkles className="h-4 w-4 text-amber-300" /> {t("Learn. Lead. Inspire")}</span>
                        <h1 className="mt-6 text-4xl sm:text-5xl xl:text-[3.4rem] font-extrabold tracking-tight text-white leading-[1.08]">{t("Master software development.")}<br />
                            <span className="bg-gradient-to-r from-sky-300 via-blue-300 to-emerald-300 bg-clip-text text-transparent">{t("Build your career in technology.")}</span>
                        </h1>
                        <p className="mt-6 text-lg sm:text-xl text-blue-100/80 max-w-2xl leading-relaxed">{t("Samaale Academy offers structured, project-based programmes in JavaScript, React, React Native and Node.js, delivered online and designed to be completed at your own pace.")}</p>

                        <div className="mt-8 flex flex-col sm:flex-row gap-3">
                            <Link to="/courses" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white text-blue-700 font-semibold shadow-xl hover:-translate-y-0.5 transition">
                                <BookOpen className="h-5 w-5" /> {t("Explore our courses")}</Link>
                            {user ? (
                                <Link to={dashboardPath(user)} className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white/10 border border-white/25 text-white font-semibold hover:bg-white/20 transition">{t("Continue to your dashboard")} <ArrowRight className="h-5 w-5" />
                                </Link>
                            ) : (
                                <Link to="/sign-up" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white/10 border border-white/25 text-white font-semibold hover:bg-white/20 transition">{t("Register for free")} <ArrowRight className="h-5 w-5" />
                                </Link>
                            )}
                        </div>
                    </div>

                    <div className="relative lg:absolute lg:right-0 lg:top-1/2 lg:-translate-y-1/2 lg:w-1/2 lg:max-w-[60rem]">
                        <div aria-hidden className="lg:hidden absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-sky-500/30 via-blue-500/10 to-indigo-500/30 blur-2xl" />
                        <ImageSlideshow slides={homeSlides} label={t("Learning at Samaale Academy")} variant="arc" aspect="arc" className="relative" />
                        <Link
                            to="/pricing"
                            className="hidden sm:flex absolute -left-6 top-16 items-center gap-3 rounded-2xl bg-white/95 dark:bg-gray-900/95 px-4 py-3 shadow-xl ring-1 ring-black/5 backdrop-blur hover:-translate-y-0.5 transition"
                        >
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600"><Sparkles className="h-5 w-5" /></span>
                            <span>
                                <span className="block text-sm font-bold text-gray-900 dark:text-white">{t("Free 7-day trial")}</span>
                                <span className="block text-xs text-gray-500 dark:text-gray-400">{t("No payment required")}</span>
                            </span>
                        </Link>
                    </div>

                    <dl className="relative grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 lg:max-w-lg lg:col-start-1 lg:row-start-2 lg:self-start">
                        {stats.map(({ value, suffix, label }) => (
                            <div key={label} className="flex flex-col-reverse rounded-2xl bg-white/5 border border-white/10 px-4 py-3 backdrop-blur-sm">
                                <dt className="text-sm text-blue-200/70 mt-1">{t(label)}</dt>
                                <dd className="text-2xl font-extrabold text-white"><CountUp value={value} suffix={suffix} /></dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </section>

            {/* Courses (confetti follows the mouse) */}
            <section className="relative py-12 sm:py-20 px-4 sm:px-6 lg:px-8">
                <TrailFollower preset="confetti" above />
                <div className="relative max-w-7xl mx-auto">
                    <SectionTitle eyebrow={t("Our courses")} title={t("Programmes designed for every stage of learning")} subtitle={t("Each course is organised into concise lessons, combining video instruction, written notes and code that learners write alongside the instructor.")} />
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {featured.map((course, i) => (
                            <Reveal key={course.id} delay={(i % 3) * 110} className="h-full">
                                <CourseCard course={course} />
                            </Reveal>
                        ))}
                    </div>
                    <div className="text-center mt-6 sm:mt-10">
                        <Link to="/courses" className="inline-flex items-center gap-2 font-semibold text-blue-600 dark:text-blue-400 hover:gap-3 transition-all">{t("View the complete catalogue")} <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* Learn · Build · Get hired: photos alternating with text */}
            <StoryBlocks />

            {/* Curriculum: planet orbit */}
            <section className="relative overflow-hidden py-12 sm:py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-950 via-[#0b1d45] to-indigo-950">
                <div aria-hidden className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] bg-[size:28px_28px]" />
                <div aria-hidden className="motion-safe-anim absolute -top-24 right-[10%] h-80 w-80 rounded-full bg-sky-500/20 blur-3xl" style={{ animation: "aurora 18s ease-in-out infinite" }} />
                <TrailFollower preset="code" />
                <div className="relative max-w-7xl mx-auto grid gap-8 sm:gap-12 lg:grid-cols-2 items-center">
                    <Reveal from="scale" className="order-2 lg:order-1">
                        <PlanetOrbit items={CURRICULUM_TECH} label={t("Our curriculum: {{v0}}", { v0: CURRICULUM_TECH.map((i) => i.name).join(", ") })} />
                    </Reveal>
                    <div className="order-1 lg:order-2">
                        <Reveal>
                            <span className="text-xs font-semibold tracking-[0.25em] uppercase text-sky-300">{t("Our curriculum")}</span>
                            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">{t("Built on the technologies that power the modern web")}</h2>
                            <p className="mt-4 text-blue-100/80 leading-relaxed max-w-xl">{t("Our programmes concentrate on the languages, frameworks and tools in use across today's software industry, arranged into complementary learning paths.")}</p>
                        </Reveal>
                        {paths.length > 0 && <ol className="mt-8 space-y-3">
                            {paths.map(({ path, course }, i) => (
                                <Reveal as="li" key={course.id} from="right" delay={i * 110}>
                                    <Link to={course.courseLink} className="group flex items-center gap-4 rounded-2xl bg-white/5 border border-white/10 p-3 pr-5 hover:bg-white/10 hover:border-sky-300/30 transition">
                                        <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-white shadow-lg">
                                            <BrandMark course={course} className="h-7 w-7" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/90">{t("Path {{n}}", { n: i + 1 })} · {path}</span>
                                            <span className="block font-bold text-white">{t(course.courseName)}</span>
                                        </span>
                                        <span className="hidden sm:block text-sm text-blue-100/60">{t("{{n}} lessons", { n: course.lessons })}</span>
                                        <ArrowRight className="h-4 w-4 text-sky-300 transition-transform group-hover:translate-x-1" />
                                    </Link>
                                </Reveal>
                            ))}
                        </ol>}
                    </div>
                </div>
            </section>

            {/* How it works */}
            <section className="py-12 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-gray-900/50 border-b border-gray-200/70 dark:border-gray-800">
                <div className="max-w-6xl mx-auto">
                    <SectionTitle eyebrow={t("How it works")} title={t("Your pathway in three stages")} subtitle={t("A clear progression from registration to a recognised, verifiable achievement.")} />
                    <ol className="relative grid gap-6 md:grid-cols-3">
                        <span aria-hidden className="hidden md:block absolute top-[13.5rem] left-[16%] right-[16%] h-0.5 rounded-full bg-gradient-to-r from-sky-400 via-blue-500 to-emerald-400 opacity-50" />
                        {STEPS.map(({ Icon, title, text, photo, position, contain, alt }, index) => (
                            <Reveal as="li" key={title} delay={index * 150} className="group relative overflow-hidden rounded-3xl bg-slate-50 dark:bg-gray-900 border border-gray-200/70 dark:border-gray-800 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-blue-900/10 transition duration-500">
                                {/* the photo: shown at about its own size, so it stays sharp; a slow zoom on hover */}
                                <div className={`relative h-52 overflow-hidden ${contain ? "bg-gradient-to-br from-sky-50 via-white to-blue-100 dark:from-slate-800 dark:via-slate-900 dark:to-blue-950" : ""}`}>
                                    <img src={photo} alt={alt} loading="lazy" decoding="async" style={{ objectPosition: position }}
                                        className={`h-full w-full transition duration-700 ease-out group-hover:scale-105 ${contain ? "object-contain p-3 mix-blend-multiply dark:mix-blend-normal" : "object-cover"}`} />
                                    {!contain && <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent" />}
                                    <span className="absolute left-4 top-4 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-blue-700 shadow-sm backdrop-blur dark:bg-slate-900/80 dark:text-sky-300">{t("Step {{n}}", { n: index + 1 })}</span>
                                </div>
                                <div className="relative px-6 pb-6">
                                    <span className="relative -mt-7 inline-flex p-3 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-blue-600/30 ring-4 ring-slate-50 transition duration-500 group-hover:-rotate-6 dark:ring-gray-900"><Icon className="h-6 w-6" /></span>
                                    <h3 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">{t(title)}</h3>
                                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{t(text)}</p>
                                </div>
                            </Reveal>
                        ))}
                    </ol>
                </div>
            </section>

            {/* Live classes and learning together: a photo collage with floating details */}
            <section className="relative overflow-x-clip py-12 sm:py-20 px-4 sm:px-6 lg:px-8">
                <div aria-hidden className="motion-safe-anim absolute -left-24 top-10 h-72 w-72 rounded-full bg-sky-300/25 blur-3xl dark:bg-sky-500/10" style={{ animation: "aurora 16s ease-in-out infinite" }} />
                <div className="relative max-w-7xl mx-auto grid gap-8 sm:gap-14 lg:grid-cols-[1.05fr_1fr] items-center">
                    <Reveal from="left" className="relative mx-auto w-full max-w-xl pb-10 sm:pb-16 pr-6 sm:pr-14">
                        {/* the team photo */}
                        <div className="group relative overflow-hidden rounded-[2rem] shadow-2xl shadow-blue-950/20 ring-1 ring-black/5">
                            <img src={teamCoding} alt={t("Three students studying together on a laptop")} loading="lazy" decoding="async"
                                className="aspect-[16/10] w-full object-cover transition duration-[1.2s] ease-out group-hover:scale-105" />
                            <span aria-hidden className="absolute inset-0 bg-gradient-to-tr from-blue-950/40 via-transparent to-transparent" />
                        </div>
                        {/* the teacher on a video call, overlapping */}
                        <div className="motion-safe-anim absolute bottom-0 right-0 w-[52%] overflow-hidden rounded-3xl border-4 border-white shadow-2xl shadow-blue-950/25 dark:border-gray-900" style={{ animation: "float-y 6s ease-in-out infinite" }}>
                            <img src={videoTeacher} alt={t("A student in a video lesson with her teacher")} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
                            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white shadow">
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> {t("Live")}
                            </span>
                        </div>
                        {/* floating details */}
                        <div className="motion-safe-anim absolute -left-3 top-8 flex items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur dark:bg-gray-900/95" style={{ animation: "float-y 5s 0.6s ease-in-out infinite" }}>
                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60"><Users className="h-5 w-5" /></span>
                            <span><span className="block text-sm font-bold text-gray-900 dark:text-white">{t("Small teams")}</span><span className="block text-xs text-gray-500 dark:text-gray-400">{t("Classes that fit your timetable")}</span></span>
                        </div>
                        <div className="motion-safe-anim absolute -left-2 bottom-24 hidden items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur sm:flex dark:bg-gray-900/95" style={{ animation: "float-y 7s 1.2s ease-in-out infinite" }}>
                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60"><Award className="h-5 w-5" /></span>
                            <span><span className="block text-sm font-bold text-gray-900 dark:text-white">{t("Certificate")}</span><span className="block text-xs text-gray-500 dark:text-gray-400">{t("When you finish the course")}</span></span>
                        </div>
                    </Reveal>
                    <Reveal from="right">
                        <span className="text-xs font-semibold tracking-[0.25em] uppercase text-blue-600 dark:text-sky-400">{t("Live online courses")}</span>
                        <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">{t("Learn live, with a teacher and your classmates")}</h2>
                        <p className="mt-4 text-gray-600 dark:text-gray-400 leading-relaxed">{t("Join a class that meets online at set times. Ask your teacher questions as they explain, work on projects with your classmates, and keep every lesson to review later.")}</p>
                        <ul className="mt-7 space-y-3">
                            {[
                                [MessageSquareText, "Ask questions during the class", "Your teacher answers you live, on camera."],
                                [Users, "A team that learns with you", "We place you in a team whose times suit you."],
                                [BookOpen, "Lessons, quizzes and assignments", "Everything stays in your classroom after the class."]
                            ].map(([Icon, title, text], i) => (
                                <Reveal as="li" key={title} delay={i * 120} className="flex gap-4 rounded-2xl border border-gray-200/70 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900">
                                    <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-blue-600/25"><Icon className="h-5 w-5" /></span>
                                    <span><span className="block font-bold text-gray-900 dark:text-white">{t(title)}</span><span className="block text-sm text-gray-600 dark:text-gray-400">{t(text)}</span></span>
                                </Reveal>
                            ))}
                        </ul>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link to="/online/courses" className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-3.5 font-semibold text-white shadow-xl shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700">{t("See live courses")} <ArrowRight className="h-5 w-5" /></Link>
                            <Link to="/courses" className="inline-flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-6 py-3.5 font-semibold text-gray-800 transition hover:-translate-y-0.5 hover:border-blue-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">{t("Self-paced courses")}</Link>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* Samaale AI (a network of particles follows the mouse) */}
            <section className="relative overflow-hidden py-12 sm:py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-950 via-[#0b1d45] to-slate-950">
                <div aria-hidden className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] bg-[size:28px_28px]" />
                <TrailFollower preset="neural" />
                <div className="relative max-w-7xl mx-auto grid gap-8 sm:gap-12 lg:grid-cols-2 items-center">
                    <Reveal>
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-400/10 border border-sky-300/20 text-xs font-semibold uppercase tracking-widest text-sky-300">
                            <Sparkles className="h-3.5 w-3.5" /> {t("Samaale AI")}</span>
                        <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">{t("An academic assistant, available at every hour")}</h2>
                        <p className="mt-4 text-blue-100/80 leading-relaxed max-w-xl">{t("Samaale AI explains code step by step, assists in resolving errors and answers questions concerning our courses and plans. It responds in Somali, English and Arabic.")}</p>
                        <ul className="mt-7 grid gap-3 sm:grid-cols-2 max-w-xl">
                            {[
                                [MessageSquareText, "Step-by-step code explanations"],
                                [BookOpen, "Guidance on courses and plans"],
                                [Languages, "Somali, English and Arabic"],
                                [Clock3, "Available 24 hours a day"]
                            ].map(([Icon, text]) => (
                                <li key={text} className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm font-medium text-white">
                                    <Icon className="h-5 w-5 text-sky-300 flex-shrink-0" /> {t(text)}
                                </li>
                            ))}
                        </ul>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <button type="button" onClick={() => openAssistant()}
                                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-sky-400 to-emerald-400 text-slate-900 font-bold shadow-xl shadow-sky-500/20 hover:-translate-y-0.5 transition">
                                <Sparkles className="h-5 w-5" /> {t("Chat with Samaale AI")}</button>
                            <button type="button" onClick={() => openAssistant(t("What is the difference between let, const and var in JavaScript?"))}
                                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white/10 border border-white/20 text-white text-sm font-semibold hover:bg-white/20 transition">{t("Example: “let, const and var”")}</button>
                        </div>
                    </Reveal>
                    <Reveal from="scale" className="relative">
                        <div aria-hidden className="absolute inset-8 rounded-full bg-sky-500/20 blur-3xl" />
                        <CircuitAnimation className="relative" />
                    </Reveal>
                </div>
            </section>

            {/* Your classroom in your pocket: a circle photo with floating messages */}
            <PocketClassroom />

            {/* Why us: radar orbit */}
            <section className="overflow-x-clip py-12 sm:py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto grid gap-8 sm:gap-12 lg:grid-cols-[1fr_1.05fr] items-center">
                    <div>
                        <Reveal>
                            <span className="text-xs font-semibold tracking-[0.25em] uppercase text-blue-600 dark:text-sky-400">{t("Why Samaale Academy")}</span>
                            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">{t("An education designed around the learner")}</h2>
                            <p className="mt-4 text-gray-600 dark:text-gray-400 leading-relaxed">{t("We teach the tools that employers rely upon and we teach them through applied projects, so that every learner completes each course with work of their own to present.")}</p>
                        </Reveal>
                        <div className="mt-8 grid gap-4 sm:grid-cols-2">
                            {FEATURES.map(({ Icon, title, text }, i) => (
                                <Reveal key={title} delay={i * 100} className="h-full">
                                    <div className="group h-full p-6 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/70 dark:border-gray-800 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-900/5 transition duration-300">
                                        <span className="inline-flex p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 transition duration-500 group-hover:bg-blue-600 group-hover:text-white group-hover:-rotate-6"><Icon className="h-5 w-5" /></span>
                                        <h3 className="mt-4 font-bold text-gray-900 dark:text-white">{t(title)}</h3>
                                        <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{t(text)}</p>
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                    <Reveal from="scale">
                        <RadarOrbit
                            items={EXPERIENCE_ITEMS}
                            center={<GraduationCap className="h-1/2 w-1/2" strokeWidth={1.6} />}
                            label={t("What every Samaale Academy learner receives: {{v0}}", { v0: EXPERIENCE_ITEMS.map((i) => i.name).join(", ") })}
                        />
                    </Reveal>
                </div>
            </section>

            {/* Our faculty: the registered instructors' faces and names */}
            <FacultyFaces people={instructors} />

            {/* Life at Samaale Academy: photo gallery */}
            <LifeGallery />

            {/* Invitation */}
            <section className="overflow-x-clip px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
                <Reveal from="scale" className="relative max-w-7xl mx-auto overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 shadow-2xl shadow-blue-950/20">
                    <div aria-hidden className="motion-safe-anim absolute -top-20 -left-10 h-72 w-72 rounded-full bg-blue-500/30 blur-3xl" style={{ animation: "aurora 14s ease-in-out infinite" }} />
                    <div aria-hidden className="motion-safe-anim absolute -bottom-24 right-1/3 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" style={{ animation: "aurora 18s 1s ease-in-out infinite reverse" }} />
                    <TrailFollower preset="embers" />
                    <div className="relative grid items-center gap-6 lg:grid-cols-[1.2fr_0.8fr] px-6 py-12 sm:px-12 lg:py-10">
                        <div className="text-center lg:text-left">
                            <GraduationCap className="h-10 w-10 text-sky-300 mx-auto lg:mx-0" />
                            <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">{user ? t("Continue your studies") : t("Begin your studies today")}</h2>
                            <p className="mt-3 max-w-xl mx-auto lg:mx-0 text-blue-100/80 leading-relaxed">
                                {user
                                    ? t("Pick up where you left off, or start a new course. Every lesson is available whenever you are ready.")
                                    : t("Register for a free student account and receive seven days of complimentary access to the course of your choice. No payment is required to begin.")}
                            </p>
                            <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                                <Link to={user ? "/courses" : "/sign-up"} className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white text-blue-700 font-semibold shadow-xl hover:-translate-y-0.5 transition">
                                    {user ? t("Select a course") : t("Begin your free trial")} <ArrowRight className="h-5 w-5" />
                                </Link>
                                <Link to="/pricing" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white/10 border border-white/25 text-white font-semibold hover:bg-white/20 transition">{t("View plans and pricing")}</Link>
                            </div>
                        </div>
                        {courseItems.length > 0 && <GyroOrbit items={courseItems} className="max-w-[19rem] sm:max-w-sm" label={t("Our courses: {{v0}}", { v0: courseItems.map((i) => i.name).join(", ") })} />}
                    </div>
                </Reveal>

                <div className="max-w-7xl mx-auto mt-6 grid gap-6">
                    <Reveal from="right" className="flex flex-col justify-center gap-5 p-8 sm:p-10 rounded-3xl bg-white dark:bg-gray-900 border border-gray-200/70 dark:border-gray-800">
                        <div className="flex items-start gap-4">
                            <BadgeCheck className="h-10 w-10 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                            <div>
                                <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">{t("Have a question before enrolling?")}</h2>
                                <p className="mt-2 text-gray-600 dark:text-gray-400">{t("Our team ordinarily responds on WhatsApp within a few hours.")}</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <a href={whatsappLink()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-500 hover:bg-green-600 text-white text-sm font-semibold transition">
                                <BsWhatsapp className="h-4 w-4" /> {t("WhatsApp")}</a>
                            <a href={`mailto:${SITE.email}`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                                <Mail className="h-4 w-4" /> {t("Email us")}</a>
                        </div>
                    </Reveal>
                </div>
            </section>
        </div>
    );
};

export default Home;
