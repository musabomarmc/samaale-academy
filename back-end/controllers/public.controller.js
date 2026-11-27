import userTable from "../models/auth.model.js";
import onlineCourseTable from "../models/onlineCourse.model.js";
import offlineCourseTable from "../models/offlineCourse.model.js";
import { serverError } from "../utils/http.js";

// Only fields that are safe to show to anyone visiting the site (no email, phone, salary or documents)
const PUBLIC_TEACHER_FIELDS = [
    "role", "fullName", "firstName", "lastName", "avatar", "createdAt",
    "teacher.academicTitle", "teacher.specialization", "teacher.department", "teacher.faculty",
    "teacher.bio", "teacher.courses", "teacher.languages", "teacher.linkedIn", "teacher.website",
    "teacher.teachingExperience", "teacher.industryExperience",
    "teacher.credentials.highestDegree", "teacher.credentials.fieldOfStudy", "teacher.credentials.institution"
].join(" ");

const webLink = (value) => (typeof value === "string" && /^https:\/\/[^\s]+$/i.test(value.trim()) ? value.trim() : null);
// Only the photo the person uploaded to their own profile
const profilePhoto = (value) => (typeof value === "string" && /^(\/uploads\/|https:\/\/)/.test(value) ? value : null);
const years = (value) => (Number.isFinite(value) && value > 0 ? Math.round(value) : null);

const shapeInstructor = (u, courses = []) => {
    const t = u.teacher || {};
    const cred = t.credentials || {};
    return {
        _id: u._id,
        fullName: u.fullName || [u.firstName, u.lastName].filter(Boolean).join(" "),
        avatar: profilePhoto(u.avatar),
        title: t.academicTitle || "",
        specialization: t.specialization || "",
        department: [t.department, t.faculty].filter(Boolean).join(" · "),
        bio: t.bio || "",
        teachingExperience: years(t.teachingExperience),
        industryExperience: years(t.industryExperience),
        languages: Array.isArray(t.languages) ? t.languages.filter(Boolean).slice(0, 8) : [],
        subjects: Array.isArray(t.courses) ? t.courses.filter(Boolean).slice(0, 10) : [],
        degree: [cred.highestDegree, cred.fieldOfStudy].filter(Boolean).join(", "),
        institution: cred.institution || "",
        linkedIn: webLink(t.linkedIn),
        website: webLink(t.website),
        courses
    };
};

// GET /api/public/instructors — registered instructors: active teachers, and admins who teach a published course,
// except those who chose to hide their profile (Settings → Account → Public profile).
// Each comes with their own profile photo and details, and the published courses they teach.
export const list_instructors = async (req, res) => {
    try {
        const [online, selfPaced] = await Promise.all([
            onlineCourseTable.find({ published: true, "cancelled.at": null }, "title slug teachers").lean(),
            offlineCourseTable.find({ status: "published", instructorId: { $ne: null } }, "title slug instructorId").lean()
        ]);
        const teaching = new Map();
        const add = (id, course) => {
            const key = String(id);
            if (!teaching.has(key)) teaching.set(key, []);
            teaching.get(key).push(course);
        };
        for (const c of online) for (const id of c.teachers || []) add(id, { title: c.title, link: `/online/courses/${c.slug}`, type: "online" });
        for (const c of selfPaced) add(c.instructorId, { title: c.title, link: `/learn/${c.slug}`, type: "self-paced" });

        const people = await userTable
            .find({ status: "active", "privacy.publicProfile": { $ne: false }, $or: [{ role: "teacher" }, { role: "admin", _id: { $in: [...teaching.keys()] } }] }, PUBLIC_TEACHER_FIELDS)
            .sort({ createdAt: 1 })
            .limit(100)
            .lean();
        // those who teach the most courses first, then the longest registered
        const data = people
            .map((u) => shapeInstructor(u, teaching.get(String(u._id)) || []))
            .sort((a, b) => b.courses.length - a.courses.length);
        return res.json({ success: true, data });
    } catch (error) {
        return serverError(res, error);
    }
};
