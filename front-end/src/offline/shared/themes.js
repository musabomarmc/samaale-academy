// Every course uses the same layout (based on the React.js course) and only
// swaps these colors. They are exposed as CSS variables so Tailwind classes
// like `text-(--accent)` or `bg-(--solid)` work for any course.
//
//   accent / accentRgb  bright brand color used for glows on dark surfaces
//   accent2             secondary glow color
//   ink / inkDark       readable accent text on light / dark backgrounds
//   solid / onSolid     filled buttons & progress bars, and the text on them
//   tint / tintDark     soft accent backgrounds (active rows, badges)
//   deep / deep2        dark gradient used by the "keep learning" card
export const courseThemes = {
    react: {
        accent: "#61dafb", accentRgb: "97,218,251", accent2: "#38bdf8",
        ink: "#2563eb", inkDark: "#60a5fa",
        solid: "#3b82f6", onSolid: "#ffffff",
        tint: "#eff6ff", tintDark: "rgba(59,130,246,0.12)",
        deep: "#1e3a8a", deep2: "#312e81",
    },
    javascript: {
        accent: "#f7df1e", accentRgb: "247,223,30", accent2: "#fbbf24",
        ink: "#b45309", inkDark: "#fcd34d",
        solid: "#f59e0b", onSolid: "#111827",
        tint: "#fffbeb", tintDark: "rgba(245,158,11,0.12)",
        deep: "#713f12", deep2: "#78350f",
    },
    nodejs: {
        accent: "#4ade80", accentRgb: "74,222,128", accent2: "#10b981",
        ink: "#15803d", inkDark: "#4ade80",
        solid: "#16a34a", onSolid: "#ffffff",
        tint: "#f0fdf4", tintDark: "rgba(34,197,94,0.12)",
        deep: "#14532d", deep2: "#064e3b",
    },
    reactNative: {
        accent: "#a78bfa", accentRgb: "167,139,250", accent2: "#c084fc",
        ink: "#7c3aed", inkDark: "#a78bfa",
        solid: "#8b5cf6", onSolid: "#ffffff",
        tint: "#f5f3ff", tintDark: "rgba(139,92,246,0.14)",
        deep: "#4c1d95", deep2: "#581c87",
    },
};

export const themeStyle = (theme) => ({
    "--accent": theme.accent,
    "--accent-rgb": theme.accentRgb,
    "--accent2": theme.accent2,
    "--ink": theme.ink,
    "--ink-dark": theme.inkDark,
    "--solid": theme.solid,
    "--on-solid": theme.onSolid,
    "--tint": theme.tint,
    "--tint-dark": theme.tintDark,
    "--deep": theme.deep,
    "--deep2": theme.deep2,
});
