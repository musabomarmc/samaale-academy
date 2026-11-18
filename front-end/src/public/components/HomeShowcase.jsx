import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Bell, Bot, Code2, PlayCircle, Smartphone, Sparkles, Video, Wifi } from "lucide-react";
import Reveal from "../../components/motion/Reveal.jsx";
import { useT } from "../../i18n/online.js";
// Photos from Pexels (free to use, pexels.com/license)
import storyLearn from "../../assets/home/story-learn.jpg";
import storyBuild from "../../assets/home/story-build.png";
import storyCareer from "../../assets/home/story-career.png";
import phoneStudent from "../../assets/home/phone-student.png";
import classTeacher from "../../assets/home/gallery/class-teacher.jpg";
import studentSmile from "../../assets/home/gallery/student-smile.jpg";
import classroom from "../../assets/home/gallery/classroom.jpg";
import laptopFriends from "../../assets/home/gallery/laptop-friends.jpg";
import mentor from "../../assets/home/gallery/mentor.jpg";
import studyTablet from "../../assets/home/gallery/study-tablet.jpg";

// ---------- 1. Learn · Build · Get hired: large photos alternating with text ----------

const STORIES = [
    { photo: storyLearn, position: "center 40%", word: "Learn", alt: "A developer writing code on two screens", text: "Clear video lessons, written notes and live classes take you from your first line of code to complete applications.", cta: "Browse the courses", to: "/courses" },
    { photo: storyBuild, position: "center 35%", word: "Build", alt: "A team of students planning a project together", text: "Every course ends in real projects. You plan, build and present work with classmates, as developers do in their jobs.", cta: "See how it works", to: "/about" },
    { photo: storyCareer, position: "center 30%", word: "Get hired", alt: "A smiling young professional working at her laptop", text: "Finish with a verifiable certificate and a portfolio you can show employers and clients, in Somalia and abroad.", cta: "Check a certificate", to: "/verify" }
];

