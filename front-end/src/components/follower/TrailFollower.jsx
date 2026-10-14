import { useEffect, useRef } from "react";
import { canFollowPointer } from "../motion/motion.js";

/**
 * A particle trail that follows the mouse across its parent section (drawn on a canvas).
 * Place it inside a `relative` section. The animation loop only runs while there is something to draw,
 * and nothing happens on touch screens or for reduced-motion users.
 *
 *   preset   which design to use (see PRESETS)
 *   above    draw over the section's content (for grids of solid cards); it never blocks clicks
 */
const PRESETS = {
    // Home hero: twinkling stars
    stardust: { colors: ["255,255,255", "253,224,71", "125,211,252"], shape: "star", size: [2, 4.8], spawn: 3, decay: 0.016, drift: -0.012, spread: 1.5, comet: null, blend: "lighter", maxParticles: 220 },
    // Page headers: soft glowing light with a comet tail
    aurora: { colors: ["56,189,248", "52,211,153", "129,140,248"], shape: "glow", size: [1.5, 3.6], spawn: 3, decay: 0.018, drift: -0.014, spread: 1.6, comet: "56,189,248", blend: "lighter", maxParticles: 220 },
    // Samaale AI: a network of dots joined by fine lines
    neural: { colors: ["125,211,252", "165,180,252", "110,231,183"], shape: "glow", size: [1.2, 2.8], spawn: 3, decay: 0.013, drift: 0, spread: 1.8, comet: null, links: "125,211,252", blend: "lighter", maxParticles: 240 },
    // Curriculum: little code symbols
    code: { colors: ["125,211,252", "110,231,183", "196,181,253"], shape: "glyph", glyphs: ["{", "}", "<", "/>", ";", "()", "=>", "[]"], size: [11, 18], spawn: 2, decay: 0.014, drift: 0.01, spread: 1.2, comet: null, blend: "lighter", maxParticles: 180 },
    // Tagline bands: rising bubbles
    bubbles: { colors: ["52,211,153", "45,212,191", "163,230,53"], shape: "ring", size: [3, 9], spawn: 2, decay: 0.011, drift: -0.035, spread: 0.8, comet: null, blend: "lighter", maxParticles: 200 },
    // Closing invitation: warm rising embers
    embers: { colors: ["251,191,36", "251,113,133", "253,186,116"], shape: "glow", size: [1.3, 3.4], spawn: 4, decay: 0.02, drift: -0.028, spread: 1.3, comet: "251,191,36", blend: "lighter", maxParticles: 220 },
    // Light sections: soft blue and green sparkles
    starlight: { colors: ["37,99,235", "14,165,233", "16,185,129"], shape: "star", size: [2, 4.1], spawn: 3, decay: 0.018, drift: -0.009, spread: 1.3, comet: null, blend: "source-over", maxParticles: 200 },
    // Light sections: brand-coloured confetti
    confetti: { colors: ["37,99,235", "16,185,129", "245,158,11", "139,92,246", "236,72,153"], shape: "square", size: [3.5, 7], spawn: 3, decay: 0.015, drift: 0.04, spread: 2.1, comet: null, blend: "source-over", maxParticles: 220 }
};

const between = ([min, max]) => min + Math.random() * (max - min);

