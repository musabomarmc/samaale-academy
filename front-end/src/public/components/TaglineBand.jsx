import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import TrailFollower from "../../components/follower/TrailFollower.jsx";
import { useT } from "../../i18n/online.js";

// A page section pairing one of the academy's taglines with its own animation (rising bubbles follow the mouse)
const TaglineBand = ({ tagline, title, text, animation, cta, reverse = false }) => {
    const t = useT();

    return (
        <section className="relative overflow-hidden py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-950 via-[#0b1d45] to-slate-950">
            <div aria-hidden className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] bg-[size:28px_28px]" />
            <TrailFollower preset="bubbles" intensity={1.6} />
            <div className="relative max-w-6xl mx-auto grid gap-6 sm:gap-10 lg:grid-cols-2 items-center">
                <div className={reverse ? "lg:order-2" : ""}>
                    <p className="font-serif italic text-2xl sm:text-3xl bg-gradient-to-r from-sky-300 to-emerald-300 bg-clip-text text-transparent">“{t(tagline)}”</p>
                    <h2 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">{t(title)}</h2>
                    <p className="mt-3 text-blue-100/80 leading-relaxed max-w-lg">{t(text)}</p>
                    {cta && (
                        <Link to={cta.to} className="mt-7 inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-white text-blue-700 font-semibold shadow-xl hover:-translate-y-0.5 transition">
                            {t(cta.label)} <ArrowRight className="h-4 w-4" />
                        </Link>
                    )}
                </div>
                <div className={`relative ${reverse ? "lg:order-1" : ""}`}>{animation}</div>
            </div>
        </section>
    );
};

export default TaglineBand;
