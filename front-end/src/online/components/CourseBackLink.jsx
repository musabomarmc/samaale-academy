import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { useT } from "../../i18n/online.js";

// For online teachers: the way back to the course page (/online/teach/:courseId) from a page that belongs to one
// course (lessons, live classes, attendance, students, forum). Those pages are not in the teacher's menu, so this
// link is how they return. The course comes from `courseId`, or else from the ?course= in the address.
const CourseBackLink = ({ courseId }) => {
    const t = useT();
    const { user } = useApi();
    const [params] = useSearchParams();
    const id = courseId || params.get("course");
    if (user?.role !== "teacher" || !id) return null;
    return (
        <Link to={`/online/teach/${id}`} className="inline-flex items-center gap-1.5 self-start text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200">
            <ArrowLeft className="h-4 w-4" /> {t("Back to the course")}
        </Link>
    );
};

export default CourseBackLink;
