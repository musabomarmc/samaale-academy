import { useEffect, useState } from "react";

// The registered instructors (GET /api/public/instructors): active teachers and admins who teach a published course,
// each with their own profile photo and details. Fetched once per page load and shared by Home and /instructors.
let cache = null;
let pending = null;

const load = () => {
    pending ??= fetch("/api/public/instructors")
        .then((res) => res.json())
        .then((res) => (cache = Array.isArray(res.data) ? res.data : []))
        .catch(() => {
            pending = null;     // try again next time
            return [];
        });
    return pending;
};

// null while loading, then the list
export const useInstructors = () => {
    const [list, setList] = useState(cache);
    useEffect(() => {
        if (cache) return;
        let live = true;
        load().then((data) => live && setList(data));
        return () => { live = false; };
    }, []);
    return list;
};

// "Lecturer · Full-stack development", from what the instructor filled in on their profile
export const roleLine = (p) => [p.title, p.specialization].filter(Boolean).join(" · ");
