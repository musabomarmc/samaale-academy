import offlineCourseTable from "../models/offlineCourse.model.js";
import { COURSE_IDS } from "../config/academics.js";
import { COURSE_LESSONS, COURSE_NAMES, CUSTOM_COURSE_PRICES } from "../config/plans.js";

// The self-paced courses learners can take: the courses published in Offline → Courses.
// The shared lists (COURSE_IDS, COURSE_NAMES, COURSE_LESSONS, prices) are updated in place, so every check that
// uses them (lesson access, plans, free trial, purchases, progress, certificates) covers the published courses.
// Reloaded when the server starts and whenever a course is published, edited or removed.

// Each published course's real lesson ids (slug → Set): progress and certificates only count these
export const COURSE_LESSON_IDS = {};
export const isCourseLesson = (course, lessonId) => Boolean(COURSE_LESSON_IDS[course]?.has(lessonId));
// How many of these completed lesson ids are lessons of the course today
export const countRealLessons = (course, ids = []) => ids.filter((id) => isCourseLesson(course, id)).length;

export const lessonCount = (course) => (course.sections || []).reduce((n, s) => n + (s.lessons?.length || 0), 0);

export const loadSelfPacedCourses = async () => {
    const published = await offlineCourseTable.find({ status: "published" }, "slug title sections price").lean();
    COURSE_IDS.splice(0, COURSE_IDS.length, ...published.map((c) => c.slug));
    for (const key of Object.keys(COURSE_NAMES)) delete COURSE_NAMES[key];
    for (const key of Object.keys(COURSE_LESSONS)) delete COURSE_LESSONS[key];
    for (const key of Object.keys(CUSTOM_COURSE_PRICES)) delete CUSTOM_COURSE_PRICES[key];
    for (const key of Object.keys(COURSE_LESSON_IDS)) delete COURSE_LESSON_IDS[key];
    for (const c of published) {
        COURSE_NAMES[c.slug] = c.title;
        COURSE_LESSONS[c.slug] = lessonCount(c);
        CUSTOM_COURSE_PRICES[c.slug] = c.price;
        COURSE_LESSON_IDS[c.slug] = new Set((c.sections || []).flatMap((sec) => (sec.lessons || []).map((l) => l.id)));
    }
    return COURSE_IDS.length;
};

// A self-paced course staff may work on (any status), or null
export const staffCourse = async (id) => {
    if (!/^[a-z0-9-]{2,60}$/.test(String(id || ""))) return null;
    const course = await offlineCourseTable.findOne({ slug: id }, "slug title sections status createdBy instructorId").lean();
    return course ? { id: course.slug, title: course.title, course } : null;
};

// A teacher's own self-paced courses: the ones they created and the ones they are the instructor of.
// Only these courses' videos are theirs to see, upload and replace (admins: every course).
const ownerFilter = (account) => ({ $or: [{ createdBy: account._id }, { instructorId: account._id }] });
const sameId = (a, b) => Boolean(a && b) && String(a._id || a) === String(b._id || b);
export const ownsCourse = (account, course) =>
    account?.role === "admin" || (Boolean(course) && (sameId(course.createdBy, account?._id) || sameId(course.instructorId, account?._id)));
export const ownedCourseSlugs = (account) => offlineCourseTable.distinct("slug", ownerFilter(account));
