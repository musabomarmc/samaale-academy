import { useEffect, useState } from "react";

// A code editor that types itself out, pauses, then starts again (Courses page)
const LINES = [
    [["kw", "const "], ["var", "student"], ["op", " = "], ["kw", "new "], ["fn", "Learner"], ["op", "("], ["str", "\"You\""], ["op", ");"]],
    [],
    [["var", "student"], ["op", "."], ["fn", "learn"], ["op", "("], ["str", "\"JavaScript\""], ["op", ");"]],
    [["var", "student"], ["op", "."], ["fn", "learn"], ["op", "("], ["str", "\"React\""], ["op", ");"]],
    [["var", "student"], ["op", "."], ["fn", "build"], ["op", "("], ["str", "\"your first app\""], ["op", ");"]],
    [],
    [["cm", "// Knowledge for Tomorrow 🚀"]]
];
const COLORS = { kw: "text-violet-300", var: "text-sky-200", op: "text-slate-300", fn: "text-amber-200", str: "text-emerald-300", cm: "text-slate-400 italic" };
const TOTAL = LINES.reduce((sum, line) => sum + line.reduce((s, [, t]) => s + t.length, 0) + 1, 0);
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// What is visible after `typed` characters: per line, the typed pieces and whether the cursor is there
const layout = (typed) => {
    let remaining = Math.min(typed, TOTAL);
    let cursorPlaced = false;
    return LINES.map((line) => {
        const pieces = [];
        for (const [kind, text] of line) {
            if (remaining <= 0) break;
            pieces.push([kind, text.slice(0, remaining)]);
            remaining -= Math.min(text.length, remaining);
        }
        const finished = remaining > 0; // this line is complete and typing has moved on
        const cursor = !cursorPlaced && !finished;
        if (cursor) cursorPlaced = true;
        if (remaining > 0) remaining -= 1; // newline
        return { pieces, cursor };
    });
};

const CodeTyping = ({ className = "" }) => {
    const [typed, setTyped] = useState(() => (reducedMotion() ? TOTAL : 0));

    useEffect(() => {
        if (reducedMotion()) return;
        // One character every 55ms; hold the finished code ~2s, then retype
        const timer = setInterval(() => setTyped((n) => (n >= TOTAL + 40 ? 0 : n + 1)), 55);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className={`motion-safe-anim rounded-2xl overflow-hidden bg-slate-950 ring-1 ring-white/10 shadow-2xl shadow-blue-950/40 ${className}`}
            role="img" aria-label="Code being typed: a student learns JavaScript and React and builds their first app">
            <div className="flex items-center gap-2 px-4 py-3 bg-slate-900 border-b border-white/5">
                <span className="h-3 w-3 rounded-full bg-red-400" />
                <span className="h-3 w-3 rounded-full bg-amber-400" />
                <span className="h-3 w-3 rounded-full bg-emerald-400" />
                <span className="ml-3 text-xs text-slate-400 font-mono">my-journey.js</span>
            </div>
            <pre className="px-5 py-5 font-mono text-[13px] sm:text-sm leading-7 min-h-[15.5rem] overflow-hidden" aria-hidden>
                {layout(typed).map(({ pieces, cursor }, i) => (
                    <div key={i} className="flex">
                        <span className="w-7 select-none text-slate-600">{i + 1}</span>
                        <span>
                            {pieces.map(([kind, text], n) => <span key={n} className={COLORS[kind]}>{text}</span>)}
                            {cursor && <span className="inline-block w-2 h-4 -mb-0.5 bg-sky-300" style={{ animation: "caret-blink 1s step-end infinite" }} />}
                        </span>
                    </div>
                ))}
            </pre>
        </div>
    );
};

export default CodeTyping;
