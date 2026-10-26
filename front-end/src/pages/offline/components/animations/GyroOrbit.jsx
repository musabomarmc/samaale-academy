import { quiet } from "../../../../i18n/online.js";
import LogoMark from "../../../../../public/brand/logo-mark.png";

// A gyroscope: three glowing rings tumbling in 3D around the academy emblem, with the items floating
// at the corners, linked to the centre by flowing lines (home page, closing invitation).
const RINGS = [
    { tilt: "68deg", turn: "0deg", duration: 9, color: "#38bdf8" },
    { tilt: "68deg", turn: "60deg", duration: 12, color: "#34d399" },
    { tilt: "68deg", turn: "-60deg", duration: 15, color: "#a5b4fc" }
];

// Corner positions (percent) for up to four items
const SPOTS = [[14, 16], [86, 22], [84, 82], [16, 78]];

const GyroOrbit = ({ items, label, className = "" }) => (
    <div role="img" aria-label={label} className={`motion-safe-anim relative mx-auto aspect-square w-full max-w-sm select-none ${className}`}>
        <div aria-hidden className="absolute inset-[20%] rounded-full bg-sky-500/30 blur-3xl" />

        {/* Links from the centre to each item */}
        <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
            {items.slice(0, 4).map((item, i) => (
                <line key={item.name} x1="50" y1="50" x2={SPOTS[i][0]} y2={SPOTS[i][1]} stroke="#7dd3fc" strokeOpacity="0.55" strokeWidth="0.5"
                    strokeDasharray="2 4" style={{ animation: `circuit-flow ${10 + i * 2}s linear infinite reverse` }} />
            ))}
        </svg>

        {/* Tumbling rings */}
        <div aria-hidden className="absolute inset-[16%] [perspective:700px]">
            {RINGS.map((ring) => (
                <div key={ring.turn} className="absolute inset-0 rounded-full border-2 [transform-style:preserve-3d]"
                    style={{
                        "--tilt": ring.tilt, "--turn": ring.turn,
                        borderColor: ring.color,
                        boxShadow: `0 0 18px ${ring.color}66, inset 0 0 18px ${ring.color}40`,
                        transform: `rotateZ(${ring.turn}) rotateX(${ring.tilt})`,
                        animation: `gyro-spin ${ring.duration}s linear infinite`
                    }}>
                    <span className="absolute left-1/2 -top-1.5 h-3 w-3 -translate-x-1/2 rounded-full bg-white" style={{ boxShadow: `0 0 12px 3px ${ring.color}` }} />
                </div>
            ))}
        </div>

        {/* Emblem */}
        <div className="absolute left-1/2 top-1/2 flex h-[28%] w-[28%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-[0_0_50px_rgba(56,189,248,0.55)]">
            <img src={LogoMark} alt="" draggable={false} className="h-[70%] w-[70%] object-contain" />
        </div>

        {/* Floating items */}
        {items.slice(0, 4).map(({ name, node }, i) => (
            <span key={name} className="group absolute" style={{ left: `${SPOTS[i][0]}%`, top: `${SPOTS[i][1]}%`, translate: "-50% -50%" }}>
                <span className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-white shadow-xl shadow-slate-950/50 ring-1 ring-white/60 transition-transform duration-300 group-hover:scale-110"
                    style={{ animation: `float-y ${4.5 + i * 0.6}s ease-in-out ${i * 0.5}s infinite` }}>
                    {node}
                </span>
                <span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900/90 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                    {quiet(name)}
                </span>
            </span>
        ))}
    </div>
);

export default GyroOrbit;
