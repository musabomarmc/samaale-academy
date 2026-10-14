import { useState } from "react";
import { initials } from "../utils/roles.js";

const SIZES = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-16 h-16 text-xl", xl: "w-24 h-24 text-3xl" };

// Profile photo, or the user's initials when there is none (or it fails to load)
const Avatar = ({ user, size = "md", className = "" }) => {
    const [failed, setFailed] = useState(false);
    const base = `${SIZES[size]} rounded-full flex-shrink-0 ${className}`;

    if (user?.avatar && !failed) {
        return <img src={user.avatar} alt="" onError={() => setFailed(true)} className={`${base} object-cover`} />;
    }
    return (
        <span aria-hidden className={`${base} inline-flex items-center justify-center font-bold text-white bg-gradient-to-br from-blue-500 to-indigo-600`}>
            {initials(user) || "?"}
        </span>
    );
};

export default Avatar;
