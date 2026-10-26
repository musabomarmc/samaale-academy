import { useT } from "../../../i18n/online.js";
// Animated "AI chip on a circuit brain" — light pulses run along the traces into the chip.
// Pure SVG + CSS (index.css: circuit-flow, circuit-pulse, chip-glow); motion stops for reduced-motion users.

// Connectors from the chip (x 230–370, y 130–270) to their end nodes
const CONNECTORS = [
    { d: "M265 130 V100 H245 V82", node: [245, 72] },
    { d: "M300 130 V72", node: [300, 62] },
    { d: "M335 130 V100 H355 V82", node: [355, 72] },
    { d: "M265 270 V300 H245 V318", node: [245, 328] },
    { d: "M300 270 V328", node: [300, 338] },
    { d: "M335 270 V300 H355 V318", node: [355, 328] },
    { d: "M230 165 H200 V145 H182", node: [172, 145] },
    { d: "M230 200 H172", node: [162, 200] },
    { d: "M230 235 H200 V255 H182", node: [172, 255] },
    { d: "M370 165 H400 V145 H418", node: [428, 145] },
    { d: "M370 200 H428", node: [438, 200] },
    { d: "M370 235 H400 V255 H418", node: [428, 255] }
];

// Faint background traces shaped roughly like a brain
const TRACES = [
    "M300 40 C240 40 190 55 160 85 H120 V110", "M300 40 C360 40 410 55 440 85 H480 V110",
    "M150 100 C110 120 90 160 95 200 H60", "M450 100 C490 120 510 160 505 200 H540",
    "M95 210 C95 250 115 290 150 315 H110 V340", "M505 210 C505 250 485 290 450 315 H490 V340",
    "M150 320 C190 350 240 362 300 362", "M450 320 C410 350 360 362 300 362",
    "M200 70 V45 H170", "M400 70 V45 H430", "M120 150 H80 V130", "M480 150 H520 V130",
    "M120 255 H75 V275", "M480 255 H525 V275", "M210 345 V375 H180", "M390 345 V375 H420",
    "M140 200 H110 V175 H85", "M460 200 H490 V225 H515"
];
const TRACE_ENDS = [[120, 110], [480, 110], [60, 200], [540, 200], [110, 340], [490, 340], [170, 45], [430, 45], [80, 130], [520, 130], [75, 275], [525, 275], [180, 375], [420, 375], [85, 175], [515, 225]];

const CircuitAnimation = ({ className = "", label = "AI" }) => {
    const t = useT();

    return (
        <svg viewBox="0 0 600 400" role="img" aria-label={t("Animated AI circuit")} className={`motion-safe-anim w-full h-auto ${className}`}>
            <defs>
                <linearGradient id="chip-stroke" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#4ade80" />
                </linearGradient>
                <radialGradient id="chip-halo">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </radialGradient>
                <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
            </defs>

            {/* Background circuit "brain" */}
            <g fill="none" stroke="#93c5fd" strokeOpacity="0.18" strokeWidth="1.5">
                {TRACES.map((d) => <path key={d} d={d} />)}
            </g>
            <g fill="#93c5fd" fillOpacity="0.25">
                {TRACE_ENDS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" />)}
            </g>
            {/* Slow pulses on the background traces */}
            <g fill="none" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" filter="url(#glow)">
                {TRACES.map((d, i) => (
                    <path key={d} d={d} strokeDasharray="10 230" style={{ animation: `circuit-flow ${5 + (i % 5)}s linear ${i * 0.4}s infinite` }} opacity="0.7" />
                ))}
            </g>

            {/* Halo behind the chip */}
            <circle cx="300" cy="200" r="150" fill="url(#chip-halo)" style={{ animation: "chip-glow 3.5s ease-in-out infinite" }} />

            {/* Connectors with travelling light */}
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {CONNECTORS.map(({ d }) => <path key={d} d={d} stroke="#e2e8f0" strokeWidth="4" />)}
                {CONNECTORS.map(({ d }, i) => (
                    <path key={`${d}-flow`} d={d} stroke={i % 3 === 1 ? "#4ade80" : "#38bdf8"} strokeWidth="4" strokeDasharray="14 226" filter="url(#glow)"
                        style={{ animation: `circuit-flow 2.4s linear ${i * 0.2}s infinite reverse` }} />
                ))}
            </g>
            <g fill="#0b1220" stroke="#e2e8f0" strokeWidth="4">
                {CONNECTORS.map(({ node: [x, y] }, i) => (
                    <circle key={`${x}-${y}`} cx={x} cy={y} r="10" style={{ animation: `circuit-pulse 2.4s ease-in-out ${i * 0.2}s infinite` }} />
                ))}
            </g>

            {/* The chip */}
            <rect x="230" y="130" width="140" height="140" rx="22" fill="#0b1220" stroke="url(#chip-stroke)" strokeWidth="5" filter="url(#glow)" />
            <rect x="248" y="148" width="104" height="104" rx="14" fill="none" stroke="#e2e8f0" strokeOpacity="0.25" strokeWidth="1.5" />
            <text x="300" y="217" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight="800" fontSize="46" fill="#f8fafc" letterSpacing="2">
                {t(label)}
            </text>
        </svg>
    );
};

export default CircuitAnimation;
