import {
    Atom, Blocks, Braces, Code2, Database, FileCode2, FlaskConical, GitBranch, LayoutTemplate, Lock, Palette,
    Plug, Rocket, Route, Server, ShieldCheck, Smartphone, Trophy, Workflow, Zap
} from "lucide-react";

// Technology icons and neon colours shared by the course roadmap and the course cards
// An icon for each step, from words in its title
export const ICONS = [
    [/html|markup|page/i, FileCode2], [/css|style|design|tailwind/i, Palette], [/node|server|backend|express/i, Server],
    [/javascript|\bjs\b|logic|loop|function/i, Braces], [/react native|mobile|expo|android|ios/i, Smartphone], [/react|component|jsx|hook|props/i, Atom],
    [/mongo|database|data|sql|crud|quer/i, Database], [/git|github|version|branch/i, GitBranch], [/api|http|fetch|async/i, Plug],
    [/route|navigation|routing/i, Route], [/auth|security|password|jwt/i, ShieldCheck], [/test/i, FlaskConical],
    [/deploy|launch|publish|production/i, Rocket], [/project|final|full stack|capstone/i, Trophy], [/layout|flex|grid|responsive/i, LayoutTemplate],
    [/module|core|fundamental|basic|start/i, Blocks], [/collab|team|review/i, Workflow], [/modern|advanced/i, Zap], [/lock|private/i, Lock]
];
export const iconFor = (title = "") => ICONS.find(([re]) => re.test(title))?.[1] || Code2;

// A neon colour per step
export const TONES = [
    { from: "#38bdf8", to: "#6366f1" }, { from: "#34d399", to: "#06b6d4" }, { from: "#a78bfa", to: "#ec4899" }, { from: "#fbbf24", to: "#f97316" },
    { from: "#2dd4bf", to: "#22c55e" }, { from: "#f472b6", to: "#8b5cf6" }, { from: "#60a5fa", to: "#22d3ee" }, { from: "#fb7185", to: "#f59e0b" }
];

// A colour for a course, the same every time (from its title)
export const toneFor = (text = "") => TONES[[...text].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7) % TONES.length];
