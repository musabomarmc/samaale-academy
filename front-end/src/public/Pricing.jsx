import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Check, X, Sparkles, Crown, Loader2, Smartphone, Send, ShieldCheck, Infinity as InfinityIcon, Film, Copy, WifiOff, RefreshCw, ShoppingBag, CalendarClock, Video, Clock, CheckCircle2, Megaphone } from "lucide-react";
import PageHero from "../components/PageHero.jsx";
import { useApi } from "../context/api.context.jsx";
import { useSubscription, timeLeft } from "../context/subscription.context.jsx";
import TaglineBand from "./components/TaglineBand.jsx";
import GrowthAnimation from "./components/animations/GrowthAnimation.jsx";
import Reveal from "../components/motion/Reveal.jsx";
import { useT, rich } from "../i18n/online.js";
import { availableCourses } from "../offline/courses.js";
import CourseLogo from "../components/CourseLogo.jsx";
import StartTrial from "../components/StartTrial.jsx";
import PriceTag from "../components/PriceTag.jsx";

const SectionHeading = ({ eyebrow, title }) => {
    const t = useT();

    return (
        <Reveal className="text-center">
            <p className="text-xs font-semibold tracking-[0.25em] uppercase text-blue-600 dark:text-sky-400">{t(eyebrow)}</p>
            <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">{t(title)}</h2>
        </Reveal>
    );
};

// Copies a payment number, so it can be pasted into the mobile-money menu
const CopyNumber = ({ number }) => {
    const t = useT();
    const [copied, setCopied] = useState(false);
    return (
        <button type="button" aria-label={t("Copy {{number}}", { number })}
            onClick={() => navigator.clipboard?.writeText(number).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-gray-500 hover:bg-gray-100 hover:text-gray-800 dark:hover:bg-gray-800 dark:hover:text-gray-200 transition">
            {copied ? <><Check className="h-3.5 w-3.5 text-emerald-500" /> {t("Copied")}</> : <><Copy className="h-3.5 w-3.5" /> {t("Copy number")}</>}
        </button>
    );
};

const FAQ = [
    ["How do I pay?", "Choose a plan, send the amount by EVC Plus, EVC Plus Merchant, Zaad, Sahal or eDahab to the number shown below and at checkout, then paste your confirmation SMS at checkout (or enter the number you paid from, the amount and the time). An admin confirms it and your plan starts."],
    ["What happens when my plan ends?", "Your progress is kept. Lessons lock until you choose a new plan — you can renew any time, even before it ends, and the new plan starts when the current one finishes."],
    ["What does the free trial include?", "7 days, 1 course of your choice and up to 5 videos per day. The counter resets every day at midnight (Mogadishu time). One trial per account."],
    ["When does the free trial start?", "Only when you press Start free trial and choose your course. Signing up, browsing or opening a lesson never starts it, so your 7 days begin exactly when you decide."],
    ["Will I see ads?", "Only on the free trial: an ad appears before each video and you can close it after counting from 5 to 1. Every paid plan, and any course you buy on its own, has no ads."],
    ["Do I get a certificate?", "Yes — every paid plan includes a certificate of completion when you finish all lessons of a course. Each certificate has a code anyone can verify."],
    ["Can I buy just one course?", "Yes. Buy any course on its own with a single payment: every lesson, no daily limit and its certificate, with nothing to renew."],
    ["Can I have a plan, a bought course and an online course at the same time?", "Yes. The three are separate: a plan opens every self-paced course while it lasts, a bought course stays open to you, and each online course (live classes with a teacher) has its own fee. Paying for one never blocks the others."]
];

// One self-paced course bought with a single payment
const CourseOffer = ({ course, price, cta }) => {
    const t = useT();
    return (
        <div className="relative h-full flex flex-col overflow-hidden rounded-3xl p-6 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-500/10 transition duration-300">
            <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br from-blue-500/15 to-violet-500/15 blur-2xl" />
            <div className="relative flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gray-50 dark:bg-gray-800 ring-1 ring-gray-200/70 dark:ring-gray-700"><CourseLogo course={course} className="h-8 w-8" fill /></span>
                <div className="min-w-0">
                    <h3 className="font-bold text-gray-900 dark:text-white">{t(course.courseName)}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("{{n}} lessons", { n: course.lessons })}</p>
                </div>
            </div>
            <div className="relative mt-5 rounded-2xl bg-gradient-to-br from-blue-50 via-indigo-50 to-violet-50 dark:from-blue-950/40 dark:via-indigo-950/30 dark:to-violet-950/30 px-4 py-4 ring-1 ring-blue-100 dark:ring-blue-900/50">
                <PriceTag amount={price} size="xl" caption={t("one-time payment")} />
            </div>
            <ul className="relative mt-4 space-y-1.5 text-sm text-gray-600 dark:text-gray-400 flex-1">
                {["Every lesson, no daily limit", "Certificate when you finish", "One payment, nothing to renew"].map((f) => (
                    <li key={f} className="flex gap-2"><Check className="h-4 w-4 mt-0.5 text-blue-600 dark:text-blue-400 flex-shrink-0" /> {t(f)}</li>
                ))}
            </ul>
            <div className="relative mt-5">{cta}</div>
        </div>
    );
};

