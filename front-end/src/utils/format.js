import { formatDate as siteDate } from "../i18n/online.js";
// $0, $0.50, $1, $25
export const formatPrice = (price) => (price === 0 ? "$0" : `$${price % 1 ? price.toFixed(2) : price}`);

// In the reader's language ("7 Okt 2026" in Somali)
export const formatDate = (date, withTime = false) =>
    withTime ? siteDate(date, { day: true, month: "short", year: true, time: true }) : siteDate(date, { day: true, month: "long", year: true });
