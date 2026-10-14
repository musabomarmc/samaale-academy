// A network of people connected to a central mentor, with pulses travelling between them (Instructors page)
const CENTER = [300, 200];
const NODES = [[110, 90], [210, 60], [400, 70], [500, 110], [530, 230], [470, 330], [320, 350], [170, 330], [80, 230], [150, 180], [450, 190], [300, 90]];
const EDGES = [[0, 1], [1, 11], [11, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 0], [9, 0], [10, 4]];

const Person = ({ x, y, r = 16, delay }) => (
    <g style={{ animation: `circuit-pulse 3s ease-in-out ${delay}s infinite` }}>
        <circle cx={x} cy={y} r={r} fill="#0b1220" stroke="#7dd3fc" strokeWidth="2.5" />
        <circle cx={x} cy={y - r * 0.25} r={r * 0.3} fill="#e0f2fe" />
        <path d={`M${x - r * 0.5} ${y + r * 0.55} a${r * 0.5} ${r * 0.42} 0 0 1 ${r} 0`} fill="#e0f2fe" />
    </g>
);

const NetworkAnimation = ({ className = "" }) => (
    <svg viewBox="0 0 600 400" role="img" aria-label="Animated network of learners connected to a teacher" className={`motion-safe-anim w-full h-auto ${className}`}>
        <defs>
            <filter id="net-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <radialGradient id="net-halo"><stop offset="0%" stopColor="#34d399" stopOpacity="0.5" /><stop offset="100%" stopColor="#34d399" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx={CENTER[0]} cy={CENTER[1]} r="140" fill="url(#net-halo)" style={{ animation: "chip-glow 4s ease-in-out infinite" }} />

        <g stroke="#93c5fd" strokeOpacity="0.25" strokeWidth="1.5" fill="none">
            {EDGES.map(([a, b]) => <line key={`${a}-${b}`} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} />)}
            {NODES.map(([x, y]) => <line key={`c-${x}-${y}`} x1={CENTER[0]} y1={CENTER[1]} x2={x} y2={y} strokeOpacity="0.35" />)}
        </g>
        {/* Knowledge flowing out from the mentor */}
        <g fill="none" strokeLinecap="round" strokeWidth="3" filter="url(#net-glow)">
            {NODES.map(([x, y], i) => (
                <path key={`p-${x}-${y}`} d={`M${CENTER[0]} ${CENTER[1]} L${x} ${y}`} stroke={i % 2 ? "#34d399" : "#38bdf8"} strokeDasharray="12 228"
                    style={{ animation: `circuit-flow 3s linear ${i * 0.25}s infinite` }} />
            ))}
        </g>
        {NODES.map(([x, y], i) => <Person key={`n-${x}-${y}`} x={x} y={y} delay={i * 0.25} />)}

        <circle cx={CENTER[0]} cy={CENTER[1]} r="38" fill="#0b1220" stroke="#34d399" strokeWidth="4" filter="url(#net-glow)" />
        <circle cx={CENTER[0]} cy={CENTER[1] - 9} r="11" fill="#d1fae5" />
        <path d={`M${CENTER[0] - 19} ${CENTER[1] + 22} a19 15 0 0 1 38 0`} fill="#d1fae5" />
        <path d={`M${CENTER[0] - 16} ${CENTER[1] - 24} l16 -8 l16 8 l-16 8 z`} fill="#34d399" />
    </svg>
);

export default NetworkAnimation;
