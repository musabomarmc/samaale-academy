import { Code2, Zap, Monitor, Layout, Smartphone, Atom } from 'lucide-react';
import { tr, verbatim } from "../../i18n/online.js";
import { iconFor } from "../../components/online/techIcons.js";

// Logos live in public/images/courses. A course without an image shows its icon instead.
// Lightweight catalog used by the home page, /courses, /instructors and dashboards.
// It does not import the lesson files, so these pages stay fast.
// When you add lessons to a course, update `lessons` / `minutes` here too
// (they mirror the course's courseData.js).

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

export const LEAD_INSTRUCTOR = {
    name: "Musab Omar Abdulle",
    get title() { return tr("Lead instructor · Full-stack developer"); },
    bio: "Musab builds and teaches modern JavaScript — from the browser to the server to mobile — with a focus on shipping real projects.",
    image: "/images/musabOmar.png"
};

export const courses = [
    {
        id: "reactjs",
        courseName: "React.js",
        courseDescription: "Learn React from scratch and build dynamic web applications.",
        courseImage: "/images/courses/React js.png",
        courseLink: "/reactjs-course",
        icon: Atom,
        color: "blue",
        category: "programming",
        get level() { return tr("Beginner to advanced"); },
        lessons: 17,
        minutes: 380,
        instructor: LEAD_INSTRUCTOR.name
    },
    {
        id: "react-native",
        courseName: "React Native",
        courseDescription: "Build native mobile apps for Android and iOS using React and Expo.",
        courseImage: "/images/courses/ReactNative.png",
        courseLink: "/react-native-course",
        icon: Smartphone,
        color: "purple",
        category: "programming",
        get level() { return tr("Intermediate"); },
        lessons: 12,
        minutes: 190,
        instructor: LEAD_INSTRUCTOR.name
    },
    {
        id: "nodejs",
        courseName: "Node.js",
        courseDescription: "Learn how JavaScript runs on the server and build APIs backed by MongoDB.",
        courseImage: "/images/courses/node js.png",
        courseLink: "/nodejs-course",
        icon: Zap,
        color: "green",
        category: "programming",
        get level() { return tr("Beginner to advanced"); },
        lessons: 6,
        minutes: 155,
        instructor: LEAD_INSTRUCTOR.name
    },
    {
        id: "javascript",
        courseName: "JavaScript",
        courseDescription: "Build a durable JavaScript foundation, then turn it into real browser projects.",
        courseImage: "/images/courses/javascript.png",
        courseLink: "/javascript-course",
        icon: Layout,
        color: "yellow",
        category: "programming",
        get level() { return tr("Beginner to advanced"); },
        lessons: 9,
        minutes: 238,
        instructor: LEAD_INSTRUCTOR.name
    },
    {
        id: "python",
        courseName: "Python",
        courseDescription: "Master Python programming from basics to advanced concepts.",
        courseImage: "/images/courses/python-code.png", 
        icon: Code2,
        color: "teal",
        category: "programming",
        get level() { return tr("Beginner"); },
        comingSoon: true
    },
    {
        id: "html-css",
        courseName: "HTML & CSS",
        courseDescription: "Learn HTML, CSS and JavaScript from scratch and build modern, interactive websites that work on any screen. Finish with real projects for your portfolio.",
        courseImage: "/images/courses/html_css_js.png",
        icon: Monitor,
        color: "orange",
        category: "design",
        get level() { return tr("Beginner"); },
        comingSoon: true
    },
    {
        id: "responsive-design",
        courseName: "Responsive Design",
        courseDescription: "Create websites that work perfectly on every device and screen size.",
        icon: Smartphone,
        color: "teal",
        category: "design",
        get level() { return tr("Beginner"); },
        comingSoon: true
    }
];

export const availableCourses = courses.filter((course) => !course.comingSoon);

export const catalogStats = {
    get courses() { return availableCourses.length; },
    get lessons() { return availableCourses.reduce((sum, course) => sum + course.lessons, 0); },
    get hours() { return Math.round(availableCourses.reduce((sum, course) => sum + course.minutes, 0) / 60); }
};

export const formatMinutes = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m}m`;
};

// ---------- courses created in Offline → Courses ----------
// They are loaded from the server (GET /api/offline/courses) and added to the lists above, so every page that shows
// the catalog, the learner's courses, prices or certificates includes them. Pages re-render when the list changes.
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
    instructor: verbatim(c.instructor) || LEAD_INSTRUCTOR.name,
    custom: true
});

export const registerCustomCourses = (list = []) => {
    for (const array of [courses, availableCourses]) {
        for (let i = array.length - 1; i >= 0; i--) if (array[i].custom) array.splice(i, 1);
    }
    const entries = list.map(customCourse);
    // after the built-in courses, before the "coming soon" ones
    const firstSoon = courses.findIndex((c) => c.comingSoon);
    courses.splice(firstSoon < 0 ? courses.length : firstSoon, 0, ...entries);
    availableCourses.push(...entries);
    listeners.forEach((fn) => fn());
};

export const loadCustomCourses = () =>
    fetch("/api/offline/courses").then((r) => r.json()).then((res) => res.success && registerCustomCourses(res.data)).catch(() => {});
