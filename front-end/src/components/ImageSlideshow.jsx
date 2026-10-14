import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import LogoMark from "../../public/brand/logo-mark.png";
import { useT } from "../i18n/online.js";

// Shape of the frame. Class names are written out in full so Tailwind can find them.
const ASPECTS = {
    // Landscape: 3:2 on phones, 16:9 from tablet size up
    landscape: "aspect-[3/2] sm:aspect-video",
    "16:9": "aspect-video",
    "3:2": "aspect-[3/2]",
    wide: "aspect-[16/10] sm:aspect-[21/9]",
    square: "aspect-square",
    // Arc frame: 4:3 on phones (room for the caption), 16:9 on tablets, 3:2 on large screens where the curve needs height
    arc: "aspect-[4/3] sm:aspect-video lg:aspect-[3/2]"
};

// Arc frame corners, per screen size:
//   phones   a card with one extra-round corner
//   tablets  one big curved corner
//   large    the whole left side is a single sweeping curve; the right side is square, to sit flush with the screen edge
const ARC_SHAPE = "[border-radius:4rem_1.5rem_1.5rem_1.5rem] sm:[border-radius:32%_1.75rem_1.75rem_1.75rem/48%_1.75rem_1.75rem_1.75rem] lg:[border-radius:40%_0_0_40%/50%_0_0_50%]";

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * Photo slideshow.
 *   slides       [{ image, alt, kicker?, title?, text?, position? }]  (position = CSS object-position, e.g. "center 30%")
 *   aspect       "landscape" (3:2, 16:9 from tablet up) | "16:9" | "3:2" | "wide" | "square"
 *   interval     milliseconds per slide (autoplay pauses on hover, focus, and for reduced-motion users)
 *   captions     show the kicker/title/text overlay
 *   thumbnails   show a row of thumbnails under the photo
 *   brand        show the Samaale Academy badge on the photos
 *   variant      "card" (rounded rectangle, timer bars) | "arc" (curved left edge, script caption, dots)
 */
