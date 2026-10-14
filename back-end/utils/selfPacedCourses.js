import offlineCourseTable from "../models/offlineCourse.model.js";
import { COURSE_IDS } from "../config/academics.js";
import { COURSE_LESSONS, COURSE_NAMES, CUSTOM_COURSE_PRICES } from "../config/plans.js";

// The self-paced courses learners can take: the four built-in ones plus the courses published in Offline → Courses.
// The shared lists (COURSE_IDS, COURSE_NAMES, COURSE_LESSONS, prices) are updated in place, so every check that
// already uses them (lesson access, plans, free trial, purchases, progress, certificates) covers the new courses too.
// Reloaded when the server starts and whenever a course is published, edited or removed.

export const BUILT_IN_IDS = [...COURSE_IDS];
const BUILT_IN_NAMES = { ...COURSE_NAMES };
const BUILT_IN_LESSONS = { ...COURSE_LESSONS };

export const lessonCount = (course) => (course.sections || []).reduce((n, s) => n + (s.lessons?.length || 0), 0);

export const loadSelfPacedCourses = async () => {
    const published = await offlineCourseTable.find({ status: "published" }, "slug title sections price").lean();
    COURSE_IDS.splice(0, COURSE_IDS.length, ...BUILT_IN_IDS, ...published.map((c) => c.slug));
    for (const key of Object.keys(COURSE_NAMES)) if (!(key in BUILT_IN_NAMES)) delete COURSE_NAMES[key];
    for (const key of Object.keys(COURSE_LESSONS)) if (!(key in BUILT_IN_LESSONS)) delete COURSE_LESSONS[key];
    for (const key of Object.keys(CUSTOM_COURSE_PRICES)) delete CUSTOM_COURSE_PRICES[key];
    for (const c of published) {
        COURSE_NAMES[c.slug] = c.title;
        COURSE_LESSONS[c.slug] = lessonCount(c);
        CUSTOM_COURSE_PRICES[c.slug] = c.price;
    }
    return COURSE_IDS.length;
};

// Any self-paced course id staff may work on: built-in, or a custom course in any status
export const staffCourse = async (id) => {
    if (BUILT_IN_IDS.includes(id)) return { id, title: BUILT_IN_NAMES[id], builtIn: true };
    if (!/^[a-z0-9-]{2,60}$/.test(String(id || ""))) return null;
    const course = await offlineCourseTable.findOne({ slug: id }, "slug title sections status createdBy").lean();
    return course ? { id: course.slug, title: course.title, builtIn: false, course } : null;
};