const PlanCard = ({ plan, cta }) => {
    const t = useT();
    const unlimited = plan.dailyVideoLimit === null;
    const featured = plan.popular || plan.bestValue;

    return (
        <div className={`relative h-full flex flex-col rounded-3xl p-7 bg-white dark:bg-gray-900 border hover:-translate-y-1 transition duration-300 ${featured ? "border-blue-500 ring-1 ring-blue-500/40 shadow-xl shadow-blue-500/10 hover:shadow-2xl" : "border-gray-200/80 dark:border-gray-800 hover:shadow-xl"}`}>
            {plan.popular && (
                <span className="absolute -top-3 left-7 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-semibold">
                    <Sparkles className="h-3.5 w-3.5" /> {t("Most popular")}</span>
            )}
            {plan.bestValue && (
                <span className="absolute -top-3 left-7 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500 text-gray-900 text-xs font-semibold">
                    <Crown className="h-3.5 w-3.5" /> {t("Best value")}</span>
            )}

            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t(plan.name)}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 min-h-[2.5rem]">{t(plan.tagline)}</p>

            <PriceTag amount={plan.price} size="xl" caption={`/ ${t(plan.durationLabel)}`} className="mt-5" />

            <div className="mt-5 grid grid-cols-2 gap-2 text-xs">
                <span className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300">
                    <InfinityIcon className="h-4 w-4 text-blue-500 flex-shrink-0" />
                    {plan.courseLimit === null ? t("All courses") : t("{{courseLimit}} course", { courseLimit: plan.courseLimit })}
                </span>
                <span className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300">
                    <Film className="h-4 w-4 text-blue-500 flex-shrink-0" />
                    {unlimited ? t("Unlimited videos") : t("{{dailyVideoLimit}} videos / day", { dailyVideoLimit: plan.dailyVideoLimit })}
                </span>
            </div>

            <ul className="mt-6 space-y-2.5 flex-1">
                {plan.features.map((feature) => {
                    const missing = /^No /.test(feature);
                    return (
                        <li key={feature} className={`flex gap-2.5 text-sm ${missing ? "text-gray-400 dark:text-gray-500" : "text-gray-700 dark:text-gray-300"}`}>
                            {missing
                                ? <X className="h-5 w-5 flex-shrink-0" />
                                : <Check className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />}
                            {t(feature)}
                        </li>
                    );
                })}
                {/* Free learners see an ad before each video; every paid plan removes them */}
                {plan.price === 0 ? (
                    <li className="flex gap-2.5 text-sm text-amber-700 dark:text-amber-400">
                        <Megaphone className="h-5 w-5 flex-shrink-0" /> {t("Ads before videos (you can close them after 5 seconds)")}
                    </li>
                ) : (
                    <li className="flex gap-2.5 text-sm text-gray-700 dark:text-gray-300">
                        <Check className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0" /> {t("No ads")}
                    </li>
                )}
            </ul>

            <div className="mt-7">{cta}</div>
        </div>
    );
};

