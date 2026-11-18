/* eslint-disable react-refresh/only-export-components */
import { Check } from "lucide-react";
import { secondsLeft } from "./useQuizLive.js";

// Pieces shared by the quiz room (students) and the control room (staff)

// A ring that empties as time runs out, with the seconds in the middle. Turns amber, then red, near the end.
export const CountdownRing = ({ endsAt, totalMs, now, size = 120, label }) => {
    const left = secondsLeft(endsAt, now);
    const fraction = totalMs ? Math.max(0, Math.min(1, (endsAt - now) / totalMs)) : 0;
    const r = 44, full = 2 * Math.PI * r;
    const tone = fraction > 0.5 ? "#10b981" : fraction > 0.2 ? "#f59e0b" : "#ef4444";
    return (
        <div className="relative flex-shrink-0" style={{ width: size, height: size }} role="timer" aria-live="off" aria-label={`${left} s`}>
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="8" className="text-gray-200 dark:text-gray-800" />
                <circle cx="50" cy="50" r={r} fill="none" stroke={tone} strokeWidth="8" strokeLinecap="round" strokeDasharray={full} strokeDashoffset={full * (1 - fraction)} style={{ transition: "stroke-dashoffset 0.1s linear, stroke 0.3s" }} />
            </svg>
            <span className="absolute inset-0 flex flex-col items-center justify-center">
                <span key={left} className="quiz-tick font-extrabold tabular-nums text-gray-900 dark:text-white" style={{ fontSize: size * 0.32 }}>{left}</span>
                {label && <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{label}</span>}
            </span>
        </div>
    );
};

// Big number countdown (get ready, between questions, resuming)
export const BigCount = ({ endsAt, now }) => {
    const left = secondsLeft(endsAt, now);
    return <span key={left} className="quiz-tick block text-8xl font-black tabular-nums sm:text-9xl">{left}</span>;
};

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const TONES = [
    "from-rose-500 to-pink-500", "from-sky-500 to-blue-600", "from-amber-400 to-orange-500",
    "from-emerald-500 to-teal-500", "from-violet-500 to-purple-600", "from-cyan-500 to-sky-600"
];

// The answer buttons. chosen = the student's locked answer; correct = shown to staff, or after the quiz
export const AnswerGrid = ({ question, chosen = null, correct = null, onPick, disabled, t }) => (
    <div className={`grid gap-3 ${question.options.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2"}`}>
        {question.options.map((option, k) => {
            const picked = chosen === k;
            const right = correct === k;
            const dim = chosen !== null && !picked && correct === null;
            return (
                <button key={k} type="button" disabled={disabled || chosen !== null} onClick={() => onPick?.(k)}
                    className={`group relative flex min-h-[4.5rem] items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-left text-base font-bold text-white shadow-lg transition duration-200 enabled:hover:-translate-y-0.5 enabled:hover:shadow-xl enabled:active:scale-[0.98] disabled:cursor-default sm:text-lg ${TONES[k % TONES.length]} ${picked ? "quiz-lock ring-4 ring-white/70 ring-offset-2 ring-offset-gray-900" : ""} ${dim ? "opacity-35" : ""} ${right ? "ring-4 ring-emerald-300 ring-offset-2 ring-offset-gray-900" : ""}`}>
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-white/20 text-sm font-black">{picked || right ? <Check className="h-5 w-5" strokeWidth={3} /> : LETTERS[k]}</span>
                    <span className="min-w-0 flex-1 break-words">{question.type === "tf" ? t(option) : option}</span>
                </button>
            );
        })}
    </div>
);

export const phaseTotalMs = (phase, quiz, question) =>
    phase.type === "question" ? (question?.seconds || 30) * 1000
        : phase.type === "gap" ? (quiz.gapSeconds || 5) * 1000
            : phase.type === "prep" ? (quiz.prepSeconds || 30) * 1000 : 3000;
