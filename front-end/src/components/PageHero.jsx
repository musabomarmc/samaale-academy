import TrailFollower from "./follower/TrailFollower.jsx";
import { useT } from "../i18n/online.js";

// Dark gradient header used at the top of public pages (a particle trail follows the mouse)
const PageHero = ({ eyebrow, title, subtitle, children, visual }) => {
    const t = useT();

    return (
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950">
            <div aria-hidden className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-600/25 blur-3xl" />
            <div aria-hidden className="absolute -bottom-32 right-0 w-[28rem] h-[28rem] rounded-full bg-indigo-600/20 blur-3xl" />
            <div aria-hidden className="absolute inset-0 opacity-[0.07] bg-[linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] bg-[size:48px_48px]" />
            <TrailFollower preset="aurora" intensity={1.7} />
            <div className={`relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 ${visual ? "grid items-center gap-10 lg:grid-cols-2 lg:gap-14" : "text-center py-16 sm:py-20"}`}>
                <div className={visual ? "text-center lg:text-left" : ""}>
                    {eyebrow && (
                        <span className="inline-block text-xs font-semibold tracking-widest uppercase text-blue-300 mb-4">{t(eyebrow)}</span>
                    )}
                    <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white">{t(title)}</h1>
                    {subtitle && <p className={`mt-4 text-lg text-blue-100/80 leading-relaxed ${visual ? "max-w-xl mx-auto lg:mx-0" : "max-w-2xl mx-auto"}`}>{t(subtitle)}</p>}
                    {children && <div className={`mt-8 ${visual ? "[&>div]:mx-auto lg:[&>div]:ml-0" : ""}`}>{children}</div>}
                </div>
                {visual && <div className="min-w-0">{visual}</div>}
            </div>
        </section>
    );
};

export default PageHero;
