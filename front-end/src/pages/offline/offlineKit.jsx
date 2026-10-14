// Pieces shared by the Offline pages (self-paced courses): status badges, colours, levels and categories
import { tr } from "../../i18n/online.js";

export const STATUS = {
    draft: { get label() { return tr("Draft"); }, tone: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
    pending: { get label() { return tr("Waiting for approval"); }, tone: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300" },
    published: { get label() { return tr("Published"); }, tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" }
};

export const LEVELS = ["Beginner", "Intermediate", "Advanced", "Beginner to advanced"];

// the colour of the course card and lesson player
export const COLORS = {
    blue: "from-blue-500 to-sky-400",
    purple: "from-violet-500 to-purple-400",
    green: "from-emerald-500 to-green-400",
    yellow: "from-amber-400 to-yellow-300",
    orange: "from-orange-500 to-amber-400",
    teal: "from-teal-500 to-cyan-400",

    red: "from-red-500 to-rose-400",
    pink: "from-pink-500 to-fuchsia-400",
    indigo: "from-indigo-500 to-blue-400",
    cyan: "from-cyan-500 to-sky-400",
    lime: "from-lime-500 to-green-400",
    emerald: "from-emerald-600 to-teal-400",
    rose: "from-rose-500 to-pink-400",
    fuchsia: "from-fuchsia-500 to-pink-400",
    violet: "from-violet-600 to-indigo-400",
    sky: "from-sky-500 to-cyan-400",
    amber: "from-amber-500 to-orange-400",
    slate: "from-slate-600 to-slate-400",
    gray: "from-gray-600 to-gray-400",
    zinc: "from-zinc-600 to-zinc-400",
    stone: "from-stone-500 to-stone-400",
    brown: "from-amber-800 to-yellow-700",

    sunset: "from-orange-500 via-rose-500 to-purple-600",
    ocean: "from-blue-600 via-cyan-500 to-teal-400",
    fire: "from-red-600 via-orange-500 to-yellow-400",
    aurora: "from-green-400 via-cyan-500 to-violet-600",
    candy: "from-pink-500 via-purple-500 to-indigo-500",
    midnight: "from-slate-900 via-indigo-900 to-purple-900",
    gold: "from-yellow-500 via-amber-400 to-orange-500",
    rainbow: "from-red-500 via-purple-500 to-blue-500",
    peach: "from-orange-300 via-rose-300 to-pink-400",
    berry: "from-purple-700 via-fuchsia-600 to-pink-500",
    mint: "from-emerald-300 via-teal-400 to-cyan-500",
    lava: "from-red-700 via-orange-600 to-amber-400",
    galaxy: "from-indigo-950 via-purple-700 to-pink-500",
    tropical: "from-lime-400 via-emerald-500 to-cyan-500"
};

// the lesson player's theme for each card colour (see pages/Courses/shared/themes.js)
export const THEME_FOR_COLOR = { blue: "react", purple: "reactNative", green: "nodejs", yellow: "javascript", orange: "javascript", teal: "nodejs" };

export const money = (n) => `$${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
