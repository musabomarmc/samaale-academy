import { SiJavascript, SiReact, SiNodedotjs, SiMongodb } from "react-icons/si";
import LogoMark from "../../../../public/brand/logo-mark.png";

// The technologies of the curriculum orbiting the Samaale emblem (About page). Fixed logos, so the graphic does not
// depend on which courses are published. Each ring spins; each logo spins the opposite way so it stays upright.
const TECH = [
    { name: "JavaScript", Icon: SiJavascript, color: "#e9b800" },
    { name: "React", Icon: SiReact, color: "#149eca" },
    { name: "Node.js", Icon: SiNodedotjs, color: "#539e43" },
    { name: "MongoDB", Icon: SiMongodb, color: "#00a35c" }
];
const RINGS = [
    { size: 62, duration: 26, items: [0, 2] },
    { size: 92, duration: 38, items: [1, 3], reverse: true, offset: Math.PI / 2 } // a quarter turn, so the rings don't line up
];

const OrbitAnimation = ({ className = "" }) => (
    <div className={`motion-safe-anim relative mx-auto aspect-square w-full max-w-md ${className}`}
        role="img" aria-label={`Samaale Academy curriculum: ${TECH.map((t) => t.name).join(", ")}`}>
        <div aria-hidden className="absolute inset-[20%] rounded-full bg-sky-500/25 blur-3xl" />
        {RINGS.map((ring, r) => (
            <div key={r} className="absolute left-1/2 top-1/2 rounded-full border border-dashed border-sky-300/30"
                style={{ width: `${ring.size}%`, height: `${ring.size}%`, translate: "-50% -50%", animation: `${ring.reverse ? "orbit-spin-reverse" : "orbit-spin"} ${ring.duration}s linear infinite` }}>
                {ring.items.map((index, n) => {
                    const { name, Icon, color } = TECH[index];
                    const angle = (2 * Math.PI / ring.items.length) * n + (ring.offset || 0);
                    return (
                        <span key={name} title={name} className="absolute flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-white shadow-xl ring-1 ring-black/5"
                            style={{
                                left: `${50 + 50 * Math.cos(angle)}%`, top: `${50 + 50 * Math.sin(angle)}%`, translate: "-50% -50%",
                                animation: `${ring.reverse ? "orbit-spin" : "orbit-spin-reverse"} ${ring.duration}s linear infinite`
                            }}>
                            <Icon aria-hidden className="h-7 w-7 sm:h-8 sm:w-8" style={{ color }} />
                        </span>
                    );
                })}
            </div>
        ))}
        <div className="absolute left-1/2 top-1/2 flex h-[34%] w-[34%] items-center justify-center rounded-full bg-white shadow-2xl shadow-sky-500/30 ring-8 ring-white/10" style={{ translate: "-50% -50%" }}>
            <img src={LogoMark} alt="" className="h-[72%] w-[72%] object-contain" />
        </div>
    </div>
);

export default OrbitAnimation;
