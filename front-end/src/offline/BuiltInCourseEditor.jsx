import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowDown, ArrowUp, Layers, Loader2, Plus, Save, Trash2
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { Page, Panel } from "../components/DashboardKit.jsx";
import { inputClass } from "../online/onlineKit.jsx";
import { Notice, PageHeading, secondaryButton } from "../online/teachingKit.jsx";
import { useT } from "../i18n/online.js";

// Admin-only editor for the sections and lessons of a built-in course (React.js, Node.js, etc.).
// Content (JSX lesson components) stays in the front-end source; this saves metadata so the
// video-upload page and any future tooling can reference stable lesson IDs.

const primaryButton = "inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-50";
const smallButton = "inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800";
const iconButton = "rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-30 dark:hover:bg-gray-800 dark:hover:text-gray-200";

let uid = 0;
const key = () => `k${++uid}`;
const blankLesson = () => ({ key: key(), title: "", durationMinutes: "", notes: "" });
const blankSection = () => ({ key: key(), title: "", lessons: [blankLesson()] });

const move = (list, index, by) => {
    const next = [...list];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    return next;
};

// Convert a saved section (from DB, no React keys) to form shape
const fromDb = (sections) =>
    sections.map((s) => ({
        key: key(),
        id: s.id,
        title: s.title,
        lessons: s.lessons.map((l) => ({
            key: key(),
            id: l.id,
            title: l.title,
            durationMinutes: l.durationMinutes ?? "",
            notes: l.notes || ""
        }))
    }));

// Strip React keys before sending to the server
const toPayload = (sections) => ({
    sections: sections.map((s) => ({
        id: s.id,
        title: s.title,
        lessons: s.lessons.map((l) => ({
            id: l.id,
            title: l.title,
            durationMinutes: l.durationMinutes === "" ? null : Number(l.durationMinutes),
            notes: l.notes
        }))
    }))
});

