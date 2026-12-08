import { useState } from "react";
import { BookOpen } from "lucide-react";

// Course logo, or the course's icon when the image is missing or fails to load.
// A created course's picture is a cover photo, not a logo: it is cropped to fill the square instead of being shrunk
// inside it. fill: the photo fills the box around it (the box needs overflow-hidden); logos keep className's size.
const CourseLogo = ({ course, className = "w-10 h-10", fill = false }) => {
    const [failed, setFailed] = useState(false);
    const Icon = course.icon || BookOpen;

    if (!course.courseImage || failed) {
        return <Icon aria-hidden className={`${className} p-1.5 text-gray-400 dark:text-gray-500`} />;
    }
    if (course.custom) {
        return <img src={course.courseImage} alt="" loading="lazy" onError={() => setFailed(true)} className={fill ? "h-full w-full object-cover" : `${className} rounded-lg object-cover`} />;
    }
    return <img src={course.courseImage} alt="" loading="lazy" onError={() => setFailed(true)} className={`${className} object-contain`} />;
};

export default CourseLogo;
