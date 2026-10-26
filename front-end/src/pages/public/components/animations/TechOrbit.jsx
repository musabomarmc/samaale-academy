import { quiet } from "../../../../i18n/online.js";
import { useCallback, useId, useMemo, useRef } from "react";
import { SiJavascript, SiReact, SiNodedotjs, SiExpress, SiMongodb, SiHtml5, SiCss, SiTailwindcss, SiGit } from "react-icons/si";
import LogoMark from "../../../../../public/brand/logo-mark.png";
import { layOut, orbitPosition, useOrbitClock } from "../../../../components/animations/orbitEngine.js";

// The technologies our faculty teach (the default set of logos)
const TECH = [
    { name: "JavaScript", Icon: SiJavascript, color: "#e9b800" },
    { name: "React", Icon: SiReact, color: "#149eca" },
    { name: "Node.js", Icon: SiNodedotjs, color: "#539e43" },
    { name: "Express", Icon: SiExpress, color: "#111827" },
    { name: "MongoDB", Icon: SiMongodb, color: "#00a35c" },
    { name: "HTML5", Icon: SiHtml5, color: "#e34f26" },
    { name: "CSS", Icon: SiCss, color: "#663399" },
    { name: "Tailwind CSS", Icon: SiTailwindcss, color: "#0ea5e9" },
    { name: "Git", Icon: SiGit, color: "#f05032" }
];

// Three tilted orbits, like an atom. Sizes are percentages of the square; speed is radians per second
// (negative = the other way round); `count` is how many items ride on that orbit, taken in order.
const ATOM_ORBITS = [
    { tilt: -28, rx: 46, ry: 16, speed: 0.24, count: 3, offset: 0 },
    { tilt: 32, rx: 46, ry: 16, speed: -0.19, count: 3, offset: 1 },
    { tilt: 90, rx: 44, ry: 15, speed: 0.15, count: 3, offset: 2 }
];

// Style for an item at a given moment: items on the far side shrink, fade and pass behind the centre
const placement = (entry, clock) => {
    const { x, y, depth } = orbitPosition(entry, clock);
    return {
        left: `${x}%`,
        top: `${y}%`,
        transform: `translate(-50%, -50%) scale(${0.72 + 0.28 * depth})`,
        opacity: 0.45 + 0.55 * depth,
        zIndex: depth > 0.5 ? 30 : 10
    };
};

const THEMES = {
    dark: { ring: "rgba(186,230,253,0.18)", stars: "bg-[radial-gradient(circle_at_1px_1px,rgba(186,230,253,0.6)_1px,transparent_0)]", halo: "bg-sky-500/25" },
    light: { ring: "rgba(37,99,235,0.18)", stars: "bg-[radial-gradient(circle_at_1px_1px,rgba(37,99,235,0.35)_1px,transparent_0)]", halo: "bg-sky-400/20" }
};

/**
 * Items travelling on tilted orbits around a glowing centrepiece. Items on the far side of an orbit
 * shrink, fade and pass behind the centre, which gives the scene its depth. Hovering slows it down.
 *   items    [{ name, Icon?, color?, node? }]  (node = custom content instead of an icon)
 *   orbits   [{ tilt, rx, ry, speed, count, offset? }]
 *   center   content of the centre disc (defaults to the academy emblem)
 *   theme    "dark" | "light" (the background it sits on)
 *   compact  smaller item chips
 */
const TechOrbit = ({ items = TECH, orbits = ATOM_ORBITS, center, theme = "dark", compact = false, label, className = "" }) => {
    const rootRef = useRef(null);
    const itemRefs = useRef([]);
    const slow = useRef(false);
    const colors = THEMES[theme] || THEMES.dark;
    const gradientId = `orbit-stroke-${useId().replace(/:/g, "")}`;

    const layout = useMemo(() => layOut(items, orbits), [items, orbits]);
    const place = useCallback((clock) => {
        layout.forEach((entry, i) => itemRefs.current[i] && Object.assign(itemRefs.current[i].style, placement(entry, clock)));
    }, [layout]);
    useOrbitClock(rootRef, slow, place);

    const chip = compact ? "h-10 w-10 sm:h-12 sm:w-12" : "h-11 w-11 sm:h-14 sm:w-14";
    const icon = compact ? "h-5 w-5 sm:h-6 sm:w-6" : "h-6 w-6 sm:h-7 sm:w-7";

    return (
        <div
            ref={rootRef}
            onPointerEnter={() => { slow.current = true; }}
            onPointerLeave={() => { slow.current = false; }}
            role="img"
            aria-label={label || `Technology orbit: ${layout.map((entry) => entry.item.name).join(", ")}`}
            className={`motion-safe-anim relative mx-auto aspect-square w-full max-w-lg select-none ${className}`}
        >
            {/* Halo and faint stars */}
            <div aria-hidden className={`absolute inset-[18%] rounded-full blur-3xl ${colors.halo}`} />
            <div aria-hidden className={`absolute inset-0 rounded-full opacity-40 bg-[size:22px_22px] [mask-image:radial-gradient(circle,black_30%,transparent_70%)] ${colors.stars}`} />

            {/* Orbit paths, with light flowing along them */}
            <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
                <defs>
                    <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="1">
                        <stop offset="0" stopColor="#38bdf8" />
                        <stop offset="1" stopColor="#34d399" />
                    </linearGradient>
                </defs>
                {orbits.map((orbit, i) => (
                    <g key={i} transform={`rotate(${orbit.tilt} 50 50)`}>
                        <ellipse cx="50" cy="50" rx={orbit.rx} ry={orbit.ry} fill="none" stroke={colors.ring} strokeWidth="0.35" />
                        <ellipse cx="50" cy="50" rx={orbit.rx} ry={orbit.ry} fill="none" stroke={`url(#${gradientId})`} strokeWidth="0.6" strokeLinecap="round"
                            strokeDasharray="6 34" style={{ animation: `circuit-flow ${18 + i * 6}s linear infinite${i % 2 ? " reverse" : ""}` }} />
                    </g>
                ))}
            </svg>

            {/* Centrepiece */}
            <div className="absolute left-1/2 top-1/2 z-20 h-[26%] w-[26%] -translate-x-1/2 -translate-y-1/2">
                <span aria-hidden className="absolute inset-0 rounded-full bg-sky-400/30 animate-ping [animation-duration:3s]" />
                <span aria-hidden className="absolute -inset-2 rounded-full blur-md"
                    style={{ background: "conic-gradient(from var(--border-angle), #38bdf8, #34d399, #6366f1, #38bdf8)", animation: "border-spin 6s linear infinite" }} />
                <div className="relative flex h-full w-full items-center justify-center rounded-full bg-white shadow-2xl shadow-sky-500/40">
                    {center || <img src={LogoMark} alt="" draggable={false} className="h-[70%] w-[70%] object-contain" />}
                </div>
            </div>

            {/* Items */}
            {layout.map((entry, i) => {
                const { name, Icon, color, node } = entry.item;
                return (
                    <span key={name} ref={(el) => { itemRefs.current[i] = el; }} style={placement(entry, 0)} className="group absolute">
                        <span className={`flex ${chip} items-center justify-center rounded-2xl bg-white shadow-xl ${theme === "light" ? "shadow-blue-900/15 ring-1 ring-gray-200" : "shadow-slate-950/40 ring-1 ring-white/60"} transition-transform duration-300 group-hover:scale-110`}>
                            {node || <Icon className={icon} style={{ color }} />}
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

export default TechOrbit;
