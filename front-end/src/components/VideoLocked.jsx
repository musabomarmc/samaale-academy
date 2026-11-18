import { Lock } from "lucide-react";

// Shown where an admin has turned a lesson video option off for this teacher (Admin → Teacher videos)
const VideoLocked = ({ children, className = "mt-2" }) => (
    <p className={`${className} flex items-start gap-1.5 rounded-lg bg-gray-100 px-2.5 py-2 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300`}>
        <Lock className="mt-px h-3.5 w-3.5 flex-shrink-0 text-gray-500" /> <span>{children}</span>
    </p>
);

export default VideoLocked;
