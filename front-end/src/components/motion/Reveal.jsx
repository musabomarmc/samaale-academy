import { useInView } from "./motion.js";

/**
 * Eases its content in the first time it scrolls into view.
 *   from    "up" | "left" | "right" | "scale"
 *   delay   milliseconds, for staggering items in a row
 * The movement lives in index.css (.reveal), which also switches it off for reduced-motion users.
 */
const Reveal = ({ as: Tag = "div", from = "up", delay = 0, className = "", children, ...rest }) => {
    const [ref, inView] = useInView();
    return (
        <Tag
            ref={ref}
            data-from={from}
            data-shown={inView ? "" : undefined}
            style={{ "--reveal-delay": `${delay}ms` }}
            className={`reveal ${className}`}
            {...rest}
        >
            {children}
        </Tag>
    );
};

export default Reveal;
