import { formatDate as siteDate } from "../../i18n/online.js";
// Helpers shared by the Terms / Privacy pages and the admin editor

export const LEGAL_PAGES = {
    terms: { title: "Terms of Use", path: "/terms-of-use" },   // shown with t(title)
    privacy: { title: "Privacy Policy", path: "/privacy-policy" }
};

// Stable anchor for a section, e.g. "free-trial-and-plans-2" (the number keeps ids unique; ids start with a letter)
export const sectionId = (heading, index) =>
    `${heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section"}-${index + 1}`;

// Minutes to read the whole document at about 200 words a minute
export const readingMinutes = (doc) => {
    const words = [doc.intro, ...doc.sections.flatMap((s) => [s.heading, s.body])].join(" ").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
};

export const formatDate = (date) => siteDate(date, { day: true, month: "long", year: true });

// Sections whose heading or text contains every word of the query (case-insensitive)
export const matchingSections = (sections, query) => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return sections
        .map((section, index) => ({ section, index }))
        .filter(({ section }) => {
            const text = `${section.heading} ${section.body}`.toLowerCase();
            return words.every((word) => text.includes(word));
        });
};
