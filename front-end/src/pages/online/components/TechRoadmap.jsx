import { useEffect, useId, useRef, useState } from "react";
import { Flag, Map, Sparkles } from "lucide-react";
import { useT } from "../../../i18n/online.js";

// A course roadmap drawn as a winding road, from the course's own steps.
// Wide screens: a dark road snakes down the panel in U-turns, two stops per row, from a START circle to a FINISH
// circle; every step is a numbered circle on the road with its title and description beneath. Motion: the road
// draws itself in, the lane lines flow in the direction of travel, a light drives from Start to Finish, the stops
// pop in one after another, the arrows blink and the dotted arcs drift; the current stop's ring pulses.
// Phones: the same road runs straight down the left side.
// Everything stops for people who ask their device for less motion (.motion-safe-anim, prefers-reduced-motion).

const W = 1200, TOP = 130, ROW = 250, BOTTOM = 215, XL = 205, XR = 995, TURN = ROW / 2;
const STOPS = [475, 765];        // where the two stops of a left-to-right row sit
const ROAD = 50;                 // road width

// Stop colours, as in a rainbow from green to red
const COLORS = [
    ["#a3e635", "#65a30d"], ["#34d399", "#059669"], ["#22d3ee", "#0891b2"], ["#2dd4bf", "#0f766e"], ["#38bdf8", "#0284c7"],
    ["#60a5fa", "#1d4ed8"], ["#3b5bdb", "#1e3a8a"], ["#a78bfa", "#6d28d9"], ["#d946ef", "#a21caf"], ["#fb7185", "#be123c"]
];
const colorOf = (i, n) => COLORS[n <= COLORS.length ? Math.round((i / Math.max(n - 1, 1)) * (COLORS.length - 1)) : i % COLORS.length];
const START = ["#bef264", "#65a30d"], FINISH = ["#fb7185", "#e11d48"];

// The road through all the stops
const layout = (n) => {
    const rows = Math.max(1, Math.ceil(n / 2));
    const yOf = (r) => TOP + r * ROW;
    const points = Array.from({ length: n }, (_, i) => {
        const r = Math.floor(i / 2), c = i % 2;
        return [n === 1 ? W / 2 : r % 2 ? STOPS[1 - c] : STOPS[c], yOf(r)];
    });
    let d = `M ${XL} ${yOf(0)}`;
    const turns = [];
    for (let r = 0; r < rows; r++) {
        const end = r % 2 ? XL : XR;
        d += ` L ${end} ${yOf(r)}`;
        if (r < rows - 1) {
            const sweep = r % 2 ? 0 : 1;
            d += ` A ${TURN} ${TURN} 0 0 ${sweep} ${end} ${yOf(r + 1)}`;
            turns.push({ x: end, y1: yOf(r), y2: yOf(r + 1), sweep });
        }
    }
    const finish = [(rows - 1) % 2 ? XL : XR, yOf(rows - 1)];
    return { points, d, turns, rows, finish, height: yOf(rows - 1) + BOTTOM };
};

// Starts the animation once the roadmap is on screen
const useInView = () => {
    const ref = useRef(null);
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el || typeof IntersectionObserver === "undefined") { setInView(true); return; }
        const io = new IntersectionObserver(([e]) => e.isIntersecting && (setInView(true), io.disconnect()), { threshold: 0.15 });
        io.observe(el);
        return () => io.disconnect();
    }, []);
    return [ref, inView];
};

// A numbered stop: white rim, coloured disc, small "STEP" label over the number
const Stop = ({ number, colors, active, label, big = true }) => (
    <span className="relative block h-full w-full">
        {active && <span aria-hidden className="absolute inset-0 rounded-full border-[3px]" style={{ borderColor: colors[0], animation: "roadmap-ring 1.6s ease-out infinite" }} />}
        <span className={`relative flex h-full w-full items-center justify-center rounded-full bg-white shadow-[0_8px_22px_rgba(15,23,42,.28)] transition duration-500 dark:bg-slate-100 ${active ? "scale-110" : ""}`}
            style={{ padding: "9%" }}>
            <span className="flex h-full w-full flex-col items-center justify-center rounded-full text-white"
                style={{ background: `linear-gradient(145deg, ${colors[0]}, ${colors[1]})`, boxShadow: "inset 0 -4px 10px rgba(0,0,0,.18)" }}>
                <span className="font-bold uppercase leading-none tracking-[0.12em] opacity-90" style={{ fontSize: big ? "max(7px, 0.75cqw)" : "7px" }}>{label}</span>
                <span className="font-black leading-none drop-shadow-sm" style={{ fontSize: big ? "max(18px, 3.3cqw)" : "22px", marginTop: big ? "0.25cqw" : 2 }}>{number}</span>
            </span>
        </span>
    </span>
);

