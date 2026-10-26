import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, BookOpen, Eye, Film, Layers, Loader2, Pencil, PlusCircle, ShieldCheck, Upload } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import CourseLogo from "../components/CourseLogo.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { Badge } from "../online/onlineKit.jsx";
import { PageHeading, primaryButton, secondaryButton } from "../online/teachingKit.jsx";
import { courses as catalog, formatMinutes } from "./courses.js";
import { iconFor } from "../components/techIcons.js";
import { COLORS, STATUS, money } from "./offlineKit.jsx";
import { useT } from "../i18n/online.js";

const smallLink = "inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800";

const VideoLine = ({ videos, pending, lessons }) => {
    const t = useT();
    return (
        <span className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <Film className="h-3.5 w-3.5" /> {t("{{n}} uploaded videos", { n: videos })}{lessons ? ` · ${lessons === 1 ? t("1 lesson") : t("{{n}} lessons", { n: lessons })}` : ""}
            {pending > 0 && <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">{t("+{{n}} waiting", { n: pending })}</span>}
        </span>
    );
};

// A course card: picture strip, name, status and the actions (edit, upload videos, preview)
const Card = ({ cover, icon, color, title, badges, meta, actions }) => (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm transition hover:shadow-lg dark:border-gray-800 dark:bg-gray-900">
        <div className={`relative flex h-32 items-center justify-center bg-gradient-to-br ${COLORS[color] || COLORS.blue}`}>
            {cover ? <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <span className="rounded-2xl bg-white/90 p-3 shadow-sm dark:bg-gray-900/80"><CourseLogo course={{ icon, courseImage: null }} className="h-9 w-9" /></span>}
            <span className="absolute left-3 top-3 flex flex-wrap gap-1.5">{badges}</span>
        </div>
        <div className="flex flex-1 flex-col p-4">
            <h3 className="font-bold text-gray-900 dark:text-white">{title}</h3>
            <div className="mt-1 space-y-1">{meta}</div>
            <div className="mt-auto flex flex-wrap gap-2 pt-4">{actions}</div>
        </div>
    </li>
);

// Offline → Self-paced courses: the built-in courses and the ones created here, with a button to create a new one
const OfflineCourses = () => {
    const t = useT();
    const { user, OfflineRequest } = useApi();
    const [result, setResult] = useState(null);
    const admin = user?.role === "admin";

    useEffect(() => {
        let cancelled = false;
        OfflineRequest("/manage/courses", { method: "GET" }).then((res) => !cancelled && setResult(res));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!result) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    const created = result.data || [];
    const builtIn = result.builtIn || [];
    const waiting = created.filter((c) => c.status === "pending");

    return (
        <Page>
            <PageHeading eyebrow={t("Self-paced courses")} title={t("Self-paced courses")}
                text={admin ? t("The courses learners take at their own pace. Create new ones, add their lessons and upload the videos.") : t("Create a course, add its lessons and upload the videos. An admin publishes it after approving it.")}>
                <Link to="/offline/courses/new" className={primaryButton}><PlusCircle className="h-4 w-4" /> {t("Create a new course")}</Link>
                <Link to="/offline/videos" className={secondaryButton}><Upload className="h-4 w-4" /> {t("Upload a video")}</Link>
                <Link to="/offline/dashboard" className={secondaryButton}><BarChart3 className="h-4 w-4" /> {t("Report")}</Link>
            </PageHeading>

            {admin && waiting.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    <ShieldCheck className="h-5 w-5 flex-shrink-0" />
                    <span className="flex-1">{waiting.length === 1 ? t("1 course is waiting for your approval.") : t("{{n}} courses are waiting for your approval.", { n: waiting.length })}</span>
                    {waiting.map((c) => <Link key={c._id} to={`/offline/courses/${c._id}`} className="font-semibold underline">{c.title}</Link>)}
                </div>
            )}

            <section>
                <h2 className="mb-3 text-lg font-bold text-gray-900 dark:text-white">{t("Created courses")}</h2>
                {created.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
                        <EmptyState Icon={BookOpen} title={t("No courses created yet")} text={t("Create the first one: give it a title, add sections and lessons, then upload the videos.")}
                            action={<Link to="/offline/courses/new" className={primaryButton}><PlusCircle className="h-4 w-4" /> {t("Create a new course")}</Link>} />
                    </div>
                ) : (
                    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {created.map((c) => (
                            <Card key={c._id} cover={c.coverImageUrl} icon={iconFor(c.title)} color={c.color} title={c.title}
                                badges={<Badge tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Badge>}
                                meta={<>
                                    <VideoLine videos={c.videos} pending={c.pendingVideos} lessons={c.lessons} />
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{[c.createdBy?.fullName, c.minutes ? formatMinutes(c.minutes) : null, money(c.price)].filter(Boolean).join(" · ")}</p>
                                </>}
                                actions={<>
                                    <Link to={`/offline/courses/${c._id}`} className={smallLink}><Pencil className="h-3.5 w-3.5" /> {t("Edit")}</Link>
                                    <Link to={`/offline/videos?course=${c.slug}`} className={smallLink}><Upload className="h-3.5 w-3.5" /> {t("Upload videos")}</Link>
                                    <Link to={`/learn/${c.slug}`} className={smallLink}><Eye className="h-3.5 w-3.5" /> {t("Preview")}</Link>
                                </>} />
                        ))}
                    </ul>
                )}
            </section>

            <section>
                <h2 className="mb-3 text-lg font-bold text-gray-900 dark:text-white">{t("Built-in courses")}</h2>
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {builtIn.map((b) => {
                        const entry = catalog.find((c) => c.id === b.id) || {};
                        return (
                            <Card key={b.id} icon={entry.icon} color={entry.color} title={b.title}
                                badges={<Badge tone="bg-white/90 text-sky-700 dark:bg-gray-900/80 dark:text-sky-300">{t("Built-in")}</Badge>}
                                meta={<VideoLine videos={b.videos} pending={b.pendingVideos} lessons={b.lessons} />}
                                actions={<>
                                    {admin && (
                                        <Link to={`/offline/courses/built-in/${b.id}`} className={smallLink}>
                                            <Layers className="h-3.5 w-3.5" /> {t("Edit lessons")}
                                        </Link>
                                    )}
                                    <Link to={`/offline/videos?course=${b.id}`} className={smallLink}><Upload className="h-3.5 w-3.5" /> {t("Upload videos")}</Link>
                                    {entry.courseLink && <Link to={entry.courseLink} className={smallLink}><Eye className="h-3.5 w-3.5" /> {t("Open")}</Link>}
                                </>} />
                        );
                    })}
                </ul>
            </section>
        </Page>
    );
};

export default OfflineCourses;
