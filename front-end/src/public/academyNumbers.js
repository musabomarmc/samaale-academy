import { useEffect, useState } from "react";
import { catalogStats } from "../offline/courses.js";

// The academy in numbers, for the public pages: the live Online courses (open or starting soon) plus the self-paced
// courses created in Offline → Courses, so the figures stay right as courses are added or removed.
//   const { courses, live, selfPaced, stages } = useAcademyNumbers();
let cache = null; // the Online course list, loaded once per visit
export const useAcademyNumbers = () => {
    const [online, setOnline] = useState(cache || []);
    useEffect(() => {
        if (cache) return;
        let cancelled = false;
        fetch("/api/online/courses").then((r) => r.json()).then((res) => {
            if (!Array.isArray(res.data)) return;
            cache = res.data;
            if (!cancelled) setOnline(res.data);
        }).catch(() => {});
        return () => { cancelled = true; };
    }, []);
    const roadmapSteps = online.reduce((n, c) => n + (c.roadmap?.length || 0), 0);
    return {
        courses: online.length + catalogStats.courses,
        live: online.length,
        selfPaced: catalogStats.courses,
        // self-paced lessons plus the stages of the live courses' roadmaps
        stages: catalogStats.lessons + roadmapSteps
    };
};
