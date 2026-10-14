import { useState } from "react";
import { BookOpen } from "lucide-react";

// Course logo, or the course's icon when the image is missing or fails to load
const CourseLogo = ({ course, className = "w-10 h-10" }) => {
    const [failed, setFailed] = useState(false);
    const Icon = course.icon || BookOpen;

    if (!course.courseImage || failed) {
        return <Icon aria-hidden className={`${className} p-1.5 text-gray-400 dark:text-gray-500`} />;
    }
    return <img src={course.courseImage} alt="" loading="lazy" onError={() => setFailed(true)} className={`${className} object-contain`} />;
};

export default CourseLogo;
