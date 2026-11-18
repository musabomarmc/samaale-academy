import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight, Target, Eye, ShieldCheck, GraduationCap, Hammer, Globe2, HeartHandshake, Lightbulb, Scale,
    UserPlus, PlayCircle, Code2, MessagesSquare, Award, Wallet, Smartphone, BadgeCheck, Headset, Check
} from "lucide-react";
import PageHero from "../components/PageHero.jsx";
import { useAcademyNumbers } from "./academyNumbers.js";
import ImageSlideshow from "../components/ImageSlideshow.jsx";
import { aboutSlides } from "../components/slideshowData.js";
import TaglineBand from "./components/TaglineBand.jsx";
import OrbitAnimation from "./components/animations/OrbitAnimation.jsx";
import Reveal from "../components/motion/Reveal.jsx";
import TrailFollower from "../components/follower/TrailFollower.jsx";
import CountUp from "../components/motion/CountUp.jsx";
import { prefersReducedMotion, useInView } from "../components/motion/motion.js";
import { useT, tr, rich } from "../i18n/online.js";

const PILLARS = [
    {
        Icon: Target,
        get title() { return tr("Our Mission"); },
        get text() { return tr("To provide rigorous, accessible and affordable education in software development, enabling every committed learner to acquire the skills required for a career in technology."); }
    },
    {
        Icon: Eye,
        get title() { return tr("Our Vision"); },
        get text() { return tr("A self-sustaining Somali technology community whose professionals design, build and maintain the digital systems on which their nation and the wider world depend."); }
    },
    {
        Icon: ShieldCheck,
        get title() { return tr("Our Commitment"); },
        get text() { return tr("To uphold the highest standards of teaching quality, academic integrity and learner support in every course we offer."); }
    }
];

const VALUES = [
    {
        Icon: GraduationCap,
        get title() { return tr("Academic excellence"); },
        get text() { return tr("Our curriculum is held to professional standards and reviewed continually to ensure that it remains current, accurate and relevant."); }
    },
    {
        Icon: Hammer,
        get title() { return tr("Learning through practice"); },
        get text() { return tr("Knowledge is consolidated through application. Every module requires learners to design, write and complete working software of their own."); }
    },
    {
        Icon: Globe2,
        get title() { return tr("Accessibility and inclusion"); },
        get text() { return tr("Our pricing and delivery are structured so that neither financial nor geographic circumstances stand between a learner and an education."); }
    },
    {
        Icon: Scale,
        get title() { return tr("Integrity"); },
        get text() { return tr("Credentials are awarded only for completed work, and every certificate may be verified publicly by means of its unique reference code."); }
    },
    {
        Icon: HeartHandshake,
        get title() { return tr("Community and mentorship"); },
        get text() { return tr("Learners are supported by instructors, by their peers and by an AI study assistant, so that no question is left unanswered."); }
    },
    {
        Icon: Lightbulb,
        get title() { return tr("Innovation"); },
        get text() { return tr("We adopt new teaching methods and technologies wherever they demonstrably improve the quality of the learning experience."); }
    }
];

const STEPS = [
    {
        Icon: UserPlus,
        get title() { return tr("Enrolment"); },
        get text() { return tr("Learners register an account and begin with a seven-day complimentary trial before selecting the plan best suited to their schedule and budget."); }
    },
    {
        Icon: PlayCircle,
        get title() { return tr("Structured instruction"); },
        get text() { return tr("Concepts are introduced through concise video lessons and accompanying notes, arranged in a carefully sequenced curriculum."); }
    },
    {
        Icon: Code2,
        get title() { return tr("Applied projects"); },
        get text() { return tr("Each stage of a course requires learners to write working code, reinforcing theory through direct and practical experience."); }
    },
    {
        Icon: MessagesSquare,
        get title() { return tr("Guidance and support"); },
        get text() { return tr("Questions may be directed to our instructors or to the Samaale AI assistant, which is available at all hours."); }
    },
    {
        Icon: Award,
        get title() { return tr("Certification"); },
        get text() { return tr("Upon completion, learners receive a certificate bearing a unique reference code that any employer or institution may verify online."); }
    }
];