export const StoryBlocks = () => {
    const t = useT();
    return (
        <section className="relative overflow-x-clip bg-gradient-to-b from-slate-50 via-white to-slate-50 py-14 sm:py-24 px-4 sm:px-6 lg:px-8 dark:from-gray-950 dark:via-gray-900/40 dark:to-gray-950">
            <div className="mx-auto max-w-6xl">
                <Reveal className="mx-auto mb-10 sm:mb-16 max-w-2xl text-center">
                    <span className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-600 dark:text-sky-400">{t("Your journey")}</span>
                    <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl dark:text-white">{t("From your first lesson to your first job")}</h2>
                </Reveal>
                <ol className="space-y-20 lg:space-y-28">
                    {STORIES.map((s, i) => {
                        const flip = i % 2 === 1;
                        return (
                            <li key={s.word} className={`grid items-center gap-6 sm:gap-10 lg:grid-cols-12 ${flip ? "" : ""}`}>
                                <Reveal from={flip ? "right" : "left"} className={`relative lg:col-span-7 ${flip ? "lg:order-2" : ""}`}>
                                    {/* an offset frame behind the photo */}
                                    <span aria-hidden className={`absolute -bottom-4 h-full w-full rounded-[2rem] border-2 border-blue-200 dark:border-blue-900/60 ${flip ? "-left-4" : "-right-4"}`} />
                                    <div className="group relative overflow-hidden rounded-[2rem] shadow-2xl shadow-slate-900/15">
                                        <img src={s.photo} alt={t(s.alt)} loading="lazy" decoding="async" style={{ objectPosition: s.position }}
                                            className="aspect-[16/10] w-full object-cover transition duration-[1.4s] ease-out group-hover:scale-[1.06]" />
                                        <span aria-hidden className="absolute inset-0 bg-gradient-to-tr from-blue-950/35 via-transparent to-transparent" />
                                        <span className="absolute bottom-5 left-5 rounded-full bg-white/90 px-3 py-1 text-xs font-bold tracking-widest text-blue-800 backdrop-blur dark:bg-gray-900/85 dark:text-sky-300">0{i + 1}</span>
                                    </div>
                                </Reveal>
                                <Reveal from={flip ? "left" : "right"} delay={120} className={`lg:col-span-5 ${flip ? "lg:order-1 lg:pr-6" : "lg:pl-6"}`}>
                                    <span className="flex items-center gap-3 text-sm font-bold tracking-[0.3em] text-blue-600 dark:text-sky-400"><span aria-hidden className="h-px w-10 bg-current" />0{i + 1} / 0{STORIES.length}</span>
                                    <h3 className="mt-4 text-4xl font-light uppercase tracking-[0.12em] text-gray-900 sm:text-5xl dark:text-white">{t(s.word)}</h3>
                                    <span aria-hidden className="mt-4 block h-1 w-16 rounded-full bg-gradient-to-r from-sky-400 to-blue-600" />
                                    <p className="mt-5 max-w-md leading-relaxed text-gray-600 dark:text-gray-400">{t(s.text)}</p>
                                    <Link to={s.to} className="group/link mt-7 inline-flex items-center gap-2 rounded-full border border-gray-300 px-5 py-2 text-xs font-bold uppercase tracking-[0.18em] text-gray-800 transition hover:border-blue-600 hover:bg-blue-600 hover:text-white dark:border-gray-700 dark:text-gray-200">
                                        {t(s.cta)} <ArrowRight className="h-3.5 w-3.5 transition group-hover/link:translate-x-1" />
                                    </Link>
                                </Reveal>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </section>
    );
};

// ---------- 2. Your classroom in your pocket: a circle photo with floating messages ----------

const Bubble = ({ Icon, tone, title, text, className, delay }) => (
    <div className={`motion-safe-anim absolute flex max-w-[15rem] items-start gap-2.5 rounded-2xl bg-white/95 p-3 shadow-xl shadow-blue-950/10 backdrop-blur dark:bg-gray-900/95 ${className}`} style={{ animation: `float-y 6s ${delay}s ease-in-out infinite` }}>
        <span className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="h-4 w-4" /></span>
        <span className="min-w-0">
            <span className="block text-sm font-bold text-gray-900 dark:text-white">{title}</span>
            <span className="block text-xs leading-snug text-gray-500 dark:text-gray-400">{text}</span>
        </span>
    </div>
);

export const PocketClassroom = () => {
    const t = useT();
    return (
        <section className="relative overflow-x-clip py-14 sm:py-24 px-4 sm:px-6 lg:px-8">
            <div className="mx-auto grid max-w-6xl items-center gap-10 sm:gap-16 lg:grid-cols-2">
                <Reveal from="scale" className="relative mx-auto aspect-square w-full max-w-[30rem]">
                    {/* the big blue ring behind the circle */}
                    <span aria-hidden className="motion-safe-anim absolute inset-0 rounded-full border-[2.2rem] border-blue-600/90 border-r-transparent border-b-sky-400/80 dark:border-blue-500/70 dark:border-r-transparent" style={{ animation: "orbit-spin 40s linear infinite" }} />
                    <span aria-hidden className="absolute inset-10 rounded-full bg-sky-100 dark:bg-sky-950/40" />
                    <div className="absolute inset-14 overflow-hidden rounded-full shadow-2xl shadow-blue-950/25 ring-8 ring-white dark:ring-gray-950">
                        <img src={phoneStudent} alt={t("A smiling student studying on her phone")} loading="lazy" decoding="async" className="h-full w-full object-cover object-[center_25%]" />
                    </div>
                    <Bubble Icon={Bot} tone="bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60" title={t("Samaale AI")} text={t("A for loop repeats code. Here is an example…")} className="-left-4 top-8 sm:-left-10" delay={0} />
                    <Bubble Icon={Video} tone="bg-red-100 text-red-600 dark:bg-red-950/60" title={t("Live class in 10 minutes")} text={t("JavaScript · 24 students")} className="-right-2 top-1/2 sm:-right-10" delay={1.2} />
                    <Bubble Icon={Bell} tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60" title={t("New lesson")} text={t("Arrays and loops is ready to watch")} className="bottom-4 left-2 sm:-left-4" delay={2.1} />
                </Reveal>
                <Reveal from="right">
                    <span className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-600 dark:text-sky-400">{t("Study anywhere")}</span>
                    <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl dark:text-white">{t("Your classroom, in your pocket")}</h2>
                    <p className="mt-4 leading-relaxed text-gray-600 dark:text-gray-400">{t("Samaale Academy works on any phone, tablet or computer. Watch lessons, join live classes, ask Samaale AI and get notifications, wherever you are.")}</p>
                    <ul className="mt-8 grid gap-4 sm:grid-cols-2">
                        {[
                            [PlayCircle, "Video lessons", "Pause, replay and continue on any device."],
                            [Wifi, "Made for slow internet", "Videos load only when you press play."],
                            [Bell, "Notifications", "New lessons, live classes and payments."],
                            [Code2, "Practise as you learn", "Every lesson has code to write."]
                        ].map(([Icon, title, text], i) => (
                            <Reveal as="li" key={title} delay={i * 100} className="flex gap-3">
                                <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"><Icon className="h-5 w-5" /></span>
                                <span><span className="block font-bold text-gray-900 dark:text-white">{t(title)}</span><span className="block text-sm text-gray-600 dark:text-gray-400">{t(text)}</span></span>
                            </Reveal>
                        ))}
                    </ul>
                    <Link to="/sign-up" className="mt-9 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3.5 font-semibold text-white shadow-xl shadow-blue-600/25 transition hover:-translate-y-0.5">
                        <Smartphone className="h-5 w-5" /> {t("Start learning free")}
                    </Link>
                </Reveal>
            </div>
        </section>
    );
};

// ---------- 3. Life at Samaale Academy: a photo gallery ----------

const GALLERY = [
    { photo: studentSmile, caption: "Proud of her progress", span: "row-span-2", position: "center 25%" },
    { photo: classTeacher, caption: "Research with our teachers", span: "col-span-2" },
    { photo: laptopFriends, caption: "Learning side by side", span: "" },
    { photo: studyTablet, caption: "Study groups", span: "" },
    { photo: mentor, caption: "One-to-one help", span: "" },
    { photo: classroom, caption: "Project days", span: "col-span-2 md:col-span-1" }
];

export const LifeGallery = () => {
    const t = useT();
    return (
        <section className="py-14 sm:py-24 px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <Reveal className="mb-6 sm:mb-10 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <span className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-600 dark:text-sky-400">{t("Our community")}</span>
                        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl dark:text-white">{t("Life at Samaale Academy")}</h2>
                    </div>
                    <Link to="/about" className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:gap-2.5 transition-all dark:text-sky-400">{t("More about us")} <ArrowUpRight className="h-4 w-4" /></Link>
                </Reveal>
                <div className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] md:grid-cols-4 md:gap-4">
                    {GALLERY.map((g, i) => (
                        <Reveal key={g.caption} delay={i * 90} from="scale" className={`group relative overflow-hidden rounded-3xl ${g.span}`}>
                            <img src={g.photo} alt={t(g.caption)} loading="lazy" decoding="async" style={{ objectPosition: g.position || "center" }}
                                className="h-full w-full object-cover transition duration-[1.2s] ease-out group-hover:scale-110" />
                            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/0 to-transparent opacity-80 transition group-hover:opacity-100" />
                            <span className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2 text-sm font-semibold text-white">
                                <span className="translate-y-1 transition duration-500 group-hover:translate-y-0">{t(g.caption)}</span>
                                <Sparkles className="h-4 w-4 opacity-0 transition duration-500 group-hover:opacity-100" />
                            </span>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
};
