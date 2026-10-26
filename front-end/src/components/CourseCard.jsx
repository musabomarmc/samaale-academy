import { Link } from "react-router-dom";
import { ArrowRight, Award, BookOpen, CheckCircle2, Clock, ShoppingBag, Signal } from "lucide-react";
import { useState } from "react";
import { formatMinutes } from "../pages/offline/courses.js";
import { COURSE_COLORS } from "./courseColors.js";
import CourseLogo from "./CourseLogo.jsx";
import { useT } from "../i18n/online.js";
import { useSubscription } from "../context/subscription.context.jsx";
import { formatPrice } from "../utils/format.js";

// progress: optional { percent, completed } from the learner's saved progress
const CourseCard = ({ course, progress }) => {
    const t = useT();
    const color = COURSE_COLORS[course.color] || COURSE_COLORS.blue;
    const Icon = course.icon;
    const started = progress && progress.completed > 0;
    const finished = progress && progress.percent === 100;

    // Single-course purchase: an "Owned" badge, or a way to buy it (not for staff or unlimited plans)
    const { coursePrices, summary, claimFreeCourse } = useSubscription();
    const [claiming, setClaiming] = useState(false);
    const [claimError, setClaimError] = useState("");
    const owned = !summary?.staff && summary?.ownedCourses?.includes(course.id);
    const price = coursePrices[course.id];
    const canBuy = !course.comingSoon && !owned && price !== undefined && !summary?.staff && !summary?.unlimited;
    const buying = canBuy && summary?.purchases?.some((p) => p.course === course.id && p.status === "pending");
    const isFree = canBuy && price === 0;

    const claim = async () => {
        setClaiming(true);
        setClaimError("");
        const res = await claimFreeCourse(course.id);
        setClaiming(false);
        if (!res.success) setClaimError(res.message);
    };

    return (
        <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm transition-all duration-300 dark:border-gray-800 dark:bg-gray-900 motion-safe:hover:-translate-y-1 hover:shadow-xl hover:shadow-gray-900/10 dark:hover:shadow-black/40">
            {/* Media — fixed 16:10 ratio so every card has the same image height at any width */}
            <div className={`relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br ${color.panel}`}>
                {course.courseImage ? (
                    <>
                        <img
                            src={course.courseImage}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent" />
                    </>
                ) : (
                    <div className="absolute inset-0 grid place-items-center">
                        <div className="absolute h-40 w-40 rounded-full bg-white/30 blur-2xl dark:bg-white/10" />
                        <CourseLogo
                            course={course}
                            className={`relative h-20 w-20 drop-shadow-md transition-transform duration-500 group-hover:scale-110 sm:h-24 sm:w-24 ${course.comingSoon ? "grayscale opacity-60" : ""}`}
                        />
                    </div>
                )}

                {/* Status badges — top-left: ownership, top-right: availability */}
                {owned && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {t("Owned")}
                    </span>
                )}
                {course.comingSoon && (
                    <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-gray-600 backdrop-blur dark:bg-gray-900/80 dark:text-gray-300">
                        {t("Coming soon")}
                    </span>
                )}

                {/* Subject icon sits on the media edge */}
                {Icon && (
                    <span className={`absolute bottom-3 left-3 grid h-9 w-9 place-items-center rounded-xl bg-white/95 shadow-md backdrop-blur dark:bg-gray-900/90 ${color.text}`}>
                        <Icon className="h-[18px] w-[18px]" />
                    </span>
                )}
            </div>

            {/* Body */}
            <div className="flex flex-1 flex-col p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        <Signal className="h-3.5 w-3.5" /> {t(course.level)}
                    </span>
                    {!course.comingSoon && (
                        <>
                            <span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> {t("{{n}} lessons", { n: course.lessons })}</span>
                            <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {formatMinutes(course.minutes)}</span>
                        </>
                    )}
                </div>

                <h3 className="mt-3 line-clamp-2 text-lg font-bold leading-snug text-gray-900 dark:text-white">{t(course.courseName)}</h3>
                <p className="mt-1.5 line-clamp-3 flex-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{t(course.courseDescription)}</p>

                {progress && (
                    <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                            <span className="text-gray-500 dark:text-gray-400">{t("{{done}}/{{total}} lessons", { done: progress.completed, total: course.lessons })}</span>
                            <span className={`font-bold ${color.text}`}>{progress.percent}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                            <div className={`h-full rounded-full transition-[width] duration-700 ${color.bar}`} style={{ width: `${progress.percent}%` }} />
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="mt-5 space-y-2.5">
                    {course.comingSoon ? (
                        <span className="block w-full cursor-not-allowed rounded-xl bg-gray-100 py-2.5 text-center text-sm font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                            {t("Coming soon")}
                        </span>
                    ) : isFree ? (
                        <>
                            <button
                                type="button"
                                disabled={claiming}
                                onClick={claim}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-50"
                            >
                                {claiming ? t("Adding...") : t("Get this course free")}
                            </button>
                            {claimError && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{claimError}</p>}
                        </>
                    ) : (
                        <Link
                            to={course.courseLink}
                            className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white shadow-sm transition active:scale-[0.99] ${color.button}`}
                        >
                            {finished ? t("Review course") : started ? t("Continue learning") : t("Start course")}
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                    )}

                    {/* Price + buy, together in one row */}
                    {canBuy && !isFree && (buying ? (
                        <Link
                            to="/my-plan"
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-50 py-2 text-xs font-medium text-amber-700 transition hover:bg-amber-100 dark:bg-amber-950/30 dark:text-amber-400 dark:hover:bg-amber-950/50"
                        >
                            <Clock className="h-3.5 w-3.5" /> {t("Payment being checked")}
                        </Link>
                    ) : (
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/70 py-1.5 pl-3.5 pr-1.5 dark:border-gray-800 dark:bg-gray-800/40">
                            <span className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">{formatPrice(price)}</span>
                            <Link
                                to={`/checkout/course/${course.id}`}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-blue-700 shadow-sm ring-1 ring-blue-200 transition hover:bg-blue-50 dark:bg-gray-900 dark:text-sky-300 dark:ring-blue-900 dark:hover:bg-blue-950/40"
                            >
                                <ShoppingBag className="h-4 w-4" /> {t("Buy now")}
                            </Link>
                        </div>
                    ))}

                    {finished && (
                        <Link
                            to={`/certificates/${course.id}`}
                            className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 py-2 text-sm font-semibold text-amber-700 transition hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-950/40"
                        >
                            <Award className="h-4 w-4" /> {t("Get certificate")}
                        </Link>
                    )}
                </div>
            </div>
        </article>
    );
};

export default CourseCard;