// Money and dates for Finance.
// - Money is added up in whole cents, so $0.10 + $0.20 is exactly $0.30 (no floating-point drift in totals).
// - Days and months follow Somalia time (UTC+3, no daylight saving): a payment at 01:00 on 1 March in Mogadishu
//   belongs to March, not to February as it would in UTC.

export const cents = (amount) => Math.round(Number(amount || 0) * 100);
export const dollars = (c) => Math.round(c) / 100;
export const roundMoney = (amount) => dollars(cents(amount));
export const sumMoney = (list, pick = (x) => x) => dollars(list.reduce((n, x) => n + cents(pick(x)), 0));

const OFFSET = 3 * 60 * 60 * 1000;            // Somalia time = UTC+3 all year
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// "2026-03-01" → the instant that day starts / ends in Somalia
export const dayStart = (day) => (DATE_RE.test(day || "") ? new Date(Date.parse(`${day}T00:00:00.000Z`) - OFFSET) : null);
export const dayEnd = (day) => (DATE_RE.test(day || "") ? new Date(Date.parse(`${day}T23:59:59.999Z`) - OFFSET) : null);
// The Somalia calendar day / month of an instant: "2026-03-01" / "2026-03"
export const localDay = (date) => new Date(new Date(date).getTime() + OFFSET).toISOString().slice(0, 10);
export const localMonth = (date) => localDay(date).slice(0, 7);
// The first instant of the Somalia month that is `back` months before the month of `date`
export const monthStart = (date = new Date(), back = 0) => {
    const local = new Date(new Date(date).getTime() + OFFSET);
    return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - back, 1) - OFFSET);
};

/** A report period from ?from=YYYY-MM-DD&to=YYYY-MM-DD (Somalia days); default: this month and the 5 before it. */
export const reportRange = (query = {}, now = new Date()) => {
    if ((query.from && !DATE_RE.test(query.from)) || (query.to && !DATE_RE.test(query.to))) return null;
    const end = query.to ? dayEnd(query.to) : now;
    const start = query.from ? dayStart(query.from) : monthStart(end, 5);
    if (!start || !end || start > end) return null;
    return { start, end };
};

// Each Somalia month from start to end: ["2026-01", "2026-02", …] (at most 240)
export const monthsBetween = (start, end) => {
    const out = [];
    let cursor = monthStart(start);
    while (cursor <= end && out.length < 240) {
        out.push(localMonth(cursor));
        cursor = monthStart(new Date(cursor.getTime() + 32 * 86400000));
    }
    return out;
};
