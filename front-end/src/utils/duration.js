// Lesson lengths. A teacher types "10" (minutes), "37:42" (minutes:seconds) or "1:20:43" (hours:minutes:seconds);
// they are kept as seconds and shown as a clock: "10:00", "37:42", "1:20:43".

export const MAX_LESSON_SECONDS = 10 * 3600;

// → seconds, null when empty, NaN when it cannot be read
export const parseDuration = (value) => {
    const text = String(value ?? "").trim();
    if (!text) return null;
    let seconds;
    if (/^\d{1,3}$/.test(text)) seconds = Number(text) * 60;
    else {
        const parts = text.split(/[:.]/);
        if (parts.length < 2 || parts.length > 3 || parts.some((p) => !/^\d{1,3}$/.test(p))) return NaN;
        const [h, m, s] = parts.length === 3 ? parts.map(Number) : [0, ...parts.map(Number)];
        // the seconds always stay under 60, and so do the minutes when hours are given
        if (s > 59 || (parts.length === 3 && m > 59)) return NaN;
        seconds = h * 3600 + m * 60 + s;
    }
    return seconds >= 1 && seconds <= MAX_LESSON_SECONDS ? seconds : NaN;
};

// 2262 → "37:42", 4843 → "1:20:43", 600 → "10:00"
export const clock = (seconds) => {
    const total = Math.round(Number(seconds) || 0);
    if (total <= 0) return "";
    const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    const ss = String(s).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

// A saved lesson's length in seconds (older lessons only have whole minutes)
export const lessonSeconds = (lesson) => Number(lesson?.durationSeconds) || (Number(lesson?.durationMinutes) || 0) * 60;
