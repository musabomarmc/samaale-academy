import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap, Loader2, Lock, PlayCircle, Search, Trophy } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, CATEGORY_TONES, ScheduleLine, teacherNames } from "./onlineKit.jsx";
import { PageHeading, Ring, primaryButton } from "./teachingKit.jsx";
import { useT } from "../i18n/online.js";

// Online → My classroom (students): the online courses they are enrolled in, with lesson progress
const Classroom = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [list, setList] = useState(null);
    const live = useLiveRound();

    useEffect(() => {
        let cancelled = false;
        OnlineRequest("/classroom", { method: "GET" }).then((res) => !cancelled && setList((old) => res.data || old || []));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [live]);

    return (
        <Page>
            <PageHeading title={t("My classroom")} text={t("Your online courses: watch the lessons, take the quizzes and hand in assignments.")} />
            {!list ? (
                <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : !list.length ? (
                <div className="rounded-3xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={GraduationCap} title={t("You are not enrolled in an online course yet")} text={t("Once an application is approved, the course appears here.")}
                        action={<Link to="/online/courses" className={primaryButton}><Search className="h-4 w-4" /> {t("Browse available courses")}</Link>} />
                </div>
            ) : (
                <ul className="grid gap-6 md:grid-cols-2">
                    {list.map((e, index) => {
                        const done = e.lessons > 0 && e.completed === e.lessons;
                        return (
                            <li key={e._id} className="animate-fade-in" style={{ animationDelay: `${index * 60}ms` }}>
                                <Link to={e.locked ? `/online/pay/${e._id}` : `/online/classroom/${e.course._id}`} className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-900/10 dark:border-gray-800 dark:bg-gray-900">
                                    <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 text-white">
                                        <div aria-hidden className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-500/30 blur-3xl transition duration-700 group-hover:scale-125" />
                                        <div className="relative flex items-start gap-4">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap gap-1.5">
                                                    <Badge tone={CATEGORY_TONES[e.course.category] || CATEGORY_TONES.Other}>{t(e.course.category)}</Badge>
                                                    {e.status === "completed" && <Badge tone="bg-emerald-400/20 text-emerald-200"><Trophy className="mr-1 h-3 w-3" /> {t("Completed")}</Badge>}
                                                </div>
                                                <h2 className="mt-3 text-xl font-extrabold leading-snug">{e.course.title}</h2>
                                                {e.course.teachers?.length > 0 && <p className="mt-1 text-sm text-blue-100/70">{t("with {{names}}", { names: teacherNames(e.course.teachers) })}</p>}
                                            </div>
                                            <Ring value={e.progress} size={64} tone={done ? "text-emerald-400" : "text-blue-400"}><span className="text-white">{e.progress}%</span></Ring>
                                        </div>
                                    </div>
                                    <div className="flex flex-1 flex-col gap-4 p-6">
                                        <ScheduleLine schedule={e.course.schedule} />
                                        <div className="flex items-center justify-between gap-3 text-sm">
                                            <span className="text-gray-600 dark:text-gray-400">{e.lessons === 1 ? t("{{done}} of 1 lesson completed", { done: e.completed }) : t("{{done}} of {{total}} lessons completed", { done: e.completed, total: e.lessons })}</span>
                                            <span className="flex -space-x-2">{e.course.teachers?.slice(0, 3).map((teacher) => <Avatar key={teacher._id} user={teacher} size="sm" className="ring-2 ring-white dark:ring-gray-900" />)}</span>
                                        </div>
                                        <div className={`mt-auto flex items-center justify-between gap-3 rounded-2xl p-3 ${e.locked ? "bg-amber-50 dark:bg-amber-950/30" : "bg-gray-50 dark:bg-gray-800/60"}`}>
                                            {e.locked ? (
                                                <span className="flex min-w-0 items-center gap-2 text-sm text-amber-900 dark:text-amber-200">
                                                    <Lock className="h-5 w-5 flex-shrink-0" />
                                                    <span className="truncate">{e.fee?.status === "pending" ? t("Payment being checked: the classroom opens once it is confirmed") : (e.fee?.period?.number > 1 ? t("Pay this month's fee (${{amount}}) to open the classroom", { amount: e.fee?.amount }) : t("Pay the course fee (${{amount}}) to open the classroom", { amount: e.fee?.amount }))}</span>
                                                </span>
                                            ) : (
                                                <span className="flex min-w-0 items-center gap-2 text-sm">
                                                    <PlayCircle className="h-5 w-5 flex-shrink-0 text-blue-600 dark:text-blue-400" />
                                                    <span className="truncate text-gray-700 dark:text-gray-200">{e.lessons === 0 ? t("Lessons will appear here soon") : e.next ? <>{t("Next:")} <strong>{e.next}</strong></> : t("All lessons completed")}</span>
                                                </span>
                                            )}
                                            <ArrowRight className="h-5 w-5 flex-shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-blue-600" />
                                        </div>
                                    </div>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Page>
    );
};

export default Classroom;
