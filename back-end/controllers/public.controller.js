import userTable from "../models/auth.model.js";
import { serverError } from "../utils/http.js";

// Only fields that are safe to show to anyone visiting the site
const PUBLIC_TEACHER_FIELDS = [
    "fullName", "firstName", "lastName", "avatar",
    "teacher.academicTitle", "teacher.specialization", "teacher.department", "teacher.faculty",
    "teacher.bio", "teacher.courses", "teacher.languages", "teacher.linkedIn", "teacher.website",
    "teacher.teachingExperience"
].join(" ");

// GET /api/public/instructors — approved teachers for the Instructors page
export const list_instructors = async (req, res) => {
    try {
        const teachers = await userTable
            .find({ role: "teacher", status: "active" }, PUBLIC_TEACHER_FIELDS)
            .sort({ createdAt: 1 })
            .limit(100)
            .lean();
        return res.json({ success: true, data: teachers });
    } catch (error) {
        return serverError(res, error);
    }
};
