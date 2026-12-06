import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, Video } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { courses } from "../offline/courses.js";
import { COURSE_COLORS } from "./courseColors.js";
import CourseLogo from "./CourseLogo.jsx";
import { languageHeaders, useT, verbatim } from "../i18n/online.js";
import { formatPrice } from "../utils/format.js";

// Why a course is suggested (GET /api/recommendations works it out from progress, interests, the free trial and how courses follow each other)
const REASONS = {
    continue: (t) => t("Pick up where you left off"),
    after: (t, name) => t("Your next step after {{name}}", { name }),
    interest: (t) => t("You chose this as your starting course"),
    trial: (t) => t("Included in your free trial"),
    foundation: (t, name) => t("A good foundation before {{name}}", { name }),
    similar: (t, name) => t("Similar to {{name}}, which you are taking", { name }),
    start: (t) => t("A great first course for beginners"),
    popular: (t) => t("Popular with learners"),
    online: (t) => t("Live classes with a teacher"),
    matches: (t, name) => t("Live classes on {{name}}, which you are learning", { name }),
    fullstack: (t) => t("Put your courses together into a full-stack career"),
    "foundation-online": (t, name) => t("Live classes to build your {{name}} skills", { name })
};

// "Recommended for you": the next courses worth taking, with the reason for each. Renders nothing when there are none.
// exclude: the self-paced course the learner is in now (never suggested on its own page)
const Recommendations = ({ limit = 4, title, className = "", exclude }) => {
    const t = useT();
    const { user } = useApi();
    const [items, setItems] = useState(null);
    const userId = user?._id;

    useEffect(() => {
        if (!userId) return;
        let cancelled = false;
        fetch(`/api/recommendations?limit=${limit + 2}`, { credentials: "include", headers: languageHeaders() })
            .then((r) => r.json())
            .then((res) => { if (!cancelled) setItems(res.success ? res.data : []); })
            .catch(() => { if (!cancelled) setItems([]); });
        return () => { cancelled = true; };
    }, [userId, limit]);

    // Created courses join the catalog a moment after the page opens: only show what can be linked to
    const shown = (items || []).filter((item) => !(exclude && item.kind !== "online" && item.id === exclude)).map((item) => {
        if (item.kind === "online") return { ...item, link: `/online/courses/${item.slug}` };
        const course = courses.find((c) => c.id === item.id && !c.comingSoon);
        return course ? { ...item, course, link: course.courseLink } : null;
    }).filter(Boolean).slice(0, limit);

    if (!shown.length) return null;

    return (
        <section aria-label={title || t("Recommended for you")} className={className}>
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white">
                <Sparkles className="h-5 w-5 text-amber-500" /> {title || t("Recommended for you")}
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2">
                {shown.map((item) => {
                    const color = COURSE_COLORS[item.course?.color] || COURSE_COLORS.blue;
                    const reason = (REASONS[item.reason.code] || REASONS.popular)(t, item.reason.name && t(item.reason.name));
                    return (
                        <li key={`${item.kind}-${item.id}`}>
                            <Link to={item.link} className="group flex h-full items-center gap-4 rounded-2xl border border-gray-200/80 bg-white p-4 transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-blue-800">
                                {item.course?.custom && item.course.courseImage ? (
                                    // a created course's cover photo fills the square
                                    <span className="flex h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800">
                                        <img src={item.course.courseImage} alt="" loading="lazy" className="h-full w-full object-cover" />
                                    </span>
                                ) : item.course ? (
                                    <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${color.panel}`}>
                                        <CourseLogo course={item.course} className="h-9 w-9" />
                                    </span>
                                ) : (
                                    <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
                                        {item.coverImage ? <img src={item.coverImage} alt="" className="h-full w-full object-cover" /> : <Video className="h-6 w-6" />}
                                    </span>
                                )}
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-semibold text-gray-900 dark:text-white">
                                        {item.kind === "online" ? verbatim(item.title) : t(item.course.courseName)}
                                    </span>
                                    <span className="mt-0.5 block text-sm text-gray-500 dark:text-gray-400">{reason}</span>
                                    {item.kind === "online" && (
                                        <span className="mt-1 inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                            {t("Online")} · {t("{{price}} a month", { price: formatPrice(item.price) })}
                                        </span>
                                    )}
                                </span>
                                <ArrowRight className="h-4 w-4 shrink-0 text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};

export default Recommendations;