// START / FINISH
const Gate = ({ text, colors, big = true, icon = null }) => (
    <span className="flex h-full w-full items-center justify-center rounded-full bg-white shadow-[0_10px_26px_rgba(15,23,42,.3)] dark:bg-slate-100" style={{ padding: "8%" }}>
        <span className="flex h-full w-full items-center justify-center gap-1 rounded-full font-black uppercase tracking-wide text-white"
            style={{ background: `linear-gradient(145deg, ${colors[0]}, ${colors[1]})`, fontSize: big ? "max(10px, 1.55cqw)" : "10px" }}>
            {icon}{text}
        </span>
    </span>
);

const TechRoadmap = ({ steps = [], title, className = "" }) => {
    const t = useT();
    const id = useId().replace(/:/g, "");
    const [ref, inView] = useInView();
    const [active, setActive] = useState(0);
    const [hovered, setHovered] = useState(null);
    const list = steps.filter((s) => s?.title?.trim());
    const n = list.length;

    // The stops light up one after another, like the car passing them
    useEffect(() => {
        if (!inView || n < 2) return;
        const timer = setInterval(() => setActive((a) => (a + 1) % n), 1800);
        return () => clearInterval(timer);
    }, [inView, n]);

    if (!n) return null;
    const { points, d, turns, rows, finish, height } = layout(n);
    const lit = hovered ?? active;
    const pctX = (v) => `${(v / W) * 100}%`;
    const pctY = (v) => `${(v / height) * 100}%`;
    const stopLabel = t("Step");

    return (
        <section ref={ref} aria-label={title || t("Course roadmap")}
            className={`motion-safe-anim relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-50 via-white to-sky-50/60 text-slate-900 ring-1 ring-slate-200 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 dark:text-white dark:ring-white/10 ${className}`}>
            {/* a faint dotted world map behind the road */}
            <div aria-hidden className="pointer-events-none absolute inset-0 text-slate-300 dark:text-slate-700"
                style={{
                    backgroundImage: "radial-gradient(currentColor 1.3px, transparent 1.6px)", backgroundSize: "13px 13px",
                    maskImage: "radial-gradient(ellipse 15% 22% at 18% 30%, #000 60%, transparent 62%), radial-gradient(ellipse 9% 20% at 28% 68%, #000 60%, transparent 62%), radial-gradient(ellipse 10% 14% at 50% 26%, #000 60%, transparent 62%), radial-gradient(ellipse 9% 22% at 53% 60%, #000 60%, transparent 62%), radial-gradient(ellipse 20% 20% at 74% 32%, #000 60%, transparent 62%), radial-gradient(ellipse 8% 9% at 86% 74%, #000 60%, transparent 62%)",
                    WebkitMaskImage: "radial-gradient(ellipse 15% 22% at 18% 30%, #000 60%, transparent 62%), radial-gradient(ellipse 9% 20% at 28% 68%, #000 60%, transparent 62%), radial-gradient(ellipse 10% 14% at 50% 26%, #000 60%, transparent 62%), radial-gradient(ellipse 9% 22% at 53% 60%, #000 60%, transparent 62%), radial-gradient(ellipse 20% 20% at 74% 32%, #000 60%, transparent 62%), radial-gradient(ellipse 8% 9% at 86% 74%, #000 60%, transparent 62%)",
                    opacity: 0.45
                }} />

            <div className="relative flex items-center justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-6">
                <p className="flex items-center gap-2 text-sm font-bold sm:text-base"><Map className="h-5 w-5 text-sky-500 dark:text-sky-300" /> {title || t("Course roadmap")}</p>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200 dark:bg-white/10 dark:text-sky-100 dark:ring-white/15">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" /> {n === 1 ? t("1 step") : t("{{n}} steps", { n })}</span>
            </div>

            {/* Wide screens: the winding road */}
            <div className="relative hidden md:block" style={{ aspectRatio: `${W} / ${height}`, containerType: "inline-size" }}>
                <svg viewBox={`0 0 ${W} ${height}`} aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
                    <defs>
                        <filter id={`${id}-glow`} x="-100%" y="-100%" width="300%" height="300%">
                            <feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
                        </filter>
                        <filter id={`${id}-shadow`} x="-10%" y="-10%" width="120%" height="130%">
                            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#0f172a" floodOpacity="0.25" />
                        </filter>
                    </defs>

                    {/* dotted arcs outside each U-turn, drifting */}
                    {turns.map((turn, i) => (
                        <path key={i} d={`M ${turn.x} ${turn.y1 - 44} A ${TURN + 44} ${TURN + 44} 0 0 ${turn.sweep} ${turn.x} ${turn.y2 + 44}`}
                            fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.1 13" className="stroke-slate-400 dark:stroke-slate-500"
                            style={{ opacity: inView ? 1 : 0, transition: "opacity .8s ease 1.6s", animation: "roadmap-dots 1.4s linear infinite" }} />
                    ))}

                    {/* the road: asphalt drawing itself in, then the flowing lane lines */}
                    <g filter={`url(#${id}-shadow)`}>
                        <path d={d} fill="none" strokeWidth={ROAD + 6} strokeLinejoin="round" className="stroke-[#1f2329] dark:stroke-slate-600"
                            pathLength="1" strokeDasharray="1" strokeDashoffset={inView ? 0 : 1} style={{ transition: "stroke-dashoffset 2.2s cubic-bezier(.65,0,.35,1)" }} />
                        <path id={`${id}-road`} d={d} fill="none" strokeWidth={ROAD} strokeLinejoin="round" className="stroke-[#2f343c] dark:stroke-[#0b1120]"
                            pathLength="1" strokeDasharray="1" strokeDashoffset={inView ? 0 : 1} style={{ transition: "stroke-dashoffset 2.2s cubic-bezier(.65,0,.35,1)" }} />
                    </g>
                    <path d={d} fill="none" stroke="#fff" strokeWidth="3.5" strokeDasharray="22 12" strokeLinecap="butt"
                        style={{ opacity: inView ? 0.95 : 0, transition: "opacity .7s ease 1.8s", animation: "roadmap-flow 1.6s linear infinite" }} />

                    {/* direction arrows on each row, blinking one after another */}
                    {Array.from({ length: rows }, (_, r) => {
                        const right = r % 2 === 0;
                        const y = TOP + r * ROW - 58;
                        const x0 = right ? XL + (r === 0 ? 95 : 40) : XR - 40;
                        const color = right ? "#14b8a6" : "#f59e0b";
                        return (
                            <g key={r} style={{ opacity: inView ? 1 : 0, transition: `opacity .6s ease ${1.2 + r * 0.2}s` }}>
                                {[0, 1, 2, 3].map((k) => {
                                    const x = right ? x0 + k * 22 : x0 - k * 22;
                                    return (
                                        <polygon key={k} points={right ? `${x},${y - 8} ${x + 12},${y} ${x},${y + 8}` : `${x},${y - 8} ${x - 12},${y} ${x},${y + 8}`} fill={color}
                                            style={{ transformBox: "fill-box", "--nudge": right ? "4px" : "-4px", animation: `roadmap-chevron 1.6s ease-in-out ${k * 0.2}s infinite` }} />
                                    );
                                })}
                            </g>
                        );
                    })}

                    {/* the light driving from Start to Finish */}
                    {inView && (
                        <circle r="10" fill="#fef9c3" filter={`url(#${id}-glow)`}>
                            <animateMotion dur={`${Math.max(8, n * 1.8)}s`} begin="2.4s" repeatCount="indefinite" rotate="auto">
                                <mpath href={`#${id}-road`} />
                            </animateMotion>
                        </circle>
                    )}
                </svg>

                {/* START and FINISH */}
                <span className="absolute" style={{ left: pctX(XL), top: pctY(TOP), width: pctX(132), aspectRatio: "1", transform: "translate(-50%, -50%)", opacity: inView ? 1 : 0, transition: "opacity .5s ease .2s" }}>
                    <Gate text={t("Start")} colors={START} />
                </span>
                <span className="absolute" style={{ left: pctX(finish[0]), top: pctY(finish[1]), width: pctX(132), aspectRatio: "1", transform: "translate(-50%, -50%)", opacity: inView ? 1 : 0, transition: "opacity .5s ease 2s" }}>
                    <Gate text={t("Finish")} colors={FINISH} />
                </span>

                {/* the numbered stops, each with its title and description beneath */}
                {points.map(([x, y], i) => {
                    const step = list[i];
                    const delay = 0.7 + i * 0.22;
                    return (
                        <div key={i} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}>
                            <span className="absolute z-10" style={{
                                left: pctX(x), top: pctY(y), width: pctX(112), aspectRatio: "1",
                                transform: "translate(-50%, -50%)", opacity: inView ? 1 : 0,
                                animation: inView ? `roadmap-pop .55s cubic-bezier(.34,1.56,.64,1) ${delay}s both` : "none"
                            }}>
                                <Stop number={i + 1} colors={colorOf(i, n)} active={lit === i} label={stopLabel} />
                            </span>
                            <div className="absolute text-center" style={{
                                left: pctX(x), top: pctY(y + 66), width: pctX(280), transform: `translate(-50%, ${inView ? 0 : 10}px)`,
                                opacity: inView ? 1 : 0, transition: `opacity .6s ease ${delay + 0.2}s, transform .6s ease ${delay + 0.2}s`
                            }}>
                                <p className={`font-extrabold leading-snug transition-colors ${lit === i ? "text-(--c2) dark:text-(--c1)" : "text-slate-800 dark:text-white"}`}
                                    style={{ fontSize: "max(12px, 1.45cqw)", "--c1": colorOf(i, n)[0], "--c2": colorOf(i, n)[1] }}>{step.title}</p>
                                {step.description && <p className="mt-1 line-clamp-2 leading-relaxed text-slate-500 dark:text-slate-400" style={{ fontSize: "max(11px, 1.1cqw)" }}>{step.description}</p>}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Phones: the road runs straight down */}
            <ol className="relative px-4 pb-6 pt-5 md:hidden">
                <span aria-hidden className="absolute bottom-8 left-[29px] top-8 w-8 rounded-full bg-[#2f343c] shadow-inner dark:bg-black/70 dark:ring-1 dark:ring-slate-600">
                    <span className="absolute inset-y-2 left-1/2 w-[3px] -translate-x-1/2"
                        style={{ backgroundImage: "repeating-linear-gradient(to bottom, #fff 0 18px, transparent 18px 34px)", animation: "roadmap-lane 1.2s linear infinite" }} />
                </span>
                <li aria-hidden className="relative mb-4 flex items-center gap-3">
                    <span className="block h-[58px] w-[58px] flex-shrink-0"><Gate text={t("Start")} colors={START} big={false} /></span>
                </li>
                {list.map((step, i) => (
                    <li key={i} className="relative flex items-start gap-3 pb-5"
                        style={{ opacity: inView ? 1 : 0, transform: inView ? "none" : "translateX(-10px)", transition: `opacity .5s ease ${0.2 + i * 0.15}s, transform .5s ease ${0.2 + i * 0.15}s` }}>
                        <span className="block h-[58px] w-[58px] flex-shrink-0"><Stop number={i + 1} colors={colorOf(i, n)} active={lit === i} label={stopLabel} big={false} /></span>
                        <div className="min-w-0 flex-1 rounded-2xl bg-white/80 px-3.5 py-2.5 shadow-sm ring-1 ring-slate-200 dark:bg-white/[0.04] dark:ring-white/10">
                            <p className={`text-sm font-extrabold ${lit === i ? "text-(--c2) dark:text-(--c1)" : ""}`} style={{ "--c1": colorOf(i, n)[0], "--c2": colorOf(i, n)[1] }}>{step.title}</p>
                            {step.description && <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{step.description}</p>}
                        </div>
                    </li>
                ))}
                <li aria-hidden className="relative flex items-center gap-3">
                    <span className="block h-[58px] w-[58px] flex-shrink-0"><Gate text={t("Finish")} colors={FINISH} big={false} icon={<Flag className="h-2.5 w-2.5" />} /></span>
                </li>
            </ol>
            <p className="sr-only">{list.map((s, i) => `${i + 1}. ${s.title}${s.description ? `: ${s.description}` : ""}`).join(" ")}</p>
        </section>
    );
};

export default TechRoadmap;