const BuiltInCourseEditor = () => {
    const t = useT();
    const { courseId } = useParams();
    const navigate = useNavigate();
    const { OfflineRequest } = useApi();

    const [title, setTitle] = useState("");
    const [sections, setSections] = useState(null);   // null = loading
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        let cancelled = false;
        OfflineRequest(`/manage/built-in/${courseId}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (!res.success) {
                navigate("/offline/courses");
                return;
            }
            setTitle(res.data.title);
            setSections(res.data.sections.length ? fromDb(res.data.sections) : [blankSection()]);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId]);

    if (sections === null)
        return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    const setSection = (si, patch) =>
        setSections((prev) => prev.map((s, i) => (i === si ? { ...s, ...patch } : s)));
    const setLesson = (si, li, patch) =>
        setSection(si, { lessons: sections[si].lessons.map((l, i) => (i === li ? { ...l, ...patch } : l)) });

    const save = async () => {
        setBusy(true);
        const res = await OfflineRequest(`/manage/built-in/${courseId}`, {
            method: "PUT",
            body: toPayload(sections)
        });
        setBusy(false);
        if (res.success) {
            setSections((current) => current.map((section, si) => ({
                ...section,
                id: res.data.sections[si].id,
                lessons: section.lessons.map((lesson, li) => ({
                    ...lesson,
                    id: res.data.sections[si].lessons[li].id
                }))
            })));
        }
        setMessage({ ok: res.success, text: res.message });
    };

    const lessonTotal = sections.reduce((n, s) => n + s.lessons.length, 0);

    return (
        <Page>
            <PageHeading
                eyebrow={t("Self-paced courses")}
                title={title ? `${title} — ${t("Edit lessons")}` : t("Edit lessons")}
                text={t("Define the sections and lessons for this built-in course. Use the lesson IDs when uploading videos.")}
            >
                <button type="button" onClick={() => navigate("/offline/courses")} className={secondaryButton}>
                    {t("Back to courses")}
                </button>
            </PageHeading>

            <Notice message={message} />

            <Panel
                title={t("Sections and lessons")}
                action={<span className="text-xs text-gray-500 dark:text-gray-400">{t("{{n}} lessons", { n: lessonTotal })}</span>}
            >
                <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
                    {t("Notes: write paragraphs; start a line with ## for a heading or - for a list; put code between lines of ```.")}
                </p>
                <div className="space-y-5">
                    {sections.map((section, si) => (
                        <div key={section.key} className="rounded-2xl border border-gray-200 dark:border-gray-800">
                            {/* Section header */}
                            <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/70 px-4 py-3 dark:border-gray-800 dark:bg-gray-800/40">
                                <Layers className="h-4 w-4 flex-shrink-0 text-violet-500" />
                                <span className="flex-shrink-0 text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-300">
                                    {t("Section {{n}}", { n: si + 1 })}
                                </span>
                                <input
                                    value={section.title}
                                    onChange={(e) => setSection(si, { title: e.target.value })}
                                    maxLength={120}
                                    placeholder={t("Section title, e.g. Getting started")}
                                    aria-label={t("Section {{n}} title", { n: si + 1 })}
                                    className={`${inputClass} py-1.5`}
                                />
                                <button type="button" className={iconButton} disabled={si === 0} onClick={() => setSections(move(sections, si, -1))} aria-label={t("Move up")}><ArrowUp className="h-4 w-4" /></button>
                                <button type="button" className={iconButton} disabled={si === sections.length - 1} onClick={() => setSections(move(sections, si, 1))} aria-label={t("Move down")}><ArrowDown className="h-4 w-4" /></button>
                                <button type="button" className={iconButton} onClick={() => setSections(sections.filter((_, i) => i !== si))} aria-label={t("Remove section")}><Trash2 className="h-4 w-4" /></button>
                            </div>

                            {/* Lessons */}
                            <ol className="divide-y divide-gray-100 dark:divide-gray-800">
                                {section.lessons.map((lesson, li) => (
                                    <li key={lesson.key} className="space-y-3 px-4 py-4">
                                        <div className="flex items-start gap-2">
                                            <span className="mt-2 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                                {li + 1}
                                            </span>
                                            <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_120px]">
                                                <input
                                                    value={lesson.title}
                                                    onChange={(e) => setLesson(si, li, { title: e.target.value })}
                                                    maxLength={140}
                                                    placeholder={t("Lesson title")}
                                                    aria-label={t("Section {{s}}, lesson {{n}} title", { s: si + 1, n: li + 1 })}
                                                    className={inputClass}
                                                />
                                                <input
                                                    type="number"
                                                    min={1}
                                                    max={600}
                                                    value={lesson.durationMinutes}
                                                    onChange={(e) => setLesson(si, li, { durationMinutes: e.target.value })}
                                                    placeholder={t("Minutes")}
                                                    aria-label={t("Duration in minutes")}
                                                    className={inputClass}
                                                />
                                            </div>
                                            <button type="button" className={`${iconButton} mt-1.5`} disabled={li === 0} onClick={() => setSection(si, { lessons: move(section.lessons, li, -1) })} aria-label={t("Move up")}><ArrowUp className="h-4 w-4" /></button>
                                            <button type="button" className={`${iconButton} mt-1.5`} disabled={li === section.lessons.length - 1} onClick={() => setSection(si, { lessons: move(section.lessons, li, 1) })} aria-label={t("Move down")}><ArrowDown className="h-4 w-4" /></button>
                                            <button type="button" className={`${iconButton} mt-1.5`} onClick={() => setSection(si, { lessons: section.lessons.filter((_, i) => i !== li) })} aria-label={t("Remove lesson")}><Trash2 className="h-4 w-4" /></button>
                                        </div>

                                        {/* Lesson ID (read-only after first save, so video links stay stable) */}
                                        {lesson.id && (
                                            <p className="text-[11px] font-mono text-gray-400 dark:text-gray-500">
                                                ID: <span className="select-all">{lesson.id}</span>
                                            </p>
                                        )}

                                        <textarea
                                            rows={4}
                                            value={lesson.notes}
                                            onChange={(e) => setLesson(si, li, { notes: e.target.value })}
                                            maxLength={20000}
                                            placeholder={t("Lesson notes for the learners")}
                                            aria-label={t("Lesson notes")}
                                            className={`${inputClass} font-mono text-[13px]`}
                                        />
                                    </li>
                                ))}
                            </ol>

                            <div className="px-4 pb-4">
                                <button
                                    type="button"
                                    onClick={() => setSection(si, { lessons: [...section.lessons, blankLesson()] })}
                                    className={smallButton}
                                >
                                    <Plus className="h-3.5 w-3.5" /> {t("Add lesson")}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={() => setSections([...sections, blankSection()])}
                    className={`${secondaryButton} mt-5`}
                >
                    <Plus className="h-4 w-4" /> {t("Add section")}
                </button>
            </Panel>

            {/* Sticky save bar */}
            <div className="sticky bottom-4 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-gray-200 bg-white/95 p-3 shadow-xl backdrop-blur dark:border-gray-800 dark:bg-gray-900/95">
                <button type="button" disabled={busy} onClick={save} className={primaryButton}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {t("Save changes")}
                </button>
            </div>
        </Page>
    );
};

export default BuiltInCourseEditor;
