import { useEffect } from "react";
import { prefersReducedMotion } from "../motion/motion.js";

// Shared motion for graphics whose items travel on elliptical orbits (TechOrbit, PlanetOrbit).
// An orbit: { tilt (degrees), rx, ry (percent of the square), speed (radians per second), count, offset? }

// Where item k of an orbit sits at a given moment. depth runs from 0 (far side) to 1 (near side).
export const orbitPosition = ({ orbit, k }, clock) => {
    const angle = (2 * Math.PI * k) / orbit.count + (orbit.offset || 0) + orbit.speed * clock;
    const x = orbit.rx * Math.cos(angle);
    const y = orbit.ry * Math.sin(angle);
    const tilt = (orbit.tilt * Math.PI) / 180;
    return {
        x: 50 + x * Math.cos(tilt) - y * Math.sin(tilt),
        y: 50 + x * Math.sin(tilt) + y * Math.cos(tilt),
        depth: (Math.sin(angle) + 1) / 2
    };
};

// Spread `items` over `orbits`, in order: [{ orbit, k, item }]
export const layOut = (items, orbits) => {
    let next = 0;
    return orbits.flatMap((orbit) => Array.from({ length: orbit.count }, (_, k) => ({ orbit, k, item: items[next++] }))).filter((entry) => entry.item);
};

/**
 * Runs the clock: calls place(clock) every frame while the graphic is on screen.
 * slowRef.current = true eases the speed down (used while the pointer is over the graphic).
 * Does nothing for reduced-motion users, so the items keep their starting positions.
 */
export const useOrbitClock = (rootRef, slowRef, place) => {
    useEffect(() => {
        if (prefersReducedMotion()) return;
        let visible = true;
        const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
        observer.observe(rootRef.current);

        let frame, last = performance.now(), clock = 0, speed = 1;
        const tick = (now) => {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            speed += ((slowRef.current ? 0.2 : 1) - speed) * 0.05; // ease towards the target speed
            if (visible && !document.hidden) {
                clock += dt * speed;
                place(clock);
            }
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, [rootRef, slowRef, place]);
};