const COMMITMENTS = [
    {
        Icon: Wallet,
        get title() { return tr("Affordable access"); },
        get text() { return tr("Plans begin at $0.50 per day, and the annual plan represents a saving of $11 against monthly enrolment. Payment is accepted through EVC Plus, Zaad and Sahal."); }
    },
    {
        Icon: Smartphone,
        get title() { return tr("Flexible study"); },
        get text() { return tr("Courses may be followed on a computer or a mobile device, with up to two devices active on a single account at any one time."); }
    },
    {
        Icon: BadgeCheck,
        get title() { return tr("Verifiable credentials"); },
        get text() { return tr("Every certificate we issue can be confirmed on our public verification page."); },
        link: {
            to: "/verify",
            get label() { return tr("Verify a certificate"); }
        }
    },
    {
        Icon: Headset,
        get title() { return tr("Dedicated support"); },
        get text() { return tr("Our team may be contacted by WhatsApp and by email, and the Samaale AI assistant responds at any hour of the day."); }
    }
];

const SectionHeading = ({ eyebrow, title, text, light = false }) => {
    const t = useT();

    return (
        <Reveal className="max-w-2xl mx-auto text-center">
            <p className={`text-xs font-semibold tracking-[0.25em] uppercase ${light ? "text-sky-300" : "text-blue-600 dark:text-sky-400"}`}>{t(eyebrow)}</p>
            <h2 className={`mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight ${light ? "text-white" : "text-gray-900 dark:text-white"}`}>{t(title)}</h2>
            {text && <p className={`mt-4 leading-relaxed ${light ? "text-blue-100/75" : "text-gray-600 dark:text-gray-400"}`}>{t(text)}</p>}
        </Reveal>
    );
};

// A card whose border carries a slowly rotating band of light
const GlowBorderCard = ({ children, className = "" }) => (
    <div
        className={`motion-safe-anim rounded-3xl p-px h-full ${className}`}
        style={{
            background: "conic-gradient(from var(--border-angle), rgba(148,163,184,0.25) 0deg 240deg, #38bdf8 290deg, #34d399 330deg, rgba(148,163,184,0.25) 360deg)",
            animation: "border-spin 7s linear infinite"
        }}
    >
        <div className="h-full rounded-[calc(1.5rem-1px)] bg-white dark:bg-gray-900 p-5 sm:p-8">{children}</div>
    </div>
);

const ValueCard = ({ children }) => (
    <div className="group relative h-full overflow-hidden rounded-2xl p-7 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-900/5 transition duration-300">
        {children}
    </div>
);

// Learning pathway: the line fills as each stage scrolls into view
const Pathway = () => {
    const t = useT();
    const listRef = useRef(null);
    const [reached, setReached] = useState(() => (prefersReducedMotion() ? STEPS.length : 0));

    useEffect(() => {
        if (typeof IntersectionObserver === "undefined") return;
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) setReached((r) => Math.max(r, Number(entry.target.dataset.step) + 1));
            });
        }, { threshold: 0.6 });
        listRef.current.querySelectorAll("[data-step]").forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, []);

    return (
        <ol ref={listRef} className="relative mt-8 sm:mt-14 space-y-10 lg:space-y-4">
            {/* Track and fill */}
            <span aria-hidden className="absolute left-6 lg:left-1/2 top-2 bottom-2 w-0.5 -translate-x-1/2 rounded-full bg-gray-200 dark:bg-gray-800" />
            <span aria-hidden className="absolute left-6 lg:left-1/2 top-2 bottom-2 w-0.5 -translate-x-1/2 origin-top rounded-full bg-gradient-to-b from-sky-400 via-blue-500 to-emerald-400 transition-transform duration-1000 ease-out"
                style={{ transform: `scaleY(${reached / STEPS.length})` }} />

            {STEPS.map(({ Icon, title, text }, index) => {
                const done = index < reached;
                const right = index % 2 === 1;
                return (
                    <li key={title} data-step={index} className="relative grid lg:grid-cols-2 lg:gap-20 pl-16 lg:pl-0">
                        <span aria-hidden className={`absolute left-6 lg:left-1/2 top-1 -translate-x-1/2 flex h-12 w-12 items-center justify-center rounded-2xl transition-all duration-700 ${done ? "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-blue-600/30 scale-100" : "bg-white dark:bg-gray-900 text-gray-400 ring-1 ring-gray-200 dark:ring-gray-800 scale-90"}`}>
                            <Icon className="h-5 w-5" />
                        </span>
                        <Reveal from={right ? "right" : "left"} className={`rounded-2xl p-6 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 shadow-sm ${right ? "lg:col-start-2" : "lg:text-right"}`}>
                            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-blue-600 dark:text-sky-400">{t("Stage {{n}}", { n: index + 1 })}</p>
                            <h3 className="mt-1.5 text-lg font-bold text-gray-900 dark:text-white">{t(title)}</h3>
                            <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{t(text)}</p>
                        </Reveal>
                    </li>
                );
            })}
        </ol>
    );
};