const ImageSlideshow = ({
    slides,
    label = "Photo highlights",
    aspect = "landscape",
    interval = 6000,
    captions = true,
    thumbnails = false,
    brand = true,
    variant = "card",
    className = ""
}) => {
    const t = useT();
    const arc = variant === "arc";
    const [active, setActive] = useState(0);
    const [reducedMotion] = useState(prefersReducedMotion);
    const [userPaused, setUserPaused] = useState(reducedMotion);
    const [hovering, setHovering] = useState(false);
    // Keyboard focus pauses (so people can read); a mouse click on a control does not
    const [keyboardFocus, setKeyboardFocus] = useState(false);
    const [failed, setFailed] = useState({});
    const touchStart = useRef(null);
    const count = slides.length;
    const paused = userPaused || hovering || keyboardFocus || count < 2;

    const show = (index) => setActive((index + count) % count);
    const next = () => show(active + 1);
    const previous = () => show(active - 1);

    // Stop the timer while the browser tab is hidden
    const [hidden, setHidden] = useState(false);
    useEffect(() => {
        const onVisibility = () => setHidden(document.hidden);
        document.addEventListener("visibilitychange", onVisibility);
        return () => document.removeEventListener("visibilitychange", onVisibility);
    }, []);

    const onKeyDown = (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); next(); }
        if (e.key === "ArrowLeft") { e.preventDefault(); previous(); }
    };

    // Swipe left/right on touch screens
    const onPointerDown = (e) => { if (e.pointerType !== "mouse") touchStart.current = e.clientX; };
    const onPointerUp = (e) => {
        if (touchStart.current === null) return;
        const distance = e.clientX - touchStart.current;
        touchStart.current = null;
        if (Math.abs(distance) > 40) (distance < 0 ? next : previous)();
    };

    if (!count) return null;
    const slide = slides[active];
    const running = !paused && !hidden;
    const controlClass = "inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/15 text-white backdrop-blur-md border border-white/20 hover:bg-white/30 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

    return (
        <div className={`${arc ? "relative" : ""} ${className}`}>
            {/* Arc: a faint second curve behind the frame (large screens) */}
            {arc && <div aria-hidden className={`hidden lg:block absolute inset-y-3 -left-4 right-0 border-2 border-r-0 border-white/20 ${ARC_SHAPE}`} />}
            <section
                aria-roledescription="carousel"
                aria-label={t(label)}
                tabIndex={0}
                onKeyDown={onKeyDown}
                onMouseEnter={() => setHovering(true)}
                onMouseLeave={() => setHovering(false)}
                onFocus={(e) => setKeyboardFocus(e.target.matches(":focus-visible"))}
                onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setKeyboardFocus(false)}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                className={`group relative isolate w-full ${ASPECTS[aspect] || aspect} max-h-[40rem] overflow-hidden ${arc ? ARC_SHAPE : "rounded-3xl"} bg-gradient-to-br from-blue-900 to-indigo-950 shadow-2xl shadow-blue-950/30 ring-1 ring-white/10 outline-none focus-visible:ring-2 focus-visible:ring-sky-300 touch-pan-y select-none`}
            >
                {/* Photos (cross-fade; the active one zooms gently) */}
                {slides.map((item, index) => (
                    <div
                        key={item.image}
                        aria-hidden={index !== active}
                        className={`absolute inset-0 transition-opacity duration-1000 ease-out ${index === active ? "opacity-100" : "opacity-0"}`}
                    >
                        {!failed[index] && (
                            <img
                                src={item.image}
                                alt={item.alt}
                                draggable={false}
                                loading={index === 0 ? "eager" : "lazy"}
                                onError={() => setFailed((f) => ({ ...f, [index]: true }))}
                                style={{
                                    objectPosition: item.position || "center",
                                    animation: index === active && !reducedMotion ? `slide-zoom ${interval + 1500}ms ease-out forwards` : "none"
                                }}
                                className="h-full w-full object-cover"
                            />
                        )}
                    </div>
                ))}

                {/* Readability gradient */}
                <div aria-hidden className={`absolute inset-0 ${arc ? "bg-gradient-to-tl from-slate-950/85 via-slate-950/15 to-transparent" : "bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/30"}`} />

                {/* Timer: one segment per slide, the active one fills up */}
                {!arc && count > 1 && (
                    <div className="absolute top-4 inset-x-4 sm:top-5 sm:inset-x-5 flex gap-1.5" aria-hidden>
                        {slides.map((item, index) => (
                            <span key={item.image} className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden">
                                <span
                                    key={`${active}-${index}`}
                                    onAnimationEnd={index === active ? next : undefined}
                                    className="block h-full origin-left rounded-full bg-white"
                                    style={
                                        index < active ? { transform: "scaleX(1)" }
                                            : index > active ? { transform: "scaleX(0)" }
                                                : { animation: `slide-timer ${interval}ms linear forwards`, animationPlayState: running ? "running" : "paused" }
                                    }
                                />
                            </span>
                        ))}
                    </div>
                )}

                {/* Brand badge */}
                {brand && (
                    <div className={`absolute ${arc ? "right-4 top-4 sm:right-5 sm:top-5" : "right-4 top-9 sm:right-5 sm:top-10"} flex items-center gap-2 rounded-full bg-white/90 dark:bg-slate-950/70 py-1 pl-1 pr-3.5 shadow-lg ring-1 ring-black/5 dark:ring-white/10 backdrop-blur-md`}>
                        <img src={LogoMark} alt="" className="h-8 w-8 object-contain" draggable={false} />
                        <span className="leading-none">
                            <span className="block text-[13px] font-extrabold text-blue-700 dark:text-sky-300">{t("Samaale")}</span>
                            <span className="block text-[9px] font-bold tracking-[0.2em] uppercase text-emerald-600 dark:text-emerald-400">{t("Academy")}</span>
                        </span>
                    </div>
                )}

                {/* Arc: handwritten caption with an underline, and dots, in the bottom-right corner */}
                {arc && (
                    <div className="absolute inset-x-0 bottom-0 flex flex-col items-end gap-3 p-5 pl-16 sm:p-7 lg:p-8 lg:pr-12 text-right">
                        {captions && slide.title && (
                            <div key={active} className="text-white animate-fade-in" aria-live="polite">
                                {slide.kicker && <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-sky-200/90">{t(slide.kicker)}</p>}
                                <h2 className="mt-1 ml-auto max-w-[16rem] sm:max-w-xs lg:max-w-[19rem] font-script text-2xl sm:text-3xl lg:text-[2.1rem] leading-[1.15] text-balance drop-shadow-[0_2px_10px_rgba(2,6,23,0.6)]">{t(slide.title)}</h2>
                                <span aria-hidden className="mt-2.5 ml-auto block h-1 w-24 sm:w-32 rounded-full bg-gradient-to-r from-sky-400 to-emerald-400" />
                            </div>
                        )}
                        {count > 1 && (
                            <div className="flex items-center gap-3">
                                <div className="flex items-center gap-1.5" role="group" aria-label={t("Choose slide")}>
                                    {slides.map((item, index) => (
                                        <button
                                            key={item.image}
                                            type="button"
                                            onClick={() => show(index)}
                                            aria-label={t("Show slide {{v0}}{{v1}}", {
                                                v0: index + 1,
                                                v1: item.title ? `: ${item.title}` : ""
                                            })}
                                            aria-current={index === active ? "true" : undefined}
                                            className={`relative h-2.5 overflow-hidden rounded-full transition-all duration-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${index === active ? "w-9 bg-white/35" : "w-2.5 bg-white/60 hover:bg-white"}`}
                                        >
                                            {/* The active dot fills up like a timer */}
                                            {index === active && (
                                                <span
                                                    key={active}
                                                    onAnimationEnd={next}
                                                    className="absolute inset-0 origin-left rounded-full bg-white"
                                                    style={{ animation: `slide-timer ${interval}ms linear forwards`, animationPlayState: running ? "running" : "paused" }}
                                                />
                                            )}
                                        </button>
                                    ))}
                                </div>
                                <button type="button" onClick={() => setUserPaused((p) => !p)} aria-label={userPaused ? t("Play slideshow") : t("Pause slideshow")} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md border border-white/20 hover:bg-white/30 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
                                    {userPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Caption + controls */}
                {!arc && <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex items-end justify-between gap-4">
                    {captions && (slide.title || slide.kicker) ? (
                        <div key={active} className="min-w-0 text-white animate-fade-in" aria-live="polite">
                            {slide.kicker && (
                                <span className="inline-flex rounded-full bg-sky-400/20 border border-sky-300/30 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-100 backdrop-blur">
                                    {t(slide.kicker)}
                                </span>
                            )}
                            {slide.title && <h2 className="mt-3 max-w-md text-xl sm:text-2xl lg:text-[1.7rem] font-extrabold leading-tight text-balance">{t(slide.title)}</h2>}
                            {slide.text && <p className="mt-2 max-w-md text-sm leading-relaxed text-white/75 hidden sm:block">{t(slide.text)}</p>}
                        </div>
                    ) : <span />}

                    {count > 1 && (
                        <div className="flex items-center gap-2 flex-shrink-0">
                            <button type="button" onClick={() => setUserPaused((p) => !p)} aria-label={userPaused ? t("Play slideshow") : t("Pause slideshow")} className={controlClass}>
                                {userPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                            </button>
                            <button type="button" onClick={previous} aria-label={t("Previous slide")} className={controlClass}><ChevronLeft className="h-5 w-5" /></button>
                            <button type="button" onClick={next} aria-label={t("Next slide")} className={controlClass}><ChevronRight className="h-5 w-5" /></button>
                        </div>
                    )}
                </div>}

                <p className="sr-only" aria-live="polite">{t("Slide {{n}} of {{total}}", { n: active + 1, total: count })}: {slide.alt}</p>
            </section>

            {thumbnails && count > 1 && (
                <div className="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }} role="group" aria-label={t("Choose slide")}>
                    {slides.map((item, index) => (
                        <button
                            key={item.image}
                            type="button"
                            onClick={() => show(index)}
                            aria-label={t("Show slide {{v0}}{{v1}}", {
                                v0: index + 1,
                                v1: item.title ? `: ${item.title}` : ""
                            })}
                            aria-current={index === active ? "true" : undefined}
                            className={`relative aspect-[16/10] overflow-hidden rounded-xl ring-2 transition ${index === active ? "ring-sky-400 opacity-100" : "ring-transparent opacity-60 hover:opacity-100"}`}
                        >
                            {!failed[index] && <img src={item.thumb || item.image} alt="" loading="lazy" style={{ objectPosition: item.position || "center" }} className="h-full w-full object-cover" />}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ImageSlideshow;
