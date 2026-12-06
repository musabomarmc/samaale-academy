import { CheckCircle2, ChevronDown, Circle, Clock, FileText, Paperclip, Play, Route } from "lucide-react";
import { useT } from "../../i18n/online.js";

const CourseSidebar = (
    {
        sections, activeLessonId, expandedSectionId,
        onToggleSection, onSelectLesson, progress, hasVideo, completedLessons = new Set(), durationOf }
) => {
    const t = useT();
    // a lesson's length: its video's real length when known (CoursePlayer), else the time the teacher typed
    const lengthOf = (lesson) => durationOf?.(lesson) || (lesson.duration ? t(lesson.duration) : "");
    // lessons are numbered through the whole course (as "Lesson 4 of 30" above the lesson)
    const numberOf = new Map(sections.flatMap((s) => s.lessons).map((lesson, i) => [lesson.id, i + 1]));

    return (
        <aside className="w-full h-full min-h-0 flex flex-col bg-white dark:bg-slate-900 overflow-hidden">
            {/* Intro / progress — fixed */}
            <div className="shrink-0 px-5 py-5 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-50 mb-4">
                    <Route size={17} className="text-(--solid) dark:text-(--ink-dark)" />{t("Your path")}</div>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
                    <span>{t("Learning progress")}</span>
                    <strong className="text-slate-900 dark:text-slate-50 font-semibold">
                        {progress}%
                    </strong>
                </div>

                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <span
                        className="block h-full bg-(--solid) dark:bg-(--ink-dark) rounded-full transition-all duration-500"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>

            {/* Outline — scrollable */}
            <nav
                aria-label={t("Course outline")}
                className="flex-1 min-h-0 overflow-y-auto scrollbar-none px-3 py-3 space-y-2"
            >
                {sections.map((section, index) => {
                    const isExpanded = expandedSectionId === section.id;

                    return (
                        <div
                            key={section.id}
                            className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                        >
                            <button
                                onClick={() => onToggleSection(section.id)}
                                aria-expanded={isExpanded}
                                className="w-full flex items-center gap-3 px-3 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
                            >
                                <span className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold">
                                    {String(index + 1).padStart(2, "0")}
                                </span>

                                <span className="flex-1 min-w-0">
                                    <small className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
                                        {section.label}
                                    </small>
                                    <span className="block text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                                        {section.title}
                                    </span>
                                </span>

                                <ChevronDown
                                    size={16}
                                    className={`shrink-0 text-slate-400 dark:text-slate-500 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                                />
                            </button>

                            {isExpanded && (
                                <div className="border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                                    {section.lessons.map((lesson) => {
                                        const isActive = lesson.id === activeLessonId;
                                        const withVideo = hasVideo(lesson);

                                        return (
                                            <button
                                                key={lesson.id}
                                                onClick={() => onSelectLesson(lesson)}
                                                className={`w-full flex items-center gap-3 px-3 py-3 text-left transition ${isActive
                                                    ? "bg-(--tint) dark:bg-(--tint-dark)"
                                                    : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                                                    }`}
                                            >
                                                <span
                                                    aria-label={t("Lesson {{n}}", { n: numberOf.get(lesson.id) })}
                                                    className={`shrink-0 inline-flex items-center justify-center min-w-7 h-7 px-1 rounded-full text-xs font-bold tabular-nums ${isActive
                                                        ? "bg-(--solid) text-white"
                                                        : withVideo
                                                            ? "bg-(--solid)/15 dark:bg-(--solid)/20 text-(--ink) dark:text-(--ink-dark)"
                                                            : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                                                        }`}
                                                >
                                                    {numberOf.get(lesson.id)}
                                                </span>

                                                <span className="flex-1 min-w-0">
                                                    <strong
                                                        className={`block text-sm truncate ${isActive
                                                            ? "text-(--ink) dark:text-(--ink-dark) font-semibold"
                                                            : "text-slate-800 dark:text-slate-100 font-medium"
                                                            }`}
                                                    >
                                                        {t(lesson.title)}
                                                    </strong>
                                                    <small className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                                                        {lengthOf(lesson) && <span className="inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums text-slate-600 dark:text-slate-300"><Clock size={11} />{lengthOf(lesson)}</span>}
                                                        {lengthOf(lesson) && <span aria-hidden>·</span>}
                                                        <span className="inline-flex min-w-0 items-center gap-1">{withVideo ? <Play size={10} className="shrink-0" /> : <FileText size={10} className="shrink-0" />}<span className="truncate">{withVideo ? t("Video + notes") : t("Guided notes")}</span></span>
                                                        {lesson.files > 0 && <span className="inline-flex shrink-0 items-center gap-0.5" title={t("Lesson files")}><Paperclip size={11} />{lesson.files}</span>}
                                                    </small>
                                                </span>

                                                <span className="shrink-0">
                                                    {completedLessons.has(lesson.id) ? (
                                                        <CheckCircle2 size={16} aria-label={t("Completed")} className="text-emerald-500" />
                                                    ) : (
                                                        <Circle size={isActive ? 13 : 11} className={isActive ? "text-(--solid) dark:text-(--ink-dark)" : "text-slate-300 dark:text-slate-600"} />
                                                    )}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}
            </nav>
        </aside>
    );
};

export default CourseSidebar;
