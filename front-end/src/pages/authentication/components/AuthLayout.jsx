import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import BrandBackdrop, { BELOW_LOGO } from "../../../components/BrandBackdrop.jsx";
import TrailFollower from "../../../components/follower/TrailFollower.jsx";
import { useT, tr } from "../../../i18n/online.js";

/**
 * Sign-in / sign-up page shell: the academy's illustrated background, with the form in the open
 * space below the logo so the artwork around the edges stays visible.
 */
const AuthLayout = ({ children }) => {
    const t = useT();

    return (
        <div className="relative isolate min-h-screen">
            <BrandBackdrop />
            <TrailFollower preset="starlight" />

            <Link to="/" aria-label={t("Back to home")} className="absolute right-3 top-3 sm:right-6 sm:top-5 z-20 inline-flex items-center gap-1.5 rounded-full bg-white/80 p-2 sm:px-3.5 sm:py-2 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-black/5 backdrop-blur hover:bg-white transition">
                <ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">{t("Back to home")}</span>
            </Link>

            <main className={`relative z-10 px-4 sm:px-6 pb-16 ${BELOW_LOGO}`}>
                <div className="mx-auto w-full max-w-xl">{children}</div>
            </main>
        </div>
    );
};

// A row of short reasons shown under the page heading, e.g. [[Sparkles, "Seven days free"], ...]
export const Highlights = ({ points }) => (
    <ul className="mt-4 flex flex-wrap gap-2">
        {points.map(([Icon, text]) => (
            <li key={text} className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm ring-1 ring-black/5 backdrop-blur">
                <Icon className="h-3.5 w-3.5 text-blue-600" /> {tr(text)}
            </li>
        ))}
    </ul>
);

export default AuthLayout;
