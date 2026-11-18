import { tr, verbatim } from "../i18n/online.js";
import { iconFor } from "../components/techIcons.js";

// The self-paced catalog used by the home page, /courses, /instructors and the dashboards.

export const CATEGORIES = [
    {
        id: "programming",
        get label() { return tr("Programming"); }
    },
    {
        id: "design",
        get label() { return tr("Web design"); }
    },
    {
        id: "business",
        get label() { return tr("Business"); }
    }
];

// The categories come from the server (admins add, rename and delete them); the list above shows until they load
// true once the added categories have loaded (pages wait for it before calling a category unknown)
export let categoriesReady = false;
export const registerCategories = (list = []) => {
    CATEGORIES.splice(0, CATEGORIES.length, ...list.map((c) => ({ id: c.id, get label() { return tr(c.label); }, name: c.label })));
};
export const loadCategories = () =>
    fetch("/api/offline/categories").then((r) => r.json()).then((res) => {
        categoriesReady = true;
        if (res.success) {
            registerCategories(res.data);
            listeners.forEach((fn) => fn());
        }
    }).catch(() => { categoriesReady = true; });

// Every self-paced course is created in Offline → Courses and loaded from the server (see below)
export const courses = [];

export const availableCourses = [];

export const catalogStats = {
    get courses() { return availableCourses.length; },
    get lessons() { return availableCourses.reduce((sum, course) => sum + (course.lessons || 0), 0); },
    get hours() { return Math.round(availableCourses.reduce((sum, course) => sum + (course.minutes || 0), 0) / 60); }
};

export const formatMinutes = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m}m`;
};

// ---------- courses created in Offline → Courses ----------
// They are loaded from the server (GET /api/offline/courses) and added to the lists above, so every page that shows
// the catalog, the learner's courses, prices or certificates shows them. Pages re-render when the list changes.
const listeners = new Set();
export const onCoursesChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export const customCourse = (c) => ({
    id: c.id,
    courseName: verbatim(c.title),
    courseDescription: verbatim(c.summary || c.description),
    courseImage: c.coverImage || null,
    courseLink: `/learn/${c.id}`,
    icon: iconFor(c.title),
    color: c.color || "blue",
    category: c.category,
    get level() { return tr(c.level); },
    lessons: c.lessons,
    minutes: c.minutes,
    instructor: verbatim(c.instructorProfile?.name || c.instructor) || "Samaale Academy",
    instructorProfile: c.instructorProfile || null,
    custom: true
});

export const registerCustomCourses = (list = []) => {
    for (const array of [courses, availableCourses]) {
        for (let i = array.length - 1; i >= 0; i--) if (array[i].custom) array.splice(i, 1);
    }
    const entries = list.map(customCourse);
    courses.push(...entries);
    availableCourses.push(...entries);
    listeners.forEach((fn) => fn());
};

export const loadCustomCourses = () => {
    loadCategories();
    return fetch("/api/offline/courses").then((r) => r.json()).then((res) => res.success && registerCustomCourses(res.data)).catch(() => {});
};
