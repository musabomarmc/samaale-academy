import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BookOpen, Clock3, Menu, CheckCircle2 } from "lucide-react";
import { useT } from "../../i18n/online.js";
import LogoMark from "../../../public/brand/logo-mark.png";

// A course taught by the academy itself shows the Samaale Academy logo instead of a person's photo
const ACADEMY = "samaale academy";
const isAcademy = (name = "") => name.trim().toLowerCase() === ACADEMY;

const initials = (name = "") =>
    name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

const CourseHeader = ({ course, progress = 0, onToggleSidebar }) => {
    const t = useT();
    const Icon = course.icon;
    const [imageFailed, setImageFailed] = useState(false);
    const photo = course.instructor.image && !imageFailed;
    const academy = !photo && isAcademy(course.instructor.name);

    return (
        <header className="relative overflow-hidden bg-[#0a0f1d] text-slate-100 shadow-2xl border-y border-[#1e293b] sm:rounded-2xl sm:border">
            {/* ===== Ambient glows (background) ===== */}
            <div className="pointer-events-none absolute -top-24 -right-12 w-80 h-80 rounded-full bg-(--accent)/25 blur-[100px]" />
            <div className="pointer-events-none absolute -bottom-24 -left-12 w-80 h-80 rounded-full bg-(--accent2)/20 blur-[100px]" />

            {/* Extra mid-layer glows for depth */}
            <div className="pointer-events-none absolute top-1/3 left-1/4 w-72 h-72 rounded-full bg-(--accent)/10 blur-[110px]" />
            <div className="pointer-events-none absolute top-10 right-1/3 w-64 h-64 rounded-full bg-indigo-500/10 blur-[100px]" />

            {/* Faint radial grid for texture */}
            <div
                className="pointer-events-none absolute inset-0 opacity-[0.07]"
                style={{
                    backgroundImage:
                        "linear-gradient(rgba(var(--accent-rgb),0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(var(--accent-rgb),0.5) 1px, transparent 1px)",
                    backgroundSize: "42px 42px",
                    maskImage: "radial-gradient(ellipse at 30% 20%, black 40%, transparent 75%)",
                    WebkitMaskImage: "radial-gradient(ellipse at 30% 20%, black 40%, transparent 75%)",
                }}
            />

            {/* ===== Top Header Navigation ===== */}
            <div className="relative flex items-center justify-between gap-3 px-3 py-3 sm:gap-4 sm:px-5 sm:py-4 border-b border-slate-800/80 bg-[#0d1424]/60 backdrop-blur-md z-10">
                {/* Glow line under top bar */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-(--accent)/60 to-transparent" />

                <div className="flex items-center gap-3 min-w-0">
                    <button
                        onClick={onToggleSidebar}
                        aria-label={t("Toggle course outline")}
                        title={t("Course outline: modules and lessons")}
                        className="p-2 rounded-lg bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-(--accent) border border-slate-700/50 hover:border-(--accent)/50 hover:shadow-[0_0_15px_rgba(var(--accent-rgb),0.45)] transition shrink-0"
                    >
                        <Menu size={18} />
                    </button>

                    <div className="flex items-center gap-2.5 font-semibold text-sm sm:text-base truncate">
                        <span className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-(--accent)/10 text-(--accent) border border-(--accent)/30 shrink-0 shadow-[0_0_15px_rgba(var(--accent-rgb),0.55)]">
                            {/* Pulsing halo behind the icon */}
                            <span className="absolute inset-0 rounded-lg bg-(--accent)/20 blur-md animate-pulse" />
                            <Icon size={20} className={`relative ${course.spinIcon ? "animate-[spin_10s_linear_infinite]" : ""}`} />
                        </span>
                        <span className="truncate tracking-wide text-slate-100 drop-shadow-[0_0_10px_rgba(var(--accent-rgb),0.35)]">
                            {t(course.name)}
                        </span>
                    </div>
                </div>

                <Link
                    to="/"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-800/40 hover:bg-slate-800 border border-slate-700/60 hover:border-(--accent)/50 text-xs sm:text-sm text-slate-300 hover:text-(--accent) hover:shadow-[0_0_18px_rgba(var(--accent-rgb),0.35)] transition shrink-0"
                >
                    <span className="hidden sm:inline">{t("Back to academy")}</span>
                    <ArrowUpRight size={15} className="text-(--accent) drop-shadow-[0_0_8px_rgba(var(--accent-rgb),0.8)]" />
                </Link>
            </div>

            {/* ===== Header Content Body ===== */}
            <div className="relative px-4 py-5 sm:p-8 md:p-10 z-10">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 sm:gap-8">

                    {/* ===== Course Details Column ===== */}
                    <div className="flex-1 w-full max-w-2xl space-y-3 sm:space-y-4">

                        {/* Tag / Category */}
                        {course.eyebrow && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-(--accent)/10 border border-(--accent)/40 text-(--accent) text-xs font-semibold tracking-wider uppercase shadow-[0_0_18px_rgba(var(--accent-rgb),0.4),inset_0_0_12px_rgba(var(--accent-rgb),0.15)]">
                                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white shadow-[0_0_8px_rgba(var(--accent-rgb),0.8)]"><img src={LogoMark} alt="" className="h-4 w-4 object-contain" /></span>
                                {t(course.eyebrow)}
                            </span>
                        )}

                        {/* Course Title — with soft glow behind text */}
                        <h1 className="relative text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight">
                            <span
                                aria-hidden
                                className="absolute -inset-x-2 -inset-y-1 -z-10 bg-(--accent)/10 blur-2xl rounded-2xl"
                            />
                            <span className="drop-shadow-[0_0_18px_rgba(var(--accent-rgb),0.35)]">
                                {t(course.title)}
                            </span>
                        </h1>

                        {/* Description */}
                        {course.description && (
                            <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
                                {t(course.description)}
                            </p>
                        )}

                        {/* Course Info Pills & Progress Bar */}
                        <div className="pt-1 sm:pt-2 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 text-xs sm:text-sm text-slate-300">

                            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-(--accent)/40 hover:shadow-[0_0_18px_rgba(var(--accent-rgb),0.35)] transition font-medium">
                                    <BookOpen size={15} className="text-(--accent) drop-shadow-[0_0_6px_rgba(var(--accent-rgb),0.9)]" />
                                    {course.level || t("All Levels")}
                                </span>

                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-(--accent)/40 hover:shadow-[0_0_18px_rgba(var(--accent-rgb),0.35)] transition font-medium">
                                    <Clock3 size={15} className="text-(--accent) drop-shadow-[0_0_6px_rgba(var(--accent-rgb),0.9)]" />
                                    {t("{{n}} Modules", { n: course.sections.length })}</span>
                            </div>

                            {/* Progress Tracker */}
                            <div className="flex-1 w-full sm:min-w-[200px] sm:max-w-xs p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 shadow-[0_0_25px_-6px_rgba(var(--accent-rgb),0.35),inset_0_0_20px_rgba(var(--accent-rgb),0.05)] space-y-1.5">
                                <div className="flex items-center justify-between text-xs font-medium">
                                    <span className="text-slate-400 flex items-center gap-1">
                                        <CheckCircle2 size={13} className="text-(--accent) drop-shadow-[0_0_6px_rgba(var(--accent-rgb),0.9)]" />{t("Progress")}</span>
                                    <span className="text-(--accent) font-semibold drop-shadow-[0_0_8px_rgba(var(--accent-rgb),0.9)]">
                                        {progress}%
                                    </span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-r from-(--accent) via-(--accent2) to-(--accent) rounded-full transition-all duration-500 shadow-[0_0_12px_rgba(var(--accent-rgb),0.9),0_0_24px_rgba(var(--accent-rgb),0.5)]"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                            </div>

                        </div>

                        {/* Phones: the instructor as one small line (the big portrait is for wider screens) */}
                        <div className="flex sm:hidden items-center gap-2.5 pt-1">
                            <span className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-(--accent)/50 text-xs font-bold text-(--accent) ${academy ? "bg-white p-1" : "bg-slate-900"}`}>
                                {photo
                                    ? <img src={course.instructor.image} alt="" onError={() => setImageFailed(true)} className="h-full w-full object-cover object-top" />
                                    : academy ? <img src={LogoMark} alt="" className="h-full w-full object-contain" /> : initials(course.instructor.name)}
                            </span>
                            <span className="min-w-0 text-sm">
                                <span className="block text-[11px] uppercase tracking-wider text-slate-500">{t("Instructor")}</span>
                                <span className="block truncate font-semibold text-slate-200">{course.instructor.name}</span>
                            </span>
                        </div>
                    </div>

                    {/* ===== Instructor Image Avatar (small tablets and up) ===== */}
                    <div className="hidden sm:flex items-center justify-center self-center lg:self-auto shrink-0 pt-4 lg:pt-0">
                        <div className="relative">
                            {/* Multiple glow rings for a halo effect */}
                            <div className="absolute inset-0 rounded-full bg-(--accent)/30 blur-2xl scale-125" />
                            <div className="absolute inset-0 rounded-full bg-(--accent2)/25 blur-3xl scale-150" />

                            {/* Animated pulsing ring */}
                            <div className="absolute inset-0 rounded-full border border-(--accent)/40 animate-ping" />
                            <div className="absolute inset-0 rounded-full border border-(--accent)/20 scale-110" />
                            <div className="absolute inset-0 rounded-full border border-(--accent)/10 scale-125" />

                            {/* Image Frame */}
                            <div className="relative p-1 rounded-full bg-gradient-to-b from-(--accent) via-(--accent2)/60 to-slate-800 shadow-[0_0_40px_rgba(var(--accent-rgb),0.7),0_0_80px_rgba(var(--accent-rgb),0.35)]">
                                <div className={`w-32 h-32 sm:w-36 sm:h-36 rounded-full overflow-hidden ring-2 ring-(--accent)/40 flex items-center justify-center ${academy ? "bg-white p-4" : "bg-slate-900"}`}>
                                    {photo ? (
                                        <img
                                            src={course.instructor.image}
                                            alt={t("Course instructor")}
                                            onError={() => setImageFailed(true)}
                                            className="w-full h-full object-cover object-top drop-shadow-[0_0_18px_rgba(var(--accent-rgb),0.6)]"
                                        />
                                    ) : academy ? (
                                        <img src={LogoMark} alt={t("Samaale Academy logo")} className="h-full w-full object-contain" />
                                    ) : (
                                        <span className="text-3xl font-bold text-(--accent) drop-shadow-[0_0_12px_rgba(var(--accent-rgb),0.8)]">
                                            {initials(course.instructor.name)}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Instructor Label */}
                            <div className="absolute -bottom-2 inset-x-0 flex justify-center">
                                <span className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-(--accent)/60 text-[11px] font-medium text-(--accent) whitespace-nowrap shadow-[0_0_18px_rgba(var(--accent-rgb),0.7)]">{course.instructor.name}
                                </span>
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            {/* ===== Outer border glow (bottom accent line) ===== */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-(--accent)/70 to-transparent" />
            {/* Corner accents */}
            <div className="pointer-events-none absolute top-0 left-0 w-24 h-24 bg-(--accent)/20 blur-2xl" />
            <div className="pointer-events-none absolute bottom-0 right-0 w-32 h-32 bg-(--accent)/15 blur-3xl" />
        </header>
    );
};

export default CourseHeader;