// The word "opportunity" gets a brush-stroke underline drawn beneath it
const DrawnUnderline = ({ children }) => {
    const [ref, inView] = useInView(0.6);
    return (
        <span ref={ref} className="relative inline-block">
            <span className="relative z-10 bg-gradient-to-r from-blue-600 to-emerald-500 dark:from-sky-400 dark:to-emerald-400 bg-clip-text text-transparent">{children}</span>
            <svg aria-hidden viewBox="0 0 200 12" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full">
                <path d="M2 9 C 50 2, 120 2, 198 7" fill="none" stroke="url(#about-underline)" strokeWidth="4" strokeLinecap="round" pathLength="1"
                    className="motion-safe-anim" style={{ strokeDasharray: 1, strokeDashoffset: inView ? 0 : 1, animation: inView ? "underline-draw 1.2s 0.3s cubic-bezier(0.65,0,0.35,1) both" : "none" }} />
                <defs>
                    <linearGradient id="about-underline" x1="0" x2="1">
                        <stop offset="0" stopColor="#38bdf8" />
                        <stop offset="1" stopColor="#34d399" />
                    </linearGradient>
                </defs>
            </svg>
        </span>
    );
};

const About = () => {
    const t = useT();
    const numbers = useAcademyNumbers();

    return (
        <div>
            <PageHero
                eyebrow={t("About Samaale Academy")}
                title={t("Advancing Somalia's digital future through practical education")}
                subtitle={t("Samaale Academy is an online institution dedicated to the teaching of modern software development. Our programmes combine structured instruction with applied projects, preparing learners for meaningful careers in technology.")}
                visual={<ImageSlideshow slides={aboutSlides} label={t("Our community and mission")} thumbnails />}
            />

            {/* Who we are */}
            <section className="overflow-x-clip max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 grid gap-8 sm:gap-14 lg:grid-cols-[1.1fr_0.9fr] items-center">
                <div>
                    <Reveal>
                        <p className="text-xs font-semibold tracking-[0.25em] uppercase text-blue-600 dark:text-sky-400">{t("Who we are")}</p>
                        <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-gray-900 dark:text-white">{rich(t("We believe that talent is universal, and that <u>opportunity</u> should be as well."), { u: (x) => <DrawnUnderline>{x}</DrawnUnderline> })}</h2>
                    </Reveal>
                    <Reveal delay={120}>
                        <p className="mt-6 text-gray-600 dark:text-gray-400 leading-relaxed">{t("Samaale Academy was established to close the gap between ambition and access. Throughout Somalia and the wider diaspora, a growing generation of learners possesses the curiosity and determination to build technology, yet too often lacks a clear, affordable and well-structured path towards doing so.")}</p>
                        <p className="mt-4 text-gray-600 dark:text-gray-400 leading-relaxed">{t("Our courses address that need directly. Each programme is designed around the standards of professional software development and delivered in a format that respects the learner's time, circumstances and aspirations.")}</p>
                    </Reveal>
                    <ul className="mt-7 space-y-3">
                        {["A curriculum aligned with industry practice", "Instruction available at any hour, on any device", "Credentials that employers can verify independently"].map((point, i) => (
                            <Reveal as="li" key={point} from="left" delay={220 + i * 110} className="flex items-center gap-3 text-gray-800 dark:text-gray-200 font-medium">
                                <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>
                                {t(point)}
                            </Reveal>
                        ))}
                    </ul>
                </div>

                <Reveal from="scale" className="relative mx-auto w-full max-w-md">
                    <div aria-hidden className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-sky-400/25 via-blue-500/10 to-emerald-400/25 blur-2xl" />
                    <img src={aboutSlides[1].image} alt={t("A learner studying in a library")} loading="lazy"
                        style={{ objectPosition: aboutSlides[1].position }}
                        className="relative aspect-[4/5] w-full rounded-[2rem] object-cover shadow-2xl ring-1 ring-black/5" />
                    <div className="motion-safe-anim absolute -left-4 sm:-left-8 top-10 flex items-center gap-3 rounded-2xl bg-white/95 dark:bg-gray-900/95 px-4 py-3 shadow-xl ring-1 ring-black/5 backdrop-blur" style={{ animation: "float-y 5s ease-in-out infinite" }}>
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-sky-400"><GraduationCap className="h-5 w-5" /></span>
                        <span>
                            <span className="block text-sm font-bold text-gray-900 dark:text-white">{numbers.courses ? t("{{n}} courses to choose from", { n: numbers.courses }) : t("Live and self-paced courses")}</span>
                            <span className="block text-xs text-gray-500 dark:text-gray-400">{t("Sequenced from first principles")}</span>
                        </span>
                    </div>
                    <div className="motion-safe-anim absolute -right-3 sm:-right-6 bottom-12 flex items-center gap-3 rounded-2xl bg-white/95 dark:bg-gray-900/95 px-4 py-3 shadow-xl ring-1 ring-black/5 backdrop-blur" style={{ animation: "float-y 6s 1.2s ease-in-out infinite" }}>
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"><Award className="h-5 w-5" /></span>
                        <span>
                            <span className="block text-sm font-bold text-gray-900 dark:text-white">{t("Verified certificates")}</span>
                            <span className="block text-xs text-gray-500 dark:text-gray-400">{t("Awarded upon completion")}</span>
                        </span>
                    </div>
                </Reveal>
            </section>

            {/* Mission, vision, commitment */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-20">
                <SectionHeading eyebrow={t("Our purpose")} title={t("The principles that define us")} text={t("Three statements set out why Samaale Academy exists and the standard to which we hold ourselves.")} />
                <div className="mt-8 sm:mt-12 grid gap-6 md:grid-cols-3">
                    {PILLARS.map(({ Icon, title, text }, i) => (
                        <Reveal key={title} delay={i * 140} className="h-full">
                            <GlowBorderCard>
                                <span className="inline-flex p-3 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25"><Icon className="h-6 w-6" /></span>
                                <h3 className="mt-5 text-xl font-extrabold text-gray-900 dark:text-white">{t(title)}</h3>
                                <p className="mt-3 text-gray-600 dark:text-gray-400 leading-relaxed">{t(text)}</p>
                            </GlowBorderCard>
                        </Reveal>
                    ))}
                </div>
            </section>

            {/* At a glance */}
            <section className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-blue-800">
                <div aria-hidden className="motion-safe-anim absolute -top-24 left-[10%] h-72 w-72 rounded-full bg-sky-400/30 blur-3xl" style={{ animation: "aurora 16s ease-in-out infinite" }} />
                <div aria-hidden className="motion-safe-anim absolute -bottom-24 right-[8%] h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl" style={{ animation: "aurora 20s 2s ease-in-out infinite reverse" }} />
                <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
                    <Reveal as="p" className="text-center text-xs font-semibold tracking-[0.25em] uppercase text-sky-200">{t("Samaale Academy at a glance")}</Reveal>
                    <dl className="mt-6 sm:mt-10 grid grid-cols-2 lg:grid-cols-4 gap-y-6 sm:gap-y-10 gap-x-6 text-center">
                        {[
                            [numbers.courses, "", "Specialised courses"],
                            [numbers.live, "", "Live online courses"],
                            [numbers.stages, "", "Lessons and learning stages"],
                            [7, "", "Days of complimentary access"]
                        ].map(([value, suffix, label], i) => (
                            <Reveal key={label} delay={i * 120} className="flex flex-col-reverse">
                                <dt className="mt-2 text-sm text-blue-100/80">{t(label)}</dt>
                                <dd className="text-4xl sm:text-5xl font-extrabold text-white"><CountUp value={value} suffix={suffix} /></dd>
                            </Reveal>
                        ))}
                    </dl>
                </div>
            </section>

            {/* Core values (soft sparkles follow the mouse) */}
            <section className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
                <TrailFollower preset="starlight" intensity={1.8} above />
                <SectionHeading eyebrow={t("Core values")} title={t("What we stand for")} text={t("The values that guide our teaching, our decisions and our relationship with every learner.")} />
                <div className="mt-8 sm:mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {VALUES.map(({ Icon, title, text }, i) => (
                        <Reveal key={title} delay={(i % 3) * 120} className="h-full">
                            <ValueCard>
                                <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-sky-400 transition duration-500 group-hover:bg-blue-600 group-hover:text-white group-hover:rotate-[8deg] group-hover:scale-110">
                                    <Icon className="h-6 w-6" />
                                </span>
                                <h3 className="mt-5 text-lg font-bold text-gray-900 dark:text-white">{t(title)}</h3>
                                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{t(text)}</p>
                            </ValueCard>
                        </Reveal>
                    ))}
                </div>
            </section>

            {/* Learning pathway */}
            <section className="overflow-x-clip bg-gray-50 dark:bg-gray-950/40 border-y border-gray-200/70 dark:border-gray-800">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
                    <SectionHeading eyebrow={t("Our approach")} title={t("A structured pathway to professional competence")} text={t("Every learner follows the same deliberate progression, from enrolment through to certification.")} />
                    <Pathway />
                </div>
            </section>

            {/* Commitments */}
            <section className="overflow-x-clip max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
                <SectionHeading eyebrow={t("Our commitments")} title={t("What every learner can expect of us")} />
                <div className="mt-8 sm:mt-12 grid gap-6 md:grid-cols-2">
                    {COMMITMENTS.map(({ Icon, title, text, link }, i) => (
                        <Reveal key={title} from={i % 2 ? "right" : "left"} delay={Math.floor(i / 2) * 120}
                            className="group flex gap-5 rounded-2xl p-6 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 hover:border-blue-300 dark:hover:border-sky-700 transition-colors">
                            <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white shadow-lg shadow-sky-500/20 transition-transform duration-500 group-hover:-translate-y-1">
                                <Icon className="h-6 w-6" />
                            </span>
                            <div>
                                <h3 className="font-bold text-gray-900 dark:text-white">{t(title)}</h3>
                                <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{t(text)}</p>
                                {link && (
                                    <Link to={link.to} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-sky-400 hover:gap-2.5 transition-all">
                                        {t(link.label)} <ArrowRight className="h-4 w-4" />
                                    </Link>
                                )}
                            </div>
                        </Reveal>
                    ))}
                </div>
            </section>

            <TaglineBand
                reverse
                tagline={t("Educating the Nation")}
                title={t("Skills that advance the nation")}
                text={t("From the fundamentals of JavaScript to mobile and server-side development, our curriculum brings technology education of a world-class standard within reach of learners throughout Somalia.")}
                animation={<OrbitAnimation />}
            />

            {/* Invitation */}
            <section className="px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
                <Reveal from="scale" className="relative max-w-5xl mx-auto overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 px-6 py-9 sm:py-14 sm:px-14 text-center shadow-2xl shadow-blue-950/20">
                    <div aria-hidden className="motion-safe-anim absolute -top-20 -left-10 h-72 w-72 rounded-full bg-blue-500/30 blur-3xl" style={{ animation: "aurora 14s ease-in-out infinite" }} />
                    <div aria-hidden className="motion-safe-anim absolute -bottom-24 -right-10 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" style={{ animation: "aurora 18s 1s ease-in-out infinite reverse" }} />
                    <div className="relative">
                        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">{t("Begin your studies with Samaale Academy")}</h2>
                        <p className="mt-4 max-w-2xl mx-auto text-blue-100/80 leading-relaxed">{t("Register today and receive seven days of complimentary access to the course of your choice. No payment is required to begin.")}</p>
                        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                            <Link to="/sign-up" className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white text-blue-700 font-semibold shadow-xl hover:-translate-y-0.5 transition">{t("Begin your free trial")} <ArrowRight className="h-5 w-5" />
                            </Link>
                            <Link to="/courses" className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white/10 border border-white/25 text-white font-semibold hover:bg-white/20 transition">{t("View the curriculum")}</Link>
                        </div>
                        <p className="mt-6 text-sm text-blue-200/70">{t("Questions regarding admission?")} <Link to="/contact" className="font-semibold text-white underline-offset-4 hover:underline">{t("Contact our team")}</Link>.
                                                </p>
                    </div>
                </Reveal>
            </section>
        </div>
    );
};

export default About;
