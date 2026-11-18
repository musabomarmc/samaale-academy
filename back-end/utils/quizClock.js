// Where a live quiz is at a given moment, worked out only from the quiz's saved dates and the server's clock, so
// every student sees the same thing whatever their device's clock says, and a student who reconnects lands exactly
// where the others are.
//
//   waiting   not started (draft / ready)
//   prep      the "get ready" countdown before question 1            endsAt
//   question  question `index` is open                               startsAt, endsAt
//   gap       countdown before question `index` (the next one)        endsAt
//   paused    the teacher paused; `at` is where it stopped (a phase as above)
//   resuming  the short countdown after Resume                        endsAt
//   done      finished
//
// Pausing stops the clock: everything after the pause moves later by the time spent paused (live.pausedMs).

export const RESUME_SECONDS = 3;
// An answer that left the student's device just before the timer ran out may arrive a little late
export const ANSWER_GRACE_MS = 1500;

const ms = (date) => (date ? new Date(date).getTime() : null);

// The phase on the quiz's own (pause-free) clock
const phaseOnClock = (quiz, t, shift) => {
    const firstAt = ms(quiz.live?.firstAt);
    if (t < firstAt) return { type: "prep", endsAt: firstAt + shift };
    let cursor = firstAt;
    const questions = quiz.questions || [];
    for (let i = 0; i < questions.length; i++) {
        const end = cursor + questions[i].seconds * 1000;
        if (t < end) return { type: "question", index: i, startsAt: cursor + shift, endsAt: end + shift };
        if (i === questions.length - 1) break;
        const gapEnd = end + (quiz.gapSeconds || 5) * 1000;
        if (t < gapEnd) return { type: "gap", index: i + 1, endsAt: gapEnd + shift };
        cursor = gapEnd;
    }
    return { type: "done" };
};

export const phaseAt = (quiz, now = Date.now()) => {
    const time = ms(now);
    if (quiz.status === "finished") return { type: "done" };
    if (quiz.status !== "live" || !quiz.live?.firstAt) return { type: "waiting" };
    const shift = quiz.live.pausedMs || 0;
    if (quiz.live.pausedAt) {
        const at = phaseOnClock(quiz, ms(quiz.live.pausedAt) - shift, shift);
        // how much of the current countdown was left when it was paused
        return { type: "paused", at: { ...at, leftMs: at.endsAt ? Math.max(0, at.endsAt - ms(quiz.live.pausedAt)) : 0 } };
    }
    if (quiz.live.resumeAt && time < ms(quiz.live.resumeAt)) return { type: "resuming", endsAt: ms(quiz.live.resumeAt) };
    return phaseOnClock(quiz, time - shift, shift);
};

// When the whole quiz ends if nobody pauses it (for "ends at" on the teacher's screen)
export const quizLengthSeconds = (quiz) => (quiz.questions || []).reduce((n, q) => n + q.seconds, 0) + Math.max(0, (quiz.questions || []).length - 1) * (quiz.gapSeconds || 5);
