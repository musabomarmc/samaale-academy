import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import CoursePlayer from "./CoursePlayer.jsx";
import LessonNotes from "./LessonNotes.jsx";
import { StudentMaterials } from "../../online/LessonMaterials.jsx";
import { courseThemes } from "./themes.js";
import { iconFor } from "../../components/techIcons.js";
import { THEME_FOR_COLOR } from "../offlineKit.jsx";
import { tr, verbatim, useT } from "../../i18n/online.js";
import { clock, lessonSeconds } from "../../utils/duration.js";

// A course created in Offline → Courses, in the same lesson player as the built-in courses
// (plans, free trial, purchase, progress, certificate and uploaded videos all work the same way)
const playerCourse = (c) => ({
    id: c.id,
    name: verbatim(c.title),
    icon: iconFor(c.title),
    theme: courseThemes[THEME_FOR_COLOR[c.color]] || courseThemes.react,
    basePath: `/learn/${c.id}`,
    presentation: false,
    // the course's real instructor (an active teacher), or the academy itself
    instructor: { name: verbatim(c.instructorProfile?.name || c.instructor) || "Samaale Academy", image: c.instructorProfile?.avatar || null },
    title: verbatim(c.title),
    get eyebrow() { return tr("Samaale Academy / Learning path"); },
    description: verbatim(c.summary || c.description),
    get level() { return tr(c.level); },
    sections: c.sections.filter((s) => s.lessons.length).map((s) => ({
        id: s.id,
        label: verbatim(s.title),
        title: verbatim(s.title),
        lessons: s.lessons.map((l) => ({
            id: l.id,
            slug: l.id,
            title: verbatim(l.title),
            // the time the teacher typed, as a clock: 37:42, 1:20:43
            duration: lessonSeconds(l) ? verbatim(clock(lessonSeconds(l))) : "",
            // a video link: YouTube / Vimeo / Drive in their player, a direct MP4 / WebM in ours (an approved upload wins)
            link: l.video || null,
            files: l.resources?.length || 0,
            // the lesson's uploaded files: its documents get an "Open document" button above the notes
            resources: l.resources || [],
            // the lesson's notes, then its files and programs to install
            component: () => (
                <>
                    <LessonNotes text={l.notes} />
                    {l.resources?.length > 0 && (
                        <section className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
                            <h3 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">{tr("Lesson files")}</h3>
                            <StudentMaterials resources={l.resources} />
                        </section>
                    )}
                </>
            )
        }))
    }))
});

const CustomCoursePlayer = () => {
    const t = useT();
    const { slug } = useParams();
    const [state, setState] = useState({ slug: null });

    useEffect(() => {
        let cancelled = false;
        fetch(`/api/offline/courses/${encodeURIComponent(slug)}`, { credentials: "include" })
            .then((r) => r.json()).catch(() => ({}))
            .then((res) => !cancelled && setState({ slug, course: res.success ? playerCourse(res.data) : null, draft: res.data?.status !== "published" }));
        return () => { cancelled = true; };
    }, [slug]);

    if (state.slug !== slug) return <div className="flex min-h-dvh items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>;
    if (!state.course || !state.course.sections.length) {
        return (
            <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
                <p className="text-xl font-bold text-slate-900 dark:text-white">{state.course ? t("This course has no lessons yet") : t("Course not found")}</p>
                <Link to="/courses" className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:underline dark:text-sky-400"><ArrowLeft className="h-4 w-4" /> {t("All courses")}</Link>
            </div>
        );
    }
    return (
        <>
            {state.draft && <p className="bg-amber-400 px-4 py-2 text-center text-sm font-semibold text-slate-950">{t("Preview: this course is not published yet. Only teachers and admins can see it.")}</p>}
            <CoursePlayer key={slug} course={state.course} />
        </>
    );
};

export default CustomCoursePlayer;
