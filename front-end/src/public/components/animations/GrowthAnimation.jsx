// A seedling that grows from a book while progress bars rise (Pricing page)
const CYCLE = "7s";

const GrowthAnimation = ({ className = "" }) => (
    <svg viewBox="0 0 600 400" role="img" aria-label="Animated seedling growing from an open book" className={`motion-safe-anim w-full h-auto ${className}`}>
        <defs>
            <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#86efac" /><stop offset="100%" stopColor="#16a34a" /></linearGradient>
            <linearGradient id="bar" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stopColor="#2563eb" /><stop offset="100%" stopColor="#38bdf8" /></linearGradient>
            <radialGradient id="sun"><stop offset="0%" stopColor="#fde68a" stopOpacity="0.9" /><stop offset="100%" stopColor="#fde68a" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx="300" cy="150" r="140" fill="url(#sun)" style={{ animation: "chip-glow 5s ease-in-out infinite" }} />

        {/* Rising bars: growth over time */}
        {[[90, 70], [140, 110], [190, 150], [410, 150], [460, 110], [510, 70]].map(([x, h], i) => (
            <rect key={x} x={x - 16} y={320 - h} width="32" height={h} rx="8" fill="url(#bar)" opacity="0.85"
                style={{ transformBox: "fill-box", transformOrigin: "bottom", animation: `bar-rise ${CYCLE} ease-out ${i * 0.15}s infinite` }} />
        ))}

        {/* Open book */}
        <path d="M300 330 C250 305 200 300 160 310 V348 C200 338 250 342 300 362 Z" fill="#1d4ed8" />
        <path d="M300 330 C350 305 400 300 440 310 V348 C400 338 350 342 300 362 Z" fill="#2563eb" />
        <path d="M300 330 V362" stroke="#bfdbfe" strokeWidth="2" />

        {/* Stem draws upward, then the leaves open */}
        <path d="M300 332 C300 290 294 250 300 200 C304 170 300 140 300 118" fill="none" stroke="#16a34a" strokeWidth="7" strokeLinecap="round"
            strokeDasharray="300" style={{ animation: `grow-draw ${CYCLE} ease-out infinite` }} />
        {[
            ["M300 230 C270 220 245 196 240 165 C272 170 294 196 300 230 Z", "300px 230px", 0.4],
            ["M300 205 C330 195 355 170 360 140 C328 146 306 172 300 205 Z", "300px 205px", 0.6],
            ["M300 160 C282 150 270 130 270 110 C290 116 300 134 300 160 Z", "300px 160px", 0.8],
            ["M300 140 C318 130 330 110 330 92 C310 98 300 116 300 140 Z", "300px 140px", 1]
        ].map(([d, origin, delay]) => (
            <path key={d} d={d} fill="url(#leaf)" style={{ transformOrigin: origin, animation: `leaf-pop ${CYCLE} ease-out ${delay}s infinite` }} />
        ))}
    </svg>
);

export default GrowthAnimation;
