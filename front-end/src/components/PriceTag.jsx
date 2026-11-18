// A price shown large: a small "$", big gradient digits, small cents, and an optional caption ("/ month", "one-time payment").
//   <PriceTag amount={5} caption={t("one-time payment")} />      size: "xl" | "lg" | "md"
const SIZES = {
    xl: { digits: "text-4xl sm:text-6xl", sign: "text-2xl mt-1.5", cents: "text-2xl mt-1.5", caption: "text-sm" },
    lg: { digits: "text-4xl sm:text-5xl", sign: "text-xl mt-1", cents: "text-xl mt-1", caption: "text-sm" },
    md: { digits: "text-4xl", sign: "text-lg mt-0.5", cents: "text-lg mt-0.5", caption: "text-xs" }
};
const TONES = {
    blue: "from-blue-600 via-indigo-600 to-violet-600 dark:from-sky-300 dark:via-blue-300 dark:to-violet-300",
    emerald: "from-emerald-600 via-teal-600 to-cyan-600 dark:from-emerald-300 dark:via-teal-300 dark:to-cyan-300",
    white: "from-white via-sky-100 to-indigo-100"
};

const PriceTag = ({ amount, caption, size = "lg", tone = "blue", className = "" }) => {
    const s = SIZES[size] || SIZES.lg;
    const [whole, cents] = Number(amount || 0).toFixed(2).split(".");
    const gradient = `bg-gradient-to-br ${TONES[tone] || TONES.blue} bg-clip-text text-transparent`;
    return (
        <div className={className}>
            <p className="flex items-start leading-none" aria-label={`$${amount}`}>
                <span className={`${s.sign} font-bold ${gradient}`}>$</span>
                <span className={`${s.digits} font-black tracking-tight ${gradient}`}>{whole}</span>
                {cents !== "00" && <span className={`${s.cents} font-bold ${gradient}`}>.{cents}</span>}
            </p>
            {caption && <p className={`mt-1.5 ${s.caption} font-medium ${tone === "white" ? "text-white/70" : "text-gray-500 dark:text-gray-400"}`}>{caption}</p>}
        </div>
    );
};

export default PriceTag;
