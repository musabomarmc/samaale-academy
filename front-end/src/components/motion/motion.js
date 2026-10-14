import { useEffect, useRef, useState } from "react";

export const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

// [ref, inView]: inView turns true the first time the element scrolls into view, and stays true
export const useInView = (threshold = 0.15) => {
    const ref = useRef(null);
    const [inView, setInView] = useState(() => typeof IntersectionObserver === "undefined");

    useEffect(() => {
        const el = ref.current;
        if (!el || inView) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setInView(true);
                observer.disconnect();
            }
        }, { threshold, rootMargin: "0px 0px -8% 0px" });
        observer.observe(el);
        return () => observer.disconnect();
    }, [threshold, inView]);

    return [ref, inView];
};

// Mouse-follower effects only make sense with a real mouse, and are skipped for reduced-motion users
export const canFollowPointer = () =>
    (window.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false) && !prefersReducedMotion();
