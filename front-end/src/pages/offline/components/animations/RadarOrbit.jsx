import { quiet } from "../../../../i18n/online.js";
// A radar: concentric rings, a sweeping beam and pulse waves spreading from the centre, with icons circling
// on two rings that turn in opposite directions (home page, "Why Samaale Academy"). Pure CSS motion;
// hovering pauses the rings so the labels can be read.
const RINGS = [
    { size: 84, duration: 70 },
    { size: 56, duration: 50, reverse: true, offset: Math.PI / 5 }
];

const RadarOrbit = ({ items, center, label, className = "" }) => {
    // Outer ring takes the first five items, the inner ring the rest
    const rings = [items.slice(0, 5), items.slice(5)];

    return (
        <div role="img" aria-label={label} className={`group/radar motion-safe-anim relative mx-auto aspect-square w-full max-w-lg select-none ${className}`}>
            <div aria-hidden className="absolute inset-[15%] rounded-full bg-sky-300/25 dark:bg-sky-500/15 blur-3xl" />

            {/* Grid: rings and cross-hairs */}
            <div aria-hidden className="absolute inset-[2%] rounded-full border border-blue-200/80 dark:border-sky-900/80 bg-white/40 dark:bg-slate-900/30" />
            {[80, 64, 46, 30].map((size) => (
                <div key={size} aria-hidden className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-blue-200 dark:border-sky-900"
                    style={{ width: `${size}%`, height: `${size}%` }} />
            ))}
            <div aria-hidden className="absolute left-[2%] right-[2%] top-1/2 h-px bg-blue-200/70 dark:bg-sky-900/70" />
            <div aria-hidden className="absolute top-[2%] bottom-[2%] left-1/2 w-px bg-blue-200/70 dark:bg-sky-900/70" />

            {/* Sweeping beam */}
            <div aria-hidden className="absolute inset-[2%] rounded-full"
                style={{ background: "conic-gradient(from 0deg, transparent 0deg, transparent 290deg, rgba(56,189,248,0.08) 320deg, rgba(56,189,248,0.42) 360deg)", animation: "orbit-spin 6s linear infinite" }} />

            {/* Pulse waves */}
            {[0, 1.6, 3.2].map((delay) => (
                <span key={delay} aria-hidden className="absolute inset-[2%] rounded-full border-2 border-sky-400/70"
                    style={{ animation: `radar-pulse 4.8s ease-out ${delay}s infinite` }} />
            ))}

            {/* Rings of icons */}
            {RINGS.map((ring, r) => (
                <div key={r} className="absolute left-1/2 top-1/2 rounded-full group-hover/radar:[animation-play-state:paused]"
                    style={{ width: `${ring.size}%`, height: `${ring.size}%`, translate: "-50% -50%", animation: `${ring.reverse ? "orbit-spin-reverse" : "orbit-spin"} ${ring.duration}s linear infinite` }}>
                    {rings[r].map(({ name, Icon, color }, n) => {
                        const angle = (2 * Math.PI / rings[r].length) * n + (ring.offset || 0);
                        return (
                            <span key={name} className="group absolute group-hover/radar:[animation-play-state:paused]"
                                style={{
                                    left: `${50 + 50 * Math.cos(angle)}%`, top: `${50 + 50 * Math.sin(angle)}%`, translate: "-50% -50%",
                                    animation: `${ring.reverse ? "orbit-spin" : "orbit-spin-reverse"} ${ring.duration}s linear infinite`
                                }}>
                                <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-white dark:bg-gray-900 shadow-lg shadow-blue-900/10 ring-1 ring-blue-100 dark:ring-gray-700 transition-transform duration-300 group-hover:scale-110">
                                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" style={{ color }} />
                                </span>
                                <span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900/90 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                                    {quiet(name)}
                                </span>
                            </span>
                        );
                    })}
                </div>
            ))}

            {/* Centre */}
            <div className="absolute left-1/2 top-1/2 flex h-[24%] w-[24%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 text-white shadow-2xl shadow-blue-600/40 ring-8 ring-white/70 dark:ring-white/10">
                {center}
            </div>
        </div>
    );
};

export default RadarOrbit;
