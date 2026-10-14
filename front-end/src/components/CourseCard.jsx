import { Link } from "react-router-dom";
import { ArrowRight, Award, BookOpen, CheckCircle2, Clock, ShoppingBag, Signal } from "lucide-react";
import { formatMinutes } from "../pages/Courses/courses.js";
import { COURSE_COLORS } from "./courseColors.js";
import CourseLogo from "./CourseLogo.jsx";
import { useT } from "../i18n/online.js";
import { useSubscription } from "../context/subscription.context.jsx";
import { useState } from "react";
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

    return (
        <article className="group h-full flex flex-col bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden">
            <div className={`relative h-40 bg-gradient-to-br ${color.panel} flex items-center justify-center`}>
                {course.courseImage ? (
                    <img src={course.courseImage} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                ) : (
                    <CourseLogo course={course} className={`h-20 w-20 drop-shadow-sm transition-transform duration-500 group-hover:scale-110 ${course.comingSoon ? "grayscale opacity-60" : ""}`} />
                )}
                {course.comingSoon && (
                    <span className="absolute top-3 right-3 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/90 dark:bg-gray-900/80 text-gray-600 dark:text-gray-300">{t("Coming soon")}</span>
                )}
                {canBuy && !buying && (
                    <span className="absolute top-3 right-3 inline-flex items-baseline gap-0.5 rounded-2xl bg-white/95 dark:bg-gray-950/85 px-3 py-1.5 shadow-lg shadow-black/10 ring-1 ring-black/5">
                        <span className="text-xs font-bold text-blue-600 dark:text-sky-400">$</span>
                        <span className="text-xl font-black leading-none bg-gradient-to-br from-blue-600 to-violet-600 dark:from-sky-300 dark:to-violet-300 bg-clip-text text-transparent">{formatPrice(price).slice(1)}</span>
                    </span>
                )}
                {owned && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500 text-white shadow-sm">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {t("Owned")}</span>
                )}
                {Icon && (
                    <span className={`absolute bottom-3 left-3 p-2 rounded-xl bg-white/90 dark:bg-gray-900/80 shadow-sm ${color.text}`}>
                        <Icon className="h-4 w-4" />
                    </span>
                )}
            </div>

            <div className="flex flex-col flex-1 p-5">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-2">
                    <Signal className="h-3.5 w-3.5" /> {t(course.level)}
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t(course.courseName)}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1.5 leading-relaxed flex-1">{t(course.courseDescription)}</p>

                {!course.comingSoon && (
                    <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 mt-4">
                        <span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> {t("{{n}} lessons", { n: course.lessons })}</span>
                        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {formatMinutes(course.minutes)}</span>
                    </div>
                )}

                {progress && (
                    <div className="mt-4">
                        <div className="flex justify-between text-xs mb-1">
                            <span className="text-gray-500 dark:text-gray-400">{t("{{done}}/{{total}} lessons", { done: progress.completed, total: course.lessons })}</span>
                            <span className={`font-semibold ${color.text}`}>{progress.percent}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                            <div className={`h-full rounded-full ${color.bar}`} style={{ width: `${progress.percent}%` }} />
                        </div>
                    </div>
                )}

                <div className="mt-5">
                    {course.comingSoon ? (
                        <span className="block w-full text-center py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-sm font-semibold cursor-not-allowed">{t("Coming soon")}</span>
                    ) : price === 0 ? (
                        <div className="mt-2">
                            <button type="button" disabled={claiming} onClick={async () => { setClaiming(true); setClaimError(""); const res = await claimFreeCourse(course.id); setClaiming(false); if (!res.success) setClaimError(res.message); }} className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950/40">
                                {claiming ? t("Adding...") : t("Get this course free")}
                            </button>
                            {claimError && <p role="alert" className="mt-1 text-xs text-red-600">{claimError}</p>}
                        </div>
                    ) : (
                        <Link
                            to={course.courseLink}
                            className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition ${color.button}`}
                        >
                            {finished ? t("Review course") : started ? t("Continue learning") : t("Start course")}
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                    )}
                    {canBuy && (buying ? (
                        <Link to="/my-plan" className="mt-2 flex items-center justify-center gap-1.5 text-xs text-amber-700 dark:text-amber-400 hover:underline">
                            <Clock className="h-3.5 w-3.5" /> {t("Payment being checked")}</Link>
                    ) : (
                        <Link to={`/checkout/course/${course.id}`} className="mt-2 flex items-center justify-center gap-2 w-full py-2 rounded-xl border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-sky-300 text-sm font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40 transition">
                            <ShoppingBag className="h-4 w-4" /> {t("Buy this course for {{price}}", { price: formatPrice(price) })}</Link>
                    ))}
                    {finished && (
                        <Link to={`/certificates/${course.id}`} className="mt-2 flex items-center justify-center gap-2 w-full py-2 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-sm font-semibold hover:bg-amber-50 dark:hover:bg-amber-950/40 transition">
                            <Award className="h-4 w-4" /> {t("Get certificate")}</Link>
                    )}
                </div>
            </div>
        </article>
    );
};

export default CourseCard;
