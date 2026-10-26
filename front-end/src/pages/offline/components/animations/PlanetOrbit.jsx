import { quiet } from "../../../../i18n/online.js";
import { useCallback, useId, useMemo, useRef } from "react";
import LogoMark from "../../../../../public/brand/logo-mark.png";
import { layOut, orbitPosition, useOrbitClock } from "../../../../components/animations/orbitEngine.js";

// A slowly turning globe circled by two Saturn-like rings; logos ride the rings and pass behind the globe
// (home page, curriculum). Each ring is drawn in two halves: the far half behind the globe, the near half in front.
const RINGS = [
    { tilt: -14, rx: 47, ry: 14, speed: 0.2, count: 5 },
    { tilt: -14, rx: 35, ry: 10, speed: -0.27, count: 4, offset: 0.4 }
];

const STARS = [[8, 12], [22, 6], [78, 8], [92, 22], [88, 70], [70, 92], [16, 86], [4, 52], [50, 4], [96, 46], [34, 94], [60, 14]];

const placement = (entry, clock) => {
    const { x, y, depth } = orbitPosition(entry, clock);
    return {
        left: `${x}%`,
        top: `${y}%`,
        transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * depth})`,
        opacity: 0.4 + 0.6 * depth,
        zIndex: depth > 0.5 ? 40 : 5
    };
};

// Half of a ring: the far (upper) half or the near (lower) half
const arc = ({ rx, ry }, near) => near
    ? `M ${50 + rx} 50 A ${rx} ${ry} 0 0 1 ${50 - rx} 50`
    : `M ${50 - rx} 50 A ${rx} ${ry} 0 0 1 ${50 + rx} 50`;

const RingHalves = ({ near, gradientId }) => (
    <svg aria-hidden viewBox="0 0 100 100" className={`absolute inset-0 h-full w-full overflow-visible ${near ? "z-30" : "z-10"}`}>
        {RINGS.map((ring, i) => (
            <g key={i} transform={`rotate(${ring.tilt} 50 50)`}>
                <path d={arc(ring, near)} fill="none" stroke={`url(#${gradientId})`} strokeWidth={near ? 1.4 : 0.9} strokeOpacity={near ? 0.55 : 0.3} />
                <path d={arc(ring, near)} fill="none" stroke="#e0f2fe" strokeWidth="0.7" strokeLinecap="round" strokeDasharray="3 22"
                    style={{ animation: `circuit-flow ${14 + i * 5}s linear infinite${i ? " reverse" : ""}` }} />
            </g>
        ))}
    </svg>
);

const PlanetOrbit = ({ items, label, className = "" }) => {
    const rootRef = useRef(null);
    const itemRefs = useRef([]);
    const slow = useRef(false);
    const gradientId = `planet-ring-${useId().replace(/:/g, "")}`;

    const layout = useMemo(() => layOut(items, RINGS), [items]);
    const place = useCallback((clock) => {
        layout.forEach((entry, i) => itemRefs.current[i] && Object.assign(itemRefs.current[i].style, placement(entry, clock)));
    }, [layout]);
    useOrbitClock(rootRef, slow, place);

    return (
        <div
            ref={rootRef}
            onPointerEnter={() => { slow.current = true; }}
            onPointerLeave={() => { slow.current = false; }}
            role="img"
            aria-label={label || `Planet orbit: ${layout.map((entry) => entry.item.name).join(", ")}`}
            className={`motion-safe-anim relative mx-auto aspect-square w-full max-w-lg select-none ${className}`}
        >
            <svg aria-hidden className="absolute h-0 w-0">
                <defs>
                    <linearGradient id={gradientId} x1="0" x2="1">
                        <stop offset="0" stopColor="#38bdf8" />
                        <stop offset="0.5" stopColor="#a5b4fc" />
                        <stop offset="1" stopColor="#34d399" />
                    </linearGradient>
                </defs>
            </svg>

            {/* Twinkling stars and the globe's glow */}
            {STARS.map(([x, y], i) => (
                <span key={i} aria-hidden className="absolute h-1 w-1 rounded-full bg-sky-100"
                    style={{ left: `${x}%`, top: `${y}%`, animation: `circuit-pulse ${2.4 + (i % 4) * 0.7}s ease-in-out ${i * 0.3}s infinite` }} />
            ))}
            <div aria-hidden className="absolute inset-[22%] rounded-full bg-sky-500/30 blur-3xl" />

            <RingHalves gradientId={gradientId} />

            {/* The globe: turning meridians, fixed parallels, shading, and the academy emblem */}
            <div className="absolute left-1/2 top-1/2 z-20 h-[40%] w-[40%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full shadow-[0_0_60px_rgba(56,189,248,0.45)]"
                style={{ background: "radial-gradient(circle at 32% 28%, #7dd3fc 0%, #2563eb 38%, #1e3a8a 66%, #0b1033 100%)" }}>
                <div aria-hidden className="absolute inset-0"
                    style={{ backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,0.16) 0 1px, transparent 1px 25px)", animation: "globe-spin 22s linear infinite" }} />
                <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
                    {[10, 26, 40].map((ry) => <ellipse key={ry} cx="50" cy="50" rx="50" ry={ry} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.8" />)}
                    <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
                </svg>
                <div aria-hidden className="absolute inset-0 rounded-full shadow-[inset_-22px_-18px_44px_rgba(2,6,23,0.8),inset_10px_8px_24px_rgba(186,230,253,0.35)]" />
                <div className="absolute left-1/2 top-1/2 flex h-[42%] w-[42%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 shadow-xl ring-4 ring-white/20">
                    <img src={LogoMark} alt="" draggable={false} className="h-[72%] w-[72%] object-contain" />
                </div>
            </div>

            <RingHalves near gradientId={gradientId} />

            {/* Logos riding the rings */}
            {layout.map((entry, i) => {
                const { name, Icon, color } = entry.item;
                return (
                    <span key={name} ref={(el) => { itemRefs.current[i] = el; }} style={placement(entry, 0)} className="group absolute">
                        <span className="flex h-11 w-11 sm:h-[3.25rem] sm:w-[3.25rem] items-center justify-center rounded-full bg-white shadow-xl shadow-slate-950/50 ring-2 ring-sky-200/60 transition-transform duration-300 group-hover:scale-110">
                            <Icon className="h-6 w-6 sm:h-7 sm:w-7" style={{ color }} />
                        </span>
                        <span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900/90 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                            {quiet(name)}
                        </span>
                    </span>
                );
            })}
        </div>
    );
};

export default PlanetOrbit;
