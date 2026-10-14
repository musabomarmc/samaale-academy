import { useEffect, useState } from "react";
import { prefersReducedMotion, useInView } from "./motion.js";

// A number that counts up from zero (easing out) once it scrolls into view.
// Screen readers get the final value straight away.
const CountUp = ({ value, suffix = "", duration = 1600 }) => {
    const [ref, inView] = useInView(0.4);
    const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));

    useEffect(() => {
        if (!inView || prefersReducedMotion()) return;
        const start = performance.now();
        let frame;
        const tick = (now) => {
            const progress = Math.min(1, (now - start) / duration);
            setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))));
            if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [inView, value, duration]);

    return (
        <span ref={ref} className="tabular-nums">
            <span aria-hidden>{shown}{suffix}</span>
            <span className="sr-only">{value}{suffix}</span>
        </span>
    );
};

export default CountUp;