const drawParticle = (ctx, p, preset) => {
    const alpha = Math.max(0, p.life);
    switch (preset.shape) {
        case "star": {
            const r = p.r * (0.7 + 0.3 * Math.sin(p.life * 18)); // twinkle
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = `rgba(${p.color},${alpha})`;
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const len = i % 2 ? r * 0.35 : r * 2;
                const a = (Math.PI / 4) * i;
                ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
            break;
        }
        case "glyph":
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.font = `600 ${p.r}px ui-monospace, SFMono-Regular, Menlo, monospace`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = `rgba(${p.color},${alpha})`;
            ctx.fillText(p.glyph, 0, 0);
            ctx.restore();
            break;
        case "ring":
            ctx.strokeStyle = `rgba(${p.color},${alpha * 0.9})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * (1.6 - p.life * 0.6), 0, Math.PI * 2); // bubbles grow as they rise
            ctx.stroke();
            break;
        case "square":
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = `rgba(${p.color},${alpha})`;
            ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
            ctx.restore();
            break;
        default: { // glow
            const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
            glow.addColorStop(0, `rgba(${p.color},${alpha})`);
            glow.addColorStop(1, `rgba(${p.color},0)`);
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }
};

const TrailFollower = ({ preset: presetName = "aurora", above = false, intensity = 1, className = "" }) => {
    const ref = useRef(null);

    useEffect(() => {
        const canvas = ref.current;
        const host = canvas?.parentElement;
        const preset = PRESETS[presetName] || PRESETS.aurora;
        if (!host || !canFollowPointer()) return;
        const ctx = canvas.getContext("2d");
        const strength = Math.max(0.75, Number(intensity) || 1);
        let ratio = 1, width = 0, height = 0;

        const resize = () => {
            ratio = window.devicePixelRatio || 1;
            width = host.clientWidth;
            height = host.clientHeight;
            canvas.width = width * ratio;
            canvas.height = height * ratio;
        };
        resize();
        const sizes = new ResizeObserver(resize);
        sizes.observe(host);

        const trail = [];     // recent pointer positions for the comet: { x, y, life }
        const particles = [];
        const spawnCount = Math.max(1, Math.round(preset.spawn * strength));
        const maxParticles = Math.max(80, Math.round((preset.maxParticles || 180) * strength));
        const trackingDistance = Math.max(8, 14 / strength);
        let frame = null, last = null;

        const draw = () => {
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            ctx.clearRect(0, 0, width, height);
            ctx.globalCompositeOperation = preset.blend;

            if (preset.comet) {
                for (let i = 1; i < trail.length; i++) {
                    const a = trail[i - 1], b = trail[i];
                    ctx.strokeStyle = `rgba(${preset.comet},${b.life * 0.5})`;
                    ctx.lineWidth = 1 + b.life * 5 * (i / trail.length);
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
                trail.forEach((p) => { p.life -= 0.05; });
                while (trail.length && trail[0].life <= 0) trail.shift();
            }

            particles.forEach((p) => {
                p.x += p.vx;
                p.y += p.vy;
                p.vy += preset.drift;
                p.vx *= 0.985;
                p.rot += p.spin;
                p.life -= preset.decay;
            });
            for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);

            // Network lines between nearby particles
            if (preset.links) {
                ctx.lineWidth = 0.8;
                for (let i = 0; i < particles.length; i++) {
                    for (let j = i + 1; j < particles.length; j++) {
                        const a = particles[i], b = particles[j];
                        const d = Math.hypot(a.x - b.x, a.y - b.y);
                        if (d < 70) {
                            ctx.strokeStyle = `rgba(${preset.links},${(1 - d / 70) * Math.min(a.life, b.life) * 0.6})`;
                            ctx.beginPath();
                            ctx.moveTo(a.x, a.y);
                            ctx.lineTo(b.x, b.y);
                            ctx.stroke();
                        }
                    }
                }
            }
            particles.forEach((p) => drawParticle(ctx, p, preset));

            frame = trail.length || particles.length ? requestAnimationFrame(draw) : null;
            if (!frame) ctx.clearRect(0, 0, width, height);
        };

        const move = (e) => {
            if (e.pointerType !== "mouse") return;
            const box = host.getBoundingClientRect();
            const x = e.clientX - box.left, y = e.clientY - box.top;
            if (preset.comet) {
                trail.push({ x, y, life: 1 });
                if (trail.length > 24 + Math.round(10 * (strength - 1))) trail.shift();
            }
            const spaced = spawnCount > 1 || !last || Math.hypot(x - last.x, y - last.y) >= trackingDistance;
            if (spaced) last = { x, y };
            for (let i = 0; spaced && i < spawnCount; i++) {
                particles.push({
                    x, y,
                    vx: (Math.random() - 0.5) * 2 * preset.spread * (1 + (strength - 1) * 0.5),
                    vy: (Math.random() - 0.5) * 2 * preset.spread * (1 + (strength - 1) * 0.5),
                    life: 0.95 + (strength - 1) * 0.12,
                    r: between(preset.size),
                    rot: Math.random() * Math.PI,
                    spin: (Math.random() - 0.5) * 0.12,
                    color: preset.colors[(Math.random() * preset.colors.length) | 0],
                    glyph: preset.glyphs?.[(Math.random() * preset.glyphs.length) | 0]
                });
            }
            if (particles.length > maxParticles) particles.splice(0, particles.length - maxParticles);
            if (!frame) frame = requestAnimationFrame(draw);
        };
        host.addEventListener("pointermove", move);
        return () => {
            host.removeEventListener("pointermove", move);
            sizes.disconnect();
            cancelAnimationFrame(frame);
        };
    }, [presetName, intensity]);

    return <canvas ref={ref} aria-hidden data-follower="trail" data-preset={presetName} className={`pointer-events-none absolute inset-0 h-full w-full ${above ? "z-20" : "z-0"} ${className}`} />;
};

export default TrailFollower;