const buttonClass = (featured) =>
    `w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition ${
        featured ? "bg-blue-600 hover:bg-blue-700 text-white" : "bg-gray-900 hover:bg-gray-800 text-white dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900"
    }`;
const disabledClass = "w-full py-3 rounded-xl text-center text-sm font-semibold bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400";

const Pricing = () => {
    const t = useT();
    const { user } = useApi();
    const { plans, plansFailed, reloadPlans, summary, paymentMethods, accountName, cardPayments, coursePrices } = useSubscription();
    const navigate = useNavigate();
    const { hash } = useLocation();
    const staff = ["teacher", "admin"].includes(user?.role);
    const current = summary?.current;

    // After the learner starts the trial (on the course they chose), open that course
    const trialStarted = (course) => navigate(availableCourses.find((c) => c.id === course)?.courseLink || "/courses");

    // /pricing#courses (from checkout and the lesson gate) lands on the single courses once they are drawn
    const pricedCourses = availableCourses.filter((c) => coursePrices[c.id] !== undefined);
    useEffect(() => {
        if (hash === "#courses" && pricedCourses.length) document.getElementById("courses")?.scrollIntoView({ behavior: "smooth" });
    }, [hash, pricedCourses.length]);

    const courseCta = (course) => {
        const cls = buttonClass(false);
        if (staff) return <p className={disabledClass}>{user.role === "admin" ? t("Included with your admin account") : t("Included with your teacher account")}</p>;
        if (summary?.ownedCourses?.includes(course.id)) {
            return <Link to={course.courseLink} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="h-4 w-4" /> {t("You own this course")}</Link>;
        }
        if (summary?.purchases?.some((p) => p.course === course.id && p.status === "pending")) {
            return <Link to="/my-plan" className={`${disabledClass} flex items-center justify-center gap-2`}><Clock className="h-4 w-4" /> {t("Payment being checked")}</Link>;
        }
        return <Link to={user ? `/checkout/course/${course.id}` : "/sign-up"} className={cls}><ShoppingBag className="h-4 w-4" /> {t("Buy this course")}</Link>;
    };

    const ctaFor = (plan) => {
        const featured = plan.popular || plan.bestValue;
        if (staff) return <p className={disabledClass}>{user.role === "admin" ? t("Included with your admin account") : t("Included with your teacher account")}</p>;
        if (current?.plan === plan.id) return <p className={disabledClass}>{t("Current plan · {{time}} left", { time: timeLeft(current.expiresAt) })}</p>;

        if (plan.price === 0) {
            if (!user) return <Link to="/sign-up" className={buttonClass(featured)}>{t("Start free trial")}</Link>;
            if (summary && !summary.trialAvailable) return <p className={disabledClass}>{t("Free trial already used")}</p>;
            if (current) return <p className={disabledClass}>{t("You already have a plan")}</p>;
            if (!summary) return <p className={disabledClass}><Loader2 className="inline h-4 w-4 animate-spin" /></p>;
            return (
                <StartTrial onStarted={trialStarted} className={buttonClass(featured)}>
                    <Sparkles className="h-4 w-4" /> {t("Start free trial")}</StartTrial>
            );
        }

        const renewing = current && current.plan !== "trial";
        return (
            <Link to={`/checkout/${plan.id}`} className={buttonClass(featured)}>
                {renewing ? t("Extend with this plan") : t("Choose {{name}}", { name: t(plan.name) })}
            </Link>
        );
    };

    return (
        <div>
            <PageHero eyebrow={t("Pricing")} title={t("Simple plans for every learner")} subtitle={t("Start with a free week, then pick a plan from $0.50 a day. Pay easily with EVC Plus, Zaad or Sahal.")} />

            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
                {current && !staff && (
                    <div className="mb-6 sm:mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
                        <p className="text-sm text-blue-900 dark:text-blue-200">{rich(t("You're on the <b>{{plan}}</b> — {{time}} left. Plans you buy now start when it ends.", { plan: t(current.planName), time: timeLeft(current.expiresAt) }), { b: (x) => <strong>{x}</strong> })}</p>
                        <Link to="/my-plan" className="text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline whitespace-nowrap">{t("Manage my plan →")}</Link>
                    </div>
                )}

                {plans.length === 0 ? (
                    plansFailed ? (
                        <div className="text-center py-10 sm:py-16 rounded-3xl border-2 border-dashed border-gray-200 dark:border-gray-800">
                            <WifiOff className="h-10 w-10 mx-auto text-gray-300 dark:text-gray-700" />
                            <h2 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">{t("We couldn't load the plans")}</h2>
                            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t("Please check your connection and try again.")}</p>
                            <button type="button" onClick={reloadPlans} className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition">
                                <RefreshCw className="h-4 w-4" /> {t("Try again")}</button>
                        </div>
                    ) : (
                        <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
                    )
                ) : (
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 items-stretch">
                        {plans.map((plan, i) => (
                            <Reveal key={plan.id} delay={(i % 3) * 110} className="h-full">
                                <PlanCard plan={plan} cta={ctaFor(plan)} />
                            </Reveal>
                        ))}
                    </div>
                )}

                {pricedCourses.length > 0 && (
                    <div id="courses" className="mt-10 sm:mt-20 scroll-mt-24">
                        <SectionHeading eyebrow={t("Single courses")} title={t("Or buy a single course")} />
                        <p className="mt-3 text-center text-sm text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">{t("Only need one subject? Buy that course on its own: no daily limit, its certificate, and no plan to renew.")}</p>
                        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            {pricedCourses.map((course, i) => (
                                <Reveal key={course.id} delay={(i % 4) * 90} className="h-full">
                                    <CourseOffer course={course} price={coursePrices[course.id]} cta={courseCta(course)} />
                                </Reveal>
                            ))}
                        </div>
                    </div>
                )}

                <div className="mt-10 sm:mt-20">
                    <SectionHeading eyebrow={t("Mix and match")} title={t("Choose one option, or all three at once")} />
                    <div className="mt-8 grid gap-5 md:grid-cols-3">
                        {[
                            [CalendarClock, "Daily, weekly or monthly plan", "Every self-paced course while your plan lasts.", "/pricing", "See the plans"],
                            [ShoppingBag, "Single courses", "Buy only the courses you want, with one payment each.", "#courses", "See the courses"],
                            [Video, "Online courses", "Live classes with a teacher. Each course has its own fee.", "/online/courses", "See online courses"]
                        ].map(([Icon, title, text, to, label], i) => (
                            <Reveal key={title} delay={i * 110} className="rounded-2xl p-6 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800">
                                <span className="inline-flex p-3 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-blue-600/30"><Icon className="h-5 w-5" /></span>
                                <h3 className="mt-4 font-bold text-gray-900 dark:text-white">{t(title)}</h3>
                                <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{t(text)}</p>
                                {to.startsWith("#")
                                    ? <a href={to} className="mt-3 inline-block text-sm font-semibold text-blue-700 dark:text-sky-400 hover:underline">{t(label)} →</a>
                                    : to !== "/pricing" && <Link to={to} className="mt-3 inline-block text-sm font-semibold text-blue-700 dark:text-sky-400 hover:underline">{t(label)} →</Link>}
                            </Reveal>
                        ))}
                    </div>
                    <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">{t("They work side by side: a plan, courses you bought and online courses can all be active at the same time, and paying for one never blocks the others.")}</p>
                </div>

                <div className="mt-10 sm:mt-20">
                    <SectionHeading eyebrow={t("Payment")} title={t("How payment works")} />
                    <ol className="mt-8 grid gap-5 md:grid-cols-3">
                        {[
                            [Smartphone, "Choose a plan or a course", "Pick the plan that fits how much time you have, or the one course you need."],
                            [Send, "Send the payment", t("Pay with {{methods}} and paste the confirmation SMS you receive.", { methods: paymentMethods.length ? paymentMethods.map((m) => m.name).join(", ") : t("mobile money") })],
                            [ShieldCheck, "We confirm it", "An admin checks your payment, then your plan starts or your course opens. You'll get an email."]
                        ].map(([Icon, title, text], i) => (
                            <Reveal as="li" key={title} delay={i * 130} className="relative rounded-2xl p-6 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 hover:-translate-y-1 hover:shadow-xl transition duration-300">
                                <span aria-hidden className="absolute top-5 right-6 text-4xl sm:text-5xl font-black text-gray-100 dark:text-gray-800 select-none">{i + 1}</span>
                                <span className="relative inline-flex p-3 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-blue-600/30"><Icon className="h-5 w-5" /></span>
                                <h3 className="relative mt-4 font-bold text-gray-900 dark:text-white"><span className="sr-only">{t("Step {{n}}:", { n: i + 1 })} </span>{t(title)}</h3>
                                <p className="relative mt-1.5 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{t(text)}</p>
                            </Reveal>
                        ))}
                    </ol>

                    {paymentMethods.length > 0 && (
                        <div className="mt-6 sm:mt-10">
                            <h3 className="text-lg font-bold text-center text-gray-900 dark:text-white">{t("Where to send your payment")}</h3>
                            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {paymentMethods.map((m) => (
                                    <li key={m.id} className="rounded-2xl p-5 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 text-center">
                                        <p className="font-bold text-gray-900 dark:text-white">{t(m.name)}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{m.provider}</p>
                                        <p className="mt-3 font-mono text-lg font-extrabold tracking-wide text-blue-700 dark:text-sky-400">{m.number}</p>
                                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{t("Account name:")} {m.accountName || accountName || "Samaale Academy"}</p>
                                        <CopyNumber number={m.number} />
                                    </li>
                                ))}
                                {cardPayments && (
                                    <li className="rounded-2xl p-5 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 text-center">
                                        <p className="font-bold text-gray-900 dark:text-white">{t("Mastercard / Visa")}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{t("Through WaafiPay")}</p>
                                        <p className="mt-3 text-sm font-semibold text-blue-700 dark:text-sky-400">{t("Pay online at checkout")}</p>
                                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{t("No waiting: your plan or course opens as soon as the payment is approved.")}</p>
                                    </li>
                                )}
                            </ul>
                        </div>
                    )}
                </div>

                <div className="mt-10 sm:mt-20 max-w-3xl mx-auto">
                    <SectionHeading eyebrow={t("FAQ")} title={t("Frequently asked questions")} />
                    <div className="mt-8 divide-y divide-gray-200 dark:divide-gray-800 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800">
                        {FAQ.map(([question, answer]) => (
                            <details key={question} className="group p-5 open:bg-slate-50/70 dark:open:bg-gray-800/30 first:rounded-t-2xl last:rounded-b-2xl transition-colors">
                                <summary className="flex justify-between items-center cursor-pointer list-none font-semibold text-gray-900 dark:text-white">
                                    {t(question)}
                                    <span aria-hidden className="ml-4 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 transition group-open:rotate-45 group-open:bg-blue-600 group-open:text-white text-lg leading-none">+</span>
                                </summary>
                                <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{t(answer)}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            <TaglineBand
                tagline={t("Planting Knowledge, Growing Futures")}
                title={t("Small steps, every day")}
                text={t("Start with a free week, keep going for as little as $0.50 a day, and watch your skills grow lesson by lesson.")}
                animation={<GrowthAnimation />}
                cta={{ to: "/courses", label: t("Explore the courses") }}
            />
        </div>
    );
};

export default Pricing;
