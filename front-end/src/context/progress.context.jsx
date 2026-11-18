import { createContext, useContext, useEffect, useState } from "react";
import { useApi } from "./api.context.jsx";
import { courses } from "../offline/courses.js";
import { reportSessionEnd } from "../utils/sessionEvents.js";
import { languageHeaders, localizeResponse } from "../i18n/online.js";

const ProgressContext = createContext(null);

const call = async (url, method = "GET", body) => {
    try {
        const res = await fetch(url, {
            method,
            credentials: "include",
            headers: { ...languageHeaders(), ...(body && { "Content-Type": "application/json" }) },
            body: body ? JSON.stringify(body) : undefined
        });
        const data = await res.json().catch(() => ({}));
        return reportSessionEnd(localizeResponse({ ...data, status: res.status }));
    } catch {
        return { success: false, status: 0 };
    }
};

// Saved course progress for the signed-in user: { [courseId]: { completedLessons, lastLessonId, ... } }
export const ProgressProvider = ({ children }) => {
    const { user } = useApi();
    const [records, setRecords] = useState({});
    const [loadedFor, setLoadedFor] = useState(null);
    const userId = user?._id;

    useEffect(() => {
        if (!userId) return;
        let cancelled = false;
        call("/api/progress").then((res) => {
            if (cancelled) return;
            if (res.status === 401) return; // handled by the session-ended listener
            setRecords(res.success ? Object.fromEntries(res.data.map((record) => [record.course, record])) : {});
            setLoadedFor(userId);
        });
        return () => { cancelled = true; };
    }, [userId]);

    const loaded = !!userId && loadedFor === userId;
    const current = loaded ? records : {};

    const save = (res) => {
        if (res.status === 401) return;
        if (res.success) setRecords((all) => ({ ...all, [res.data.course]: res.data }));
    };

    const progressFor = (courseId) => {
        const record = current[courseId];
        const course = courses.find((c) => c.id === courseId);
        if (!record || !course?.lessons) return undefined;
        const completed = record.completedLessons.length;
        return {
            completed,
            percent: Math.min(100, Math.round((completed / course.lessons) * 100)),
            lastLessonId: record.lastLessonId,
            updatedAt: record.updatedAt
        };
    };

    const value = {
        loaded,
        records: current,
        progressFor,
        // the server's answer is returned: a lesson opened only a moment ago is refused (TOO_SOON, with secondsLeft)
        markComplete: (courseId, lessonId) => call(`/api/progress/${courseId}/lessons/${lessonId}`, "POST").then((res) => { save(res); return res; }),
        unmarkComplete: (courseId, lessonId) => call(`/api/progress/${courseId}/lessons/${lessonId}`, "DELETE").then(save),
        setLastLesson: (courseId, lessonId) => call(`/api/progress/${courseId}/last`, "PUT", { lessonId }).then(save)
    };

    return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useProgress = () => {
    const context = useContext(ProgressContext);
    if (!context) throw new Error("useProgress must be used within a ProgressProvider");
    return context;
};
